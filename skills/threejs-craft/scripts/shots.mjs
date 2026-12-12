#!/usr/bin/env node
// Fixed-camera captures + numbers + contact sheet for any three.js page.
// node shots.mjs --url http://localhost:5173/ --views a,b,c --go "window.app.goTo(name)" [--out .shots/label]
//   [--wait 1500] [--size 1280x720] [--info "renderer.info.render"] [--css "#hud{display:none}"] [--refs dir] [--headed] [--force]
// `--go` is JS run in the page with `name` bound to the view; without it, one shot of the page as is.
// `--info` is a JS expression evaluated per view and stored as is (draw calls, triangles...).
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]);
  return acc;
}, []));
if (!args.url) { console.error('usage: shots.mjs --url <page> [--views a,b] [--go "js(name)"] [--out dir]'); process.exit(2); }

const req = createRequire(resolve(process.cwd(), 'x.js'));
let pw;
for (const m of ['playwright-core', 'playwright']) { try { pw = req(m); break; } catch {} }
if (!pw) { console.error('playwright-core not found from this folder: npm i -D playwright-core (uses the installed Chrome, no browser download)'); process.exit(2); }

const [w, h] = String(args.size || '1280x720').split('x').map(Number);
const views = args.views ? String(args.views).split(',') : ['page'];
const out = resolve(args.out || join('.shots', new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')));
if (existsSync(out) && readdirSync(out).length && !args.force) { console.error(`${out} already holds a round: pick a new --out or add --force`); process.exit(2); }
mkdirSync(out, { recursive: true });
const wait = Number(args.wait || 1500);

const gpu = ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])];
let browser;
for (const channel of ['chrome', 'msedge', undefined]) {
  try { browser = await pw.chromium.launch({ channel, headless: !args.headed, args: gpu }); break; } catch {}
}
if (!browser) { console.error('no Chrome/Edge/Chromium could be launched'); process.exit(2); }
const page = await browser.newPage({ viewport: { width: w, height: h } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.message)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(String(args.url), { waitUntil: 'load' });
if (args.css) await page.addStyleTag({ content: String(args.css) }); // hide UI over the scene
await page.waitForTimeout(Math.max(wait, 2500)); // first frames compile shaders

const gpuName = await page.evaluate(() => {
  const gl = document.createElement('canvas').getContext('webgl2');
  const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
  return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown';
});

// image stats computed in the page (no node image deps): luminance, clipping, saturation, fps
const stats = (src) => page.evaluate(async (src) => {
  const img = new Image(); img.src = src; await img.decode();
  const c = new OffscreenCanvas(256, Math.round(256 * img.height / img.width));
  const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height).data;
  let n = 0, sum = 0, sq = 0, black = 0, white = 0, sat = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    n++; sum += l; sq += l * l; sat += mx ? (mx - mn) / mx : 0;
    if (l < 8) black++; if (l > 247) white++;
  }
  const mean = sum / n;
  return { luma: +(mean / 255).toFixed(3), contrast: +(Math.sqrt(sq / n - mean * mean) / 255).toFixed(3),
    black: +(black / n).toFixed(3), white: +(white / n).toFixed(3), sat: +(sat / n).toFixed(3) };
}, src);
const fps = () => page.evaluate(() => new Promise((ok) => {
  let f = 0; const t0 = performance.now();
  const tick = () => (++f, performance.now() - t0 < 1500 ? requestAnimationFrame(tick) : ok(Math.round(f * 1000 / (performance.now() - t0))));
  requestAnimationFrame(tick);
}));

const rows = [];
for (const name of views) {
  if (args.go) await page.evaluate(([code, name]) => new Function('name', code)(name), [String(args.go), name]);
  await page.waitForTimeout(wait);
  const file = `${name}.png`;
  const png = await page.screenshot({ path: join(out, file) });
  const row = { name, file, ...(await stats(`data:image/png;base64,${png.toString('base64')}`)), fps: await fps() };
  if (args.info) row.info = await page.evaluate((e) => { try { return JSON.parse(JSON.stringify(eval(e))); } catch (err) { return String(err); } }, String(args.info));
  rows.push(row);
  console.log(name, JSON.stringify(row));
}

// contact sheet: captures in a grid, optional reference photos in a last row
const refs = args.refs && existsSync(String(args.refs))
  ? readdirSync(String(args.refs)).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).slice(0, 4).map((f) => join(String(args.refs), f)) : [];
const uri = (p) => `data:image/${extname(p).slice(1).replace('jpg', 'jpeg')};base64,${readFileSync(p).toString('base64')}`;
const cell = (src, cap) => `<figure><img src="${src}"><figcaption>${cap}</figcaption></figure>`;
const html = `<style>body{margin:0;background:#111;color:#ddd;font:13px monospace;display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px}
figure{margin:0}img{width:100%;display:block}figcaption{padding:2px 4px}</style>` +
  rows.map((r) => cell(uri(join(out, r.file)), `${r.name} · L${r.luma} C${r.contrast} S${r.sat} ■${r.black} □${r.white} · ${r.fps}fps`)).join('') +
  refs.map((p) => cell(uri(p), `REF ${p.split(/[\\/]/).pop()}`)).join('');
const sheet = await browser.newPage({ viewport: { width: 1800, height: 400 } });
await sheet.setContent(html, { waitUntil: 'load' });
await sheet.screenshot({ path: join(out, 'sheet.png'), fullPage: true });

writeFileSync(join(out, 'shots.json'), JSON.stringify({ url: args.url, size: `${w}x${h}`, gpu: gpuName, errors, rows }, null, 2));
await browser.close();
console.log(`\ngpu: ${gpuName}${/swiftshader|llvmpipe|software/i.test(gpuName) ? '  (SOFTWARE: fps meaningless)' : ''}`);
if (errors.length) console.log(`page errors (${errors.length}):\n  ${[...new Set(errors)].slice(0, 5).join('\n  ')}`);
console.log(`sheet: ${join(out, 'sheet.png')}`);
