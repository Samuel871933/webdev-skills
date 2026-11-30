#!/usr/bin/env node
// Compare the computed styles of the integrated page with the values read on the mockup.
// node check-styles.mjs <spec.json> [nom-de-page] [--tolerance 1] [--shots shots] [--engine webkit]
// node check-styles.mjs --self-test
// Prints one markdown row per gap (écarts table format) and exits 1 if any gap, 0 if none.
//
// spec.json :
// { "baseUrl": "http://localhost:8080",
//   "hide": [".cookie-banner"],
//   "pages": [ { "name": "accueil", "path": "/", "widths": [375, 1440],
//     "checks": [
//       { "selector": "h1", "props": { "font-size": "36px", "font-weight": "700", "color": "#1a1a1a" }, "widths": [1440] },
//       { "selector": ".btn-primary", "state": "hover", "props": { "background-color": "#0a4d8c" } } ] } ] }
//
// HTML mockup: give the page a "mockup" (path or URL, relative to "mockupBase") and list props as an array;
// expected values are then read from the mockup's computed styles at the same width.
// "mockupSelector" targets the element in the mockup when its markup differs.
//   { "name": "accueil", "path": "/", "mockup": "accueil.html",
//     "checks": [ { "selector": "#header .logo", "mockupSelector": "header .logo", "props": ["width", "margin-top"] } ] }
//
// Check keys: selector, mockupSelector, props (object = expected values | array = read from mockup), widths,
//   state ("hover"|"focus"), pseudo ("::before"|"::after": props read with getComputedStyle(el, pseudo)),
//   rect (true = compare x/y/width/height with the mockup; or {"width":120,"height":40} = expected values; tolerance = --tolerance).
// Top-level and page-level "hide": selectors set to visibility:hidden on BOTH the page and the mockup.
// Option --engine webkit: gaps point to <nom>-<largeur>-webkit.png (same naming as capture.mjs).
// NOT seen by this script (overlay + checklist cover them): modals/drawers/other states, positions and image ratios
// unless "rect" is declared, wrapping at in-between widths, semantics (H1 count, alt), text language.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { loadBrowserType, openStable, shotName, args } from './lib.mjs';

