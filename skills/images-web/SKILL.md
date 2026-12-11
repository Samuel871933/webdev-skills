---
name: images-web
description: Produire, convertir et optimiser des images pour le web en local (WebP via sharp ou Imagick, sprites, illustrations, icônes SVG, planches générées par canvas + Playwright), à utiliser pour « optimise les images », « convertis en WebP », « fais une icône / un sprite / une illustration », « redimensionne », « image de quête / avatar / décor », ou quand une image doit venir d'un générateur IA.
disable-model-invocation: true
---

# Images web : produire, optimiser, contrôler

Tout se fait en local, par script relançable. Les images IA se délèguent à Codex ou Gemini par la messagerie Vigie : voir « Générateur IA ».

## Quand l'utiliser
- Une image est trop lourde, trop grande ou au mauvais format pour le site.
- Il faut un sprite, une illustration d'en-tête, un avatar, un décor ou une icône.
- Une image doit être dessinée par du code (SVG, canvas) plutôt que téléchargée.
- Une image doit venir d'un générateur IA (prompt + sources à ranger).

## Choisir le format
| Besoin | Format | Réglage vu dans les projets |
|---|---|---|
| Photo, illustration, scène | WebP | qualité 78 (illustrations de quêtes, avatars), 86 (décors de carte), 88 (Imagick : cachets) |
| Sprite / décor transparent | WebP avec alpha | `alphaQuality: 90`, `effort: 6` |
| Icône, logo, pictogramme | SVG inline ou sprite SVG | pas de raster |
| Image ultra légère, navigateurs récents | AVIF (`.avif({ quality: 50 })`) | jamais utilisé dans les projets : à proposer, pas à imposer |
| Planche d'animation (sprite sheet) | PNG ou WebP, cases de taille fixe | voir « Génération par code » |

- Sur une qualité 78-88, ne descends pas en dessous sans contrôle visuel (aplats dégradés, bords de sprites).
- WebP partout par défaut ; garde le PNG original comme source, jamais comme fichier servi.

## Dossiers et nommage
- `source/` à côté de l'export : originaux PNG, prompts, planches brutes. `public/` (ou équivalent) : uniquement les exports.
- Les sources restent intactes ; les exports se régénèrent par script (`node scripts/<nom>.js`, commande en tête du script).
- Versionne le nom quand une image change : `decor-pine-v4.png` donne `decor-pine-v5.webp` (cache navigateur).
- Un avatar téléversé prend un nom unique : `<type>-<id>-<8 hex aléatoires>.webp`.
- Taille fixe par usage : toutes les illustrations d'une même série au même format (ex. 960 × 400).

