#!/usr/bin/env node
// Finds hard-coded values (colors, px/rem/em lengths) in mockups: everything must come from tokens.css.
// node check-tokens.mjs <fichier ou dossier>... [--allow tokens.css,legacy.css]   |   node check-tokens.mjs --self-test
// Scans .css files and, in .html files, <style> blocks and style="" attributes. tokens.css is skipped (it defines the values).
// Allowed literals: 0, 1px (hairlines), %, unitless numbers. Custom property definitions (--x: …) are allowed anywhere.
// Exit code: 0 = no hard-coded value, 1 = findings, 2 = usage error.
// shortcut: named colors (red, navy…) are not detected; add a list if mockups start using them.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, basename, extname } from 'node:path';
import assert from 'node:assert/strict';

const COLOR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;
const LENGTH = /(?<![\w.-])-?(\d*\.?\d+)(px|rem|em)\b/gi;

function badValue(value) {
  if (COLOR.test(value)) return 'couleur en dur';
  for (const [m, n, unit] of value.matchAll(LENGTH)) if (!(unit.toLowerCase() === 'px' && +n <= 1)) return `longueur en dur (${m})`;
  return null;
}

// Returns [{ index, prop, value, reason }] for one CSS text; base = offset of css inside the file.
export function scanCss(css, base = 0) {
  // Blank comments and at-rule preludes (media queries cannot use var()) while keeping offsets.
  const text = css.replace(/\/\*[\s\S]*?\*\//g, m => ' '.repeat(m.length))
    .replace(/@(?:media|container|supports)[^{]*/gi, m => ' '.repeat(m.length));
  const out = [];
  for (const m of text.matchAll(/(?<=^|[{;\s])(-{0,2}[a-z][\w-]*)\s*:\s*([^;{}]+?)\s*(?=;|}|$)/gi)) {
    const [, prop, value] = m;
    if (prop.startsWith('--')) continue;
    const reason = badValue(value);
    if (reason) out.push({ index: base + m.index, prop, value: value.trim(), reason });
  }
  return out;
}

export function scanFile(src, isHtml) {
  if (!isHtml) return scanCss(src);
  const clean = src.replace(/<script\b[\s\S]*?<\/script>/gi, m => ' '.repeat(m.length));
  const out = [];
  for (const m of clean.matchAll(/(<style\b[^>]*>)([\s\S]*?)<\/style>/gi)) out.push(...scanCss(m[2], m.index + m[1].length));
  for (const m of clean.matchAll(/\sstyle\s*=\s*("([^"]*)"|'([^']*)')/gi)) {
    const body = m[2] ?? m[3];
    out.push(...scanCss(body, m.index + m[0].indexOf(body)));
  }
  return out;
}

function files(path, allow) {
  if (statSync(path).isDirectory())
    return readdirSync(path).filter(n => n !== 'node_modules' && !n.startsWith('.')).flatMap(n => files(join(path, n), allow));
  return ['.css', '.html', '.htm'].includes(extname(path)) && !allow.has(basename(path)) ? [path] : [];
}

function selfTest() {
  assert.equal(scanCss('a{color:var(--color-text);padding:var(--space-2) 0}').length, 0);
  assert.equal(scanCss(':root{--x:#fff;--y:12px}').length, 0);
  assert.equal(scanCss('a{border:1px solid var(--c);width:100%;line-height:1.5;opacity:.5}').length, 0);
  assert.equal(scanCss('@media (min-width: 768px){a{gap:var(--g)}}').length, 0);
  assert.equal(scanCss('a:hover{color:#1d4ed8}')[0].reason, 'couleur en dur');
  assert.equal(scanCss('a{background:rgb(0 0 0 / .4)}').length, 1);
  assert.equal(scanCss('a{margin:0 0 24px}')[0].reason, 'longueur en dur (24px)');
  assert.equal(scanCss('a{font-size:1.25rem}').length, 1);
  assert.equal(scanCss('a{margin-top:-8px}').length, 1, 'negative lengths');
  assert.equal(scanCss('/* color:#fff; */ a{color:var(--c)}').length, 0);
  assert.equal(scanCss('a{width:var(--space-2)}').length, 0, 'digits inside var() names are not lengths');
  const html = '<style>p{color:red;margin:8px}</style><p style="padding: 2rem">x</p><script>el.style="width:10px"</script>';
  const found = scanFile(html, true);
  assert.equal(found.length, 2);
  assert.equal(html.slice(found[0].index).startsWith('margin'), true);
  assert.equal(html.slice(found[1].index).startsWith('padding'), true);
  console.log('self-test OK');
}

const argv = process.argv.slice(2);
if (argv.includes('--self-test')) { selfTest(); process.exit(0); }
const ai = argv.indexOf('--allow');
const allow = new Set(['tokens.css', ...(ai >= 0 ? String(argv[ai + 1] ?? '').split(',') : [])]);
const paths = argv.filter((a, i) => !a.startsWith('--') && !(ai >= 0 && i === ai + 1));
if (!paths.length) { console.error('Usage: node check-tokens.mjs <fichier ou dossier>... [--allow a.css,b.css] | --self-test'); process.exit(2); }

let total = 0, scanned = 0;
for (const file of paths.flatMap(p => files(p, allow))) {
  const src = readFileSync(file, 'utf8');
  scanned++;
  for (const f of scanFile(src, /\.html?$/i.test(file))) {
    const line = src.slice(0, f.index).split('\n').length;
    console.log(`${file}:${line}  ${f.prop}: ${f.value}  — ${f.reason}`);
    total++;
  }
}
console.log(`${scanned} fichier(s) scanné(s), ${total} valeur(s) en dur${total ? ' : remplacer par un token (et l\'ajouter à tokens.css s\'il manque).' : '.'}`);
process.exit(total ? 1 : 0);
