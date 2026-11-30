#!/usr/bin/env node
// One-command check loop for ONE page: capture + check-styles + overlay at every width, compact text summary.
// node verify.mjs <spec.json> <page> [--widths 375,768,1440] [--engine webkit] [--url <url>] [--shots shots]
// Run from the project root. Exit 1 if any style gap, 2 on usage/setup error, else 0.
// URL: --url, else page "url" (absolute or relative to baseUrl), else baseUrl + page "path".
// Widths: --widths, else page "widths", else 375,768,1440.
// Mockup image per width: page "shots" {"375":"maquettes/accueil-375.png"} (optional key), else, if the page has a
// "mockup" HTML, it is captured at the same width to <shots>/<page>-mockup-<w>.png (mockupBase, "hide" honoured).
// Outputs in <shots>: <page>-<w>[-<engine>].png (capture) and diff-<...>.png (overlay, written by overlay.mjs).
// Prints: style gap table (check-styles), then per width the diff % and the top 5 bands with their overlay --band command.
// "0 écart" is not "validé": the checklist and the listed bands still have to be looked at.
import { readFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadBrowserType, openStable, shotName, args } from './lib.mjs';

const dir = dirname(fileURLToPath(import.meta.url));
const die = m => { console.error(m); process.exit(2); };
const a = args(process.argv.slice(2));
const [specPath, name] = a._;
if (!specPath || !name) die('Usage: node verify.mjs <spec.json> <page> [--widths 375,768,1440] [--engine webkit] [--url <url>]');
const spec = JSON.parse(readFileSync(specPath, 'utf8'));
const p = spec.pages.find(x => x.name === name) ?? die(`Aucune page « ${name} » dans ${specPath} (pages : ${spec.pages.map(x => x.name).join(', ')})`);
const engine = a.engine || 'chromium';
const shots = a.shots || 'shots';
const widths = String(a.widths || (p.widths || [375, 768, 1440]).join(',')).split(',').map(Number);
const hide = [...(spec.hide || []), ...(p.hide || [])];
const url = a.url || (p.url ? new URL(p.url, spec.baseUrl).href : p.path != null && spec.baseUrl ? new URL(p.path, spec.baseUrl).href : die(`URL introuvable : ni --url, ni "url"/"path"+"baseUrl" dans la page « ${name} »`));
for (const w of widths) if (!p.shots?.[w] && !p.mockup) die(`Pas de maquette pour « ${name} » à ${w}px : ajouter "shots": {"${w}": "chemin.png"} ou "mockup": "page.html" à la page dans ${specPath}`);

try { await fetch(url, { signal: AbortSignal.timeout(10000) }); }
catch { die(`Serveur injoignable : ${url} (démarrer le site, ex. ./start.sh, ou passer --url)`); }

const out = [];
const run = (script, argv) => spawnSync('node', [join(dir, script), ...argv], { encoding: 'utf8' });

// Mockups (HTML) + captures in one browser.
mkdirSync(shots, { recursive: true });
const mocks = {}, caps = {};
const browser = await (await loadBrowserType(engine)).launch();
try {
  for (const w of widths) {
    const pg = await openStable(browser, url, w, { hide });
    caps[w] = `${shots}/${shotName(name, w, engine)}`;
    await pg.screenshot({ path: caps[w], fullPage: true });
    await pg.close();
    if (p.shots?.[w]) { mocks[w] = p.shots[w]; continue; }
    const m = await openStable(browser, new URL(p.mockup, spec.mockupBase || spec.baseUrl).href, w, { hide });
    mocks[w] = `${shots}/${name}-mockup-${w}.png`;
    await m.screenshot({ path: mocks[w], fullPage: true });
    await m.close();
  }
} finally { await browser.close(); }

const cs = run('check-styles.mjs', [specPath, name, '--engine', engine, '--shots', shots]);
if (cs.status > 1 || cs.status == null) die(`check-styles a échoué :\n${cs.stderr || cs.stdout}`);
out.push(cs.stdout.trim());

for (const w of widths) {
  const o = run('overlay.mjs', [mocks[w], caps[w]]);
  if (o.status) { out.push(`\n[${w}px] overlay a échoué : ${(o.stderr || o.stdout).trim()}`); continue; }
  const pct = o.stdout.match(/([\d.]+)% de pixels/)?.[1];
  const warn = o.stdout.split('\n').filter(l => /^(ATTENTION|Hauteurs)/.test(l));
  const bands = (o.stdout.match(/^Bandes \(y1-y2:px\) : (.*)$/m)?.[1] || '').split(' ').filter(Boolean)
    .map(b => b.split(/[-:]/).map(Number)).sort((x, y) => y[2] - x[2]).slice(0, 5);
  out.push(`\n[${w}px] ${pct}% de pixels différents (${mocks[w]} vs ${caps[w]})`, ...warn.map(l => `  ${l}`));
  for (const [y1, y2, n] of bands) out.push(`  y ${y1}-${y2} (${n}px) : node $S/overlay.mjs ${mocks[w]} ${caps[w]} --band ${y1}-${y2}`);
  if (!bands.length) out.push('  aucune bande d’écart');
}
out.push('\n0 écart ≠ validé : checklist + bandes à regarder');
console.log(out.join('\n'));
process.exit(cs.status);