## sharp (Node)
`sharp` n'est pas global : `npm i sharp` dans le projet. Le script d'exemple est `optimiser.mjs` (dossier de cette skill) : `node optimiser.mjs <src> <sortie> [largeur] [qualité]`, testé sur une image temporaire (sharp 0.35.5 d'un projet voisin).

Redimensionner sans agrandir, WebP, lot :
```js
import sharp from 'sharp';
await sharp('source/hero.png')
  .rotate()                                              // redresse l'EXIF
  .resize({ width: 960, withoutEnlargement: true, kernel: 'lanczos3' })
  .webp({ quality: 82, alphaQuality: 90, effort: 6 })
  .toFile('public/img/hero.webp');
```
Recettes :
- Recadrer à un format fixe : `.resize(960, 400, { fit: 'cover', position: 'attention' })` (ou `'centre'`).
- Tenir dans une boîte : `.resize({ width: 360, height: 240, fit: 'inside', withoutEnlargement: true })`.
- Composer des sprites sur un décor : `sharp(fond).composite([{ input, left, top }])`, fond flouté `.blur(6).modulate({ brightness: 0.68 })`.
- Images envoyées par des utilisateurs : `sharp(buffer, { limitInputPixels: 50e6 })` puis `.rotate()` ; WebP sans métadonnées par défaut ; message d'erreur propre si le fichier est illisible.
- Lot : boucle `for` sur une table `[source, cible, largeurMax]`, affiche la taille avant / après en Ko.
- Ombre portée dessinée dans l'image plutôt qu'en CSS pour des centaines de petits éléments (`filter: drop-shadow` coûte un rendu hors écran par élément) : silhouette noire à 48 %, décalée puis floutée, à l'échelle de l'image.
- Taille de sortie = environ 2 × la taille affichée pour les écrans haute densité (case de 53 × 38 affichée : 192 px de large ; texture d'eau 318 px affichés : 640 px).

## Imagick (PHP)
Pour les sites PHP et les scripts de traitement de sprites (découpe, alpha, recoloration) :
```php
$img = new Imagick($src);
$img->trimImage(0);                 // rogne la transparence
$img->setImagePage(0, 0, 0, 0);     // oublie l'ancien cadre après un rognage
$img->resizeImage($w, $h, Imagick::FILTER_LANCZOS, 1.0);
$img->setImageFormat('webp');
$img->setImageCompressionQuality(88);
$img->stripImage();                 // supprime les métadonnées
$img->writeImage($dest);
```
- Canevas transparent : `$c = new Imagick(); $c->newImage($W, $H, new ImagickPixel('transparent'), 'png');` puis `compositeImage($img, Imagick::COMPOSITE_OVER, $x, $y)`, centré avec `intdiv`.
- Mise à l'échelle qui garde le ratio : `$scale = min(($W - 4) / $w, ($H - 4) / $h)` (2 px de marge de chaque côté).
- Vérifie l'entrée avant de traiter : `getImageAlphaChannel()` pour un cachet qui doit être transparent, dimensions exactes d'une planche (1774 × 887 attendu dans le script des sigles).
- `exportImagePixels` / `importImagePixels` pour recolorer pixel par pixel (garde l'alpha, ignore les pixels dont l'alpha est < 8-24).
- Après `clone`, `clear()` les objets : la mémoire d'Imagick ne se libère pas seule.

## Génération par code (local, sans IA)
1. **Planche d'icônes SVG** : un module `icons.js` exporte `icon(name)` et `ICON_NAMES` ; une page de planche affiche toutes les icônes en grand (48 px) et en petit (20 px, taille du texte) dans une grille. Aucune emoji dans l'interface : icônes dessinées, contour et aplats cohérents.
2. **Canvas HTML en PNG** : une page dessine (ou rend un modèle 3D) dans un `<canvas>`, une case par image dans une planche (ex. 8 images de 128 px côte à côte), puis `canvas.toDataURL('image/png')` vers un lien `download` et `window.__sheet = url` pour qu'un script l'écrive dans `public/`.
3. **Rendu sans clic avec Playwright** (installé côté Node dans certains projets : vérifie `node_modules/playwright` du projet avant) :
```js
import { chromium } from 'playwright';
const b = await chromium.launch(); const p = await b.newPage();
await p.goto('http://localhost:5173/tools/runner.html');
await p.waitForFunction(() => window.__sheet);
const url = await p.evaluate(() => window.__sheet);
(await import('node:fs')).writeFileSync('public/loader-runner.png', Buffer.from(url.split(',')[1], 'base64'));
await b.close();
```
Le serveur de dev doit tourner (lance-le toi-même, arrête-le ensuite). Pour une simple capture : `p.screenshot({ path })` ou `locator.screenshot()`.
4. Planche animée en CSS : `background: url(sheet.png) 0 0 / 800% 100%` (N cases = N × 100 %) avec `animation: run .75s steps(8) infinite` et `background-position` final de `100 × N/(N-1)` % (114,2857 % pour 8 cases, 133,333 % pour 4).

## Générateur IA (si une image doit en venir)
- **Claude ne génère pas d'images : il délègue par la messagerie Vigie** à un agent qui en génère (Codex/ChatGPT avec son outil image_gen, ou Gemini) :
  1. Écris le prompt dans `source/generation-vN.md` (voir ci-dessous).
  2. `qui()` : trouve un agent Codex ou Gemini actif (de préférence sur le même projet). Aucun actif → demande à l'utilisateur d'en ouvrir un ; en attendant, SVG, canvas ou placeholder, et dis-le.
  3. `envoyer(de: <ton nom>, a: <agent>, projet: <cwd>, message: …)` : chemin absolu du fichier de prompt, section à générer, chemin absolu de sortie (`source/xxx-generation.png`), taille et exigences (alpha réel, pas de damier, pas de texte). Une image par message.
  4. `attendre(moi, projet, 50)` en boucle jusqu'à la réponse, puis vérifie que le fichier existe et contrôle-le (section « Contrôle visuel ») avant de normaliser.
- Pas de clé d'API ni d'appel direct à un service d'images depuis le code du projet, sauf demande explicite de l'utilisateur.
- Écris d'abord le prompt dans `source/generation-vN.md`, à côté des images, avec la date et l'outil utilisé. Une section par image : nom de l'export, taille cible (sprite 320 × 280), puis le prompt.
- Structure du prompt qui a servi : `Use case:` (precise-object-edit pour retoucher un fond, stylized-concept pour un sprite), `Asset type:` (format, ex. landscape 1536x1024), style de référence, vue (3/4 isométrique, lumière en haut à gauche), positions des éléments en % (x50% y74%).
- Exigences utiles pour un sprite : un seul sujet entier et centré, vrai fond alpha transparent, « no checkerboard, no text, no UI, no people, no scenery », 5 % de marge transparente, silhouette lisible en petit.
- Garde la sortie brute dans `source/` (`xxx-generation.png`) et l'export normalisé dans `public/` ; le script de normalisation (rognage, mise à l'échelle, canevas à taille fixe, alpha) se relance sur la source.
- Après génération : vérifie que l'alpha existe vraiment (lève une erreur sinon) et nettoie les franges de couleur sur les bords.
- Une image qui remplace un décor provisoire (PNG transparent) doit avoir les dimensions du format et son sol aligné sur celui du plan.

## Contrôle visuel
- Ouvre chaque image produite avec l'outil Read (il affiche les PNG/JPG/WebP) avant de dire « fait ». Fond d'échiquier ou damier gris dans l'image = faux alpha à refaire.
- Compare le poids avant / après (Ko affichés par le script) et la taille réelle : `sharp(f).metadata()`.
- Teste sur fond clair et sombre pour les sprites transparents (frange blanche ou noire).
- Dans la page : zéro console error, image nette à 2 × la taille affichée.

## Visuels réseaux sociaux
- Avant un rendu vidéo (3 min chacun), rends des images de contrôle en une seule commande et regarde-les avec Read : `node scripts/stills.mjs <id> 20 300 690 870` (frames = secondes × 30).
- Zones à éviter sur TikTok : environ 150 px en haut, 400 px en bas, 130 px à droite ; texte lisible, pas coupé, pas de spoiler.
- Formats : 1280 × 720 (youtube, 16:9) et 720 × 1280 (tiktok, 9:16) ; en 9:16 garde les sujets entre 15 et 85 % de la largeur.

## Pièges notés
- Sources > 1 200 px pour une case de 53 × 38 : le navigateur décode tout (~6 Mo chacune) et ralentit le glisser. Réduis à ~2 × l'affichage.
- Oublier `withoutEnlargement` agrandit les petites images : flou et poids inutile.
- Après un rognage Imagick, `setImagePage(0, 0, 0, 0)` ; sinon le cadre d'origine reste et décale la composition.
- Imagick `thumbnailImage` : 3e argument `true` = tenir dans la boîte (best fit).
- GIF animé : sharp ne lit que la première image par défaut.
- Le PNG de source reste dans le dépôt : ne le supprime pas, le WebP ne se régénère pas sans lui.
- `sharp` s'exécute avec le `node_modules` du projet : un script lancé hors projet échoue sur `import sharp`.
- Ne pose jamais un prompt de génération dans le chat seulement : sans fichier source, l'image ne se refait pas à l'identique.
