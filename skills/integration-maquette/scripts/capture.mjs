#!/usr/bin/env node
// Full-page screenshots of one URL at each mockup width.
// node capture.mjs <url> <nom> [--widths 375,768,1440] [--out shots] [--hide ".cookie,#chat"] [--engine chromium|webkit|firefox]
// Output: <out>/<nom>-<largeur>.png (one line per file on stdout).
import { mkdirSync } from 'node:fs';
import { loadBrowserType, openStable, args } from './lib.mjs';

const a = args(process.argv.slice(2));
const [url, name] = a._;
if (!url || !name) { console.error('Usage: node capture.mjs <url> <nom> [--widths 375,768,1440] [--out shots] [--hide sel] [--engine webkit]'); process.exit(2); }
const widths = String(a.widths || '375,768,1440').split(',').map(Number);
const out = a.out || 'shots';
const hide = a.hide ? String(a.hide).split(',') : [];
const engine = a.engine || 'chromium';

const type = await loadBrowserType(engine);
mkdirSync(out, { recursive: true });
const browser = await type.launch();
try {
  for (const width of widths) {
    const page = await openStable(browser, url, width, { hide });
    const suffix = engine === 'chromium' ? '' : `-${engine}`;
    const file = `${out}/${name}-${width}${suffix}.png`;
    await page.screenshot({ path: file, fullPage: true });
    console.log(file);
    await page.close();
  }
} finally {
  await browser.close();
}
