// Shared helpers for capture.mjs and check-styles.mjs.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Playwright is resolved from the project being integrated (cwd), not from this skill folder.
export async function loadBrowserType(engine = 'chromium') {
  let pw;
  try {
    const path = createRequire(join(process.cwd(), 'noop.js')).resolve('playwright');
    pw = await import(pathToFileURL(path).href);
  } catch {
    try { pw = await import('playwright'); } catch {
      console.error('Playwright introuvable. Dans le projet : npm i -D playwright && npx playwright install chromium webkit');
      process.exit(2);
    }
  }
  const type = pw[engine] ?? pw.default?.[engine];
  if (!type) { console.error(`Moteur inconnu : ${engine} (chromium, firefox, webkit)`); process.exit(2); }
  return type;
}

export const NO_MOTION = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}';

// Load a page in a stable state: network idle, animations off, lazy content triggered, fonts ready.
export async function openStable(browser, url, width, { height = 900, hide = [] } = {}) {
  const page = await browser.newPage({ viewport: { width, height } });
  try { await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 }); }
  catch { await page.goto(url, { waitUntil: 'load', timeout: 30000 }); }
  await page.addStyleTag({ content: NO_MOTION + (hide.length ? `${hide.join(',')}{visibility:hidden!important}` : '') });
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); }
    window.scrollTo(0, 0);
    await document.fonts.ready;
  });
  // Lazy images stay blank otherwise: force eager loading, then wait (max 10 s) until every img is complete.
  await page.evaluate(async () => {
    document.querySelectorAll('img[loading=lazy]').forEach(i => { i.loading = 'eager'; });
    const t = Date.now();
    while (Date.now() - t < 10000 && [...document.images].some(i => !i.complete)) await new Promise(r => setTimeout(r, 100));
  });
  await page.waitForLoadState('networkidle').catch(() => {});
  return page;
}

// Single naming rule for captures: <nom>-<largeur>[-<moteur>].png (no suffix for chromium); overlays: diff-<that name>.
export const shotName = (name, width, engine = 'chromium') => `${name}-${width}${engine === 'chromium' ? '' : `-${engine}`}.png`;

export function args(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const key = argv[i].slice(2);
      out[key] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
    } else out._.push(argv[i]);
  }
  return out;
}
