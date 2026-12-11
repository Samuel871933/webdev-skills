// Usage : node optimiser.mjs <dossier-source> <dossier-sortie> [largeur-max] [qualité]
// Convertit PNG/JPG en WebP (alpha gardé, EXIF redressé, sans agrandir). Les sources ne sont jamais modifiées.
// Prérequis : `npm i sharp` dans le projet qui lance le script (sharp n'est pas global).
import { readdirSync, mkdirSync, statSync } from 'node:fs';
import { join, parse } from 'node:path';
import sharp from 'sharp';

const [src, out, width, quality = '82'] = process.argv.slice(2);
if (!src || !out) { console.error('Usage : node optimiser.mjs <src> <sortie> [largeur] [qualité]'); process.exit(1); }
mkdirSync(out, { recursive: true });

for (const f of readdirSync(src).filter((n) => /\.(png|jpe?g)$/i.test(n))) {
  const dest = join(out, `${parse(f).name}.webp`);
  let img = sharp(join(src, f), { limitInputPixels: 50e6 }).rotate();
  if (width) img = img.resize({ width: Number(width), withoutEnlargement: true, kernel: 'lanczos3' });
  await img.webp({ quality: Number(quality), alphaQuality: 90, effort: 6 }).toFile(dest);
  console.log(f, '->', dest, `${Math.round(statSync(join(src, f)).size / 1024)} Ko -> ${Math.round(statSync(dest).size / 1024)} Ko`);
}