function hexToRgb(hex) {
  let h = hex.slice(1);
  if (h.length === 3 || h.length === 4) h = [...h].map(c => c + c).join('');
  const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  const a = h.length === 8 ? Math.round(parseInt(h.slice(6, 8), 16) / 255 * 100) / 100 : 1;
  return a === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a})`;
}

export function normalize(prop, value) {
  let v = String(value).trim().toLowerCase().replace(/\s+/g, ' ');
  v = v.replace(/#[0-9a-f]{3,8}\b/g, hexToRgb);
  v = v.replace(/rgba\((\d+), ?(\d+), ?(\d+), ?1\)/g, 'rgb($1, $2, $3)').replace(/,\s*/g, ', ');
  if (prop === 'font-family') v = v.split(',')[0].replace(/["']/g, '').trim();
  if (prop === 'font-weight') v = { normal: '400', bold: '700' }[v] ?? v;
  return v;
}

// Token-wise comparison; numeric tokens with the same unit may differ by `tol`.
export function same(prop, expected, actual, tol = 1) {
  const e = normalize(prop, expected).split(' ');
  const a = normalize(prop, actual).split(' ');
  if (e.length !== a.length) return false;
  return e.every((tok, i) => {
    const m1 = tok.match(/^(-?[\d.]+)(px|%|em|rem)?(,?)$/), m2 = a[i].match(/^(-?[\d.]+)(px|%|em|rem)?(,?)$/);
    if (m1 && m2 && (m1[2] || '') === (m2[2] || '')) return Math.abs(+m1[1] - +m2[1]) <= tol;
    return tok === a[i];
  });
}

function selfTest() {
  assert.ok(same('color', '#1A1A1A', 'rgb(26, 26, 26)'));
  assert.ok(same('color', '#fff', 'rgba(255, 255, 255, 1)'));
  assert.ok(!same('color', '#000', 'rgb(0, 0, 1)'));
  assert.ok(same('font-size', '36px', '35.5px'));
  assert.ok(!same('font-size', '36px', '32px'));
  assert.ok(same('padding', '16px 24px', '16px 24.4px'));
  assert.ok(!same('padding', '16px 24px', '16px'));
  assert.ok(same('font-family', 'Inter', '"Inter", sans-serif'));
  assert.ok(same('font-weight', 'bold', '700'));
  assert.ok(same('line-height', '24px', '24px', 0));
  console.log('self-test ok');
}

async function read(page, el, state, props, pseudo, rect) {
  if (state === 'hover') await el.hover();
  if (state === 'focus') await el.focus();
  const values = await el.evaluate((node, [ps, pseudo, rect]) => {
    const s = getComputedStyle(node, pseudo || null);
    const v = Object.fromEntries(ps.map(k => [k, s.getPropertyValue(k)]));
    if (rect) { const r = node.getBoundingClientRect(); Object.assign(v, { x: r.x + scrollX + 'px', y: r.y + scrollY + 'px', width: r.width + 'px', height: r.height + 'px' }); }
    return v;
  }, [props, pseudo, rect]);
  if (state) { await page.mouse.move(0, 0); await el.evaluate(n => n.blur()); }
  return values;
}

const a = args(process.argv.slice(2));
if (a['self-test']) { selfTest(); process.exit(0); }
const [specPath, only] = a._;
if (!specPath) { console.error('Usage: node check-styles.mjs <spec.json> [nom-de-page] [--tolerance 1] [--shots shots] [--engine webkit]'); process.exit(2); }

const spec = JSON.parse(readFileSync(specPath, 'utf8'));
const tol = Number(a.tolerance ?? spec.tolerancePx ?? 1);
const engine = a.engine || 'chromium';
const shots = a.shots || 'shots';
const pages = spec.pages.filter(p => !only || p.name === only);
if (!pages.length) { console.error(`Aucune page « ${only} » dans ${specPath}`); process.exit(2); }

const browser = await (await loadBrowserType(engine)).launch();
const gaps = [];
let checked = 0;
try {
  for (const p of pages) {
    const url = new URL(p.path, spec.baseUrl).href;
    for (const width of p.widths || [375, 768, 1440]) {
      const hide = [...(spec.hide || []), ...(p.hide || [])];
      const page = await openStable(browser, url, width, { hide });
      const mock = p.mockup ? await openStable(browser, new URL(p.mockup, spec.mockupBase || spec.baseUrl).href, width, { hide }) : null;
      for (const c of p.checks) {
        if (c.widths && !c.widths.includes(width)) continue;
        const el = page.locator(c.selector).first();
        const label = c.selector + (c.state ? `:${c.state}` : '') + (c.pseudo || '');
        if (!(await el.count())) { gaps.push([p.name, width, label, 'présent', 'absent']); continue; }
        const rectKeys = c.rect ? ['x', 'y', 'width', 'height'] : [];
        const rectOnly = c.rect === true;
        const props = c.props ? (Array.isArray(c.props) ? c.props : Object.keys(c.props)) : [];
        const actual = await read(page, el, c.state, props, c.pseudo, !!c.rect);
        let expected = { ...(c.props && !Array.isArray(c.props) ? c.props : {}), ...(typeof c.rect === 'object' ? Object.fromEntries(Object.entries(c.rect).map(([k, v]) => [k, `${v}px`])) : {}) };
        const keys = [...props, ...(typeof c.rect === 'object' ? Object.keys(c.rect) : rectKeys)];
        if (Array.isArray(c.props) || rectOnly) {
          if (!mock) { console.error(`${p.name} ${label} : props en tableau sans "mockup" sur la page`); process.exit(2); }
          const mel = mock.locator(c.mockupSelector || c.selector).first();
          if (!(await mel.count())) { gaps.push([p.name, width, label, 'présent dans la maquette', 'sélecteur absent de la maquette']); continue; }
          expected = { ...expected, ...(await read(mock, mel, c.state, Array.isArray(c.props) ? props : [], c.pseudo, rectOnly)) };
        }
        for (const k of keys) {
          checked++;
          if (!same(k, expected[k], actual[k], tol)) gaps.push([p.name, width, `${label} ${k}`, expected[k], actual[k]]);
        }
      }
      await page.close();
      await mock?.close();
    }
  }
} finally {
  await browser.close();
}

if (gaps.length) {
  console.log('| Page | Largeur | Élément | Attendu | Mesuré | Capture | Statut |\n|---|---|---|---|---|---|---|');
  for (const [pg, w, el, exp, got] of gaps) console.log(`| ${pg} | ${w} | ${el} | ${exp} | ${got} | ${shots}/${shotName(pg, w, engine)} | ouvert |`);
}
console.log(`\n${checked} propriétés vérifiées, ${gaps.length} écart(s).`);
process.exit(gaps.length ? 1 : 0);
