#!/usr/bin/env node
// Visual diff of a mockup export and a capture of the same width, with no dependency beyond Playwright.
// node overlay.mjs <maquette.png> <capture.png> [sortie.png] [--threshold 32] [--band y1-y2]
// sortie.png defaults to <dossier de la capture>/diff-<nom de la capture>.png (e.g. shots/diff-accueil-375-webkit.png).
// --band 400-1200 crops the three columns to that y range (the full image is 3x the width, too large to read at once).
// Writes <sortie.png>: three columns maquette | intégré | différence (black = identical, bright = gap),
// and prints the share of differing pixels plus the vertical bands (y ranges) where the gaps are.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, basename, join } from 'node:path';
import { loadBrowserType, args } from './lib.mjs';

const a = args(process.argv.slice(2));
const [mock, shot] = a._;
if (!shot) { console.error('Usage: node overlay.mjs <maquette.png> <capture.png> [sortie.png] [--threshold 32] [--band y1-y2]'); process.exit(2); }
for (const [label, f] of [['maquette', mock], ['capture', shot]]) {
  if (!existsSync(f)) { console.error(`Image ${label} introuvable : ${f}${label === 'capture' ? ' (lancer capture.mjs avant)' : ' (exporter la maquette à cette largeur)'}`); process.exit(2); }
}
const out = a._[2] || join(dirname(shot), `diff-${basename(shot)}`);
const band = a.band ? String(a.band).split('-').map(Number) : null;
if (a.band && (band.length !== 2 || band.some(isNaN) || band[0] >= band[1])) { console.error('--band attend y1-y2, ex. 400-1200'); process.exit(2); }
const uri = f => `data:image/png;base64,${readFileSync(f).toString('base64')}`;
const threshold = Number(a.threshold ?? 32);

const browser = await (await loadBrowserType()).launch();
try {
  const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
  await page.setContent('<body style="margin:0;background:#fff"></body>');
  const r = await page.evaluate(async ({ m, s, threshold }) => {
    const load = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
    const [im, is] = await Promise.all([load(m), load(s)]);
    const w = Math.max(im.width, is.width), h = Math.max(im.height, is.height);
    const c = document.createElement('canvas'); c.width = w * 3; c.height = h;
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, h);
    x.drawImage(im, 0, 0); x.drawImage(is, w, 0);
    const da = x.getImageData(0, 0, w, h).data, db = x.getImageData(w, 0, w, h).data;
    const diff = x.createImageData(w, h);
    let n = 0; const rows = new Uint32Array(h);
    for (let p = 0; p < da.length; p += 4) {
      const d = Math.max(Math.abs(da[p] - db[p]), Math.abs(da[p + 1] - db[p + 1]), Math.abs(da[p + 2] - db[p + 2]));
      const hit = d > threshold;
      diff.data[p] = hit ? 255 : d; diff.data[p + 1] = hit ? 0 : d; diff.data[p + 2] = hit ? 64 : d; diff.data[p + 3] = 255;
      if (hit) { n++; rows[(p / 4 / w) | 0]++; }
    }
    x.putImageData(diff, w * 2, 0);
    // Group rows with gaps into bands, merging bands closer than 20px.
    const bands = []; let start = -1, last = -100;
    for (let y = 0; y < h; y++) if (rows[y] > w * 0.002) { if (y - last > 20) { if (start >= 0) bands.push([start, last]); start = y; } last = y; }
    if (start >= 0) bands.push([start, last]);
    for (const b of bands) b.push(rows.slice(b[0], b[1] + 1).reduce((t, v) => t + v, 0)); // 3rd item = differing px, used by verify.mjs
    document.body.appendChild(c);
    return { w, h, mw: im.width, mh: im.height, sw: is.width, sh: is.height, pct: (n / (w * h) * 100).toFixed(2), bands };
  }, { m: uri(mock), s: uri(shot), threshold });
  const box = await page.locator('canvas').boundingBox();
  await page.screenshot(band
    ? { path: out, fullPage: true, clip: { x: 0, y: band[0], width: box.width, height: Math.min(band[1], box.height) - band[0] } }
    : { path: out, fullPage: true, clip: box });
  if (r.mw !== r.sw) console.log(`ATTENTION largeurs différentes : maquette ${r.mw}px, capture ${r.sw}px — capturer à la largeur de la maquette.`);
  if (r.mh !== r.sh) console.log(`Hauteurs : maquette ${r.mh}px, capture ${r.sh}px (écart ${r.sh - r.mh}px : un bloc trop haut ou trop bas décale tout ce qui suit).`);
  console.log(`${r.pct}% de pixels différents (seuil ${threshold}).`);
  console.log(r.bands.length ? `Zones à examiner (y) : ${r.bands.map(([s, e]) => `${s}-${e}`).join(', ')}\nBandes (y1-y2:px) : ${r.bands.map(b => `${b[0]}-${b[1]}:${b[2]}`).join(' ')}` : 'Aucune zone d’écart.');
  console.log(out);
} finally {
  await browser.close();
}
