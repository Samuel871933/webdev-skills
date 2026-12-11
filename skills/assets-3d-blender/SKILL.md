---
name: assets-3d-blender
description: Pipeline pour fabriquer des assets 3D web en code Blender procédural (build_*.py, kit.py) jusqu'au GLB optimisé chargé par Three.js (gltf-transform, meshopt, WebP 1024 px) ; à utiliser pour « génère un modèle Blender », « exporte en glb », « optimise le glb », « asset 3D pour le site », « Poly Haven ».
disable-model-invocation: true
---

# Assets 3D : Blender procédural vers GLB Three.js

Pipeline extrait de chibifarm (assets par famille, export par collection) et Portfoulio (une scène, optimisation gltf-transform). Pour le travail interactif via MCP (inspection de scène, `execute_python`, captures), utilise la skill `blender-mcp` : celle-ci ne la duplique pas.

## Quand l'utiliser

- Tu crées ou modifies des modèles 3D pour un site/jeu Three.js, et tu veux qu'ils soient reproductibles par script (pas de clic dans l'UI).
- Tu exportes ou optimises un GLB.
- Tu importes un asset CC0 (Poly Haven).

Sinon, pas de skill : un modèle unique acheté ou fourni se passe directement à `gltf-transform`.

## Structure

```
tools/blender/
  kit.py            # helpers partagés (matériaux, collection+racine, finish)
  build_<famille>.py # une famille d'assets = un script
  export_glb.py     # une collection top-level = un .glb
  export_all.sh     # boucle sur assets/source/*.blend
  preview.py        # rendu PNG de contrôle
assets/source/*.blend   # sources (générées : on modifie le script, pas le .blend)
public/models/*.glb + manifest.json
```

- **Un `build_<famille>.py` par famille** (insectes, poissons, structures…) : chibifarm `tools/blender/` contient `build_insects.py`, `build_fish.py`, `build_town.py`, etc.
- **`kit.py` partagé** : `from kit import *` après `sys.path.insert(0, os.path.dirname(__file__))` (chibifarm `tools/blender/build_insects.py:10,13`).
- **Une collection = un `.glb`**, nom de collection = nom du fichier (chibifarm `README.md:445,457`, `tools/blender/export_glb.py:13,32`).
- **Le build est idempotent** : `start(name)` vide la collection puis la recrée (chibifarm `kit.py:34-52`). Relancer ne duplique rien.
- Tout l'asset est **parenté à l'Empty racine** du même nom ; cet Empty définit l'origine (chibifarm `README.md:464`).
- Chaque script documente son lancement en en-tête (`blender -b … --python …`) et la commande d'export de ses assets (chibifarm `build_insects.py:9-11`).

Squelette de `kit.py` : voir `kit-exemple.py` (à côté de ce fichier). Usage typique d'un build :

```python
import os, sys, bpy, bmesh
sys.path.insert(0, os.path.dirname(__file__))
from kit import *
import kit                      # kit.col / kit.root : collection et racine courantes

M = {'wood': mat('Bois', '8a5a2e'), 'leaf': mat('Feuillage', '5ca63a')}
start('bench', origin=(0, 0, 0))
bm = bmesh.new()
bmesh.ops.create_cube(bm, size=1)
finish(new_obj(bm), M['wood'], loc=(0, 0, 0.5), bevel=0.02, name='bench_seat')
```

Sur une scène unique (Portfoulio), reparts d'un `.blend` vide : `bpy.ops.wm.read_factory_settings(use_empty=True)` **avant** d'importer les modules qui créent des matériaux à l'import (Portfoulio `blender/build_scene.py:12,19`).

## Lancement headless

```bash
# build : régénère les assets d'un .blend
blender -b assets/source/decor.blend --python tools/blender/build_insects.py
# scène from scratch, sans .blend d'entrée
blender -b --python blender/build_scene.py
```
- Variable `BLENDER` pour pointer un autre binaire (`"${BLENDER:-blender}"`, chibifarm `export_all.sh:6`).
- Arguments propres au script après `--` : `sys.argv[sys.argv.index('--') + 1:]` (chibifarm `export_glb.py:10`).
- Un `blender -b` qui échoue silencieusement : filtre la sortie sur `Error` (chibifarm `export_all.sh:6`).

## Export GLB

Export Blender glTF, depuis le script, pour chaque collection top-level (chibifarm `export_glb.py:31-38`) :

```python
bpy.ops.export_scene.gltf(filepath=..., export_format='GLB', use_selection=True,
                          export_apply=True, export_extras=True, export_yup=True)
```
- `use_selection=True` : seul l'asset de la collection part.
- Déplace les racines à l'origine **pendant** l'export, puis remets-les : la grille de rangement dans Blender ne fuit pas dans le jeu (chibifarm `export_glb.py:19-25,39-40`).
- `export_extras=True` : les propriétés personnalisées (`outline`, `wind`, `hideInFirstPerson`) deviennent `userData` côté Three.js (chibifarm `export_glb.py:36`, Portfoulio `build_scene.py:190`).
- **`export_apply`** : `True` quand l'asset n'a que bevel/subdivision (chibifarm, voulu : `CLAUDE.md:14-15`). `False` si un modificateur **Array** est présent : baké, il gonfle le fichier (1 Mo → 56 Mo, `blender-mcp/SKILL.md:445-447`). Répète les instances au runtime.
- Un `manifest.json` (liste triée des `.glb`) permet au jeu de charger tout ce qui existe (chibifarm `export_glb.py:43-46`).
- Export tout un dossier : `npm run assets` = `tools/blender/export_all.sh` (chibifarm `package.json:11`) ; seulement certains assets : `npm run assets -- house crop_carrot_3` (chibifarm `README.md:456`).
- Exporte **sans compression** : Draco/meshopt vient après, jamais deux fois (voir ci-dessous).

## Optimisation gltf-transform

Commande exacte de Portfoulio (`package.json:9`) :

```bash
gltf-transform optimize blender/scene.glb public/scene.glb --compress meshopt --texture-compress webp --texture-size 1024 --join false --flatten false --instance false --palette false --simplify false --prune-attributes false
```
- Les `--xxx false` sont **obligatoires** dès que le code retrouve les objets par leur nom : `join`, `flatten`, `instance`, `palette` fusionnent ou aplatissent la hiérarchie et casseraient `Screen_L`, `Key_<code>`, `Head`… ; `simplify` détruit la géométrie (`blender-mcp/SKILL.md:482`).
- Résultat Portfoulio : ≈ 18 Mo → 3,6 Mo (`README.md:16`).
- Décodeur côté Three.js : meshopt (`MeshoptDecoder`) ; Draco demande `DRACOLoader`. Choisis l'un, pas les deux.
- Variante par étapes (quand `optimize` est trop agressif) : `resize --width 1024 --height 1024`, puis `webp --quality 90`, puis `draco` **en dernier** (`blender-mcp/SKILL.md:482-495`).
- Si l'asset est livré brut (chibifarm), la compression se fait au build du site : `tools/pack-models.mjs` regroupe les `.glb` de `dist/models/` en un `pack-<empreinte>.bin` + `pack.json` (une requête au lieu de 165 ; nom = hash du contenu, cache d'un an) ; `npm run build` enchaîne `vite build && node tools/pack-models.mjs && node tools/compress.mjs` (chibifarm `package.json:8`).

## Budgets

| Cible | Budget |
|---|---|
| Hero (modèle principal) | < 50 000 triangles |
| Props | < 5 000 triangles |
| Textures | 1024 px max (`--texture-size 1024`), WebP |
| Couleurs unies | pas de texture : Base Color seule |

Les triangles : compte avec `gltf-transform inspect <fichier>.glb` après l'optimisation, pas dans Blender (le bevel et les modificateurs appliqués les multiplient). Budgets de la checklist 3D de l'utilisateur ; chibifarm vise des modèles à couleurs unies, bevel baké.

## Prévisualisation

- **Rendu de contrôle** avant l'export : `PREVIEW_DIR=<dossier> blender -b assets/source/<fichier>.blend --python tools/blender/preview.py -- <collection>` ; ouvre le PNG (chibifarm `CLAUDE.md:14`, `preview.py:3-4`). Il sort 3 vues orthographiques (face, 3/4, dessus) côte à côte en Workbench, sans toucher au `.blend` (`preview.py:1-2,12`). Les couleurs viennent de `diffuse_color`, que `kit.mat()` remplit (`preview.py:17`, `kit.py:24`).
- **Aperçu dans le rendu du jeu** : `npm run dev`, puis `http://localhost:5173/tools/preview.html?m=tree_round,tree_apple` (`README.md:475-476`). Options d'URL : `m`, `cam=game|close|front`, `rot`, `s`, `gap` (`tools/preview.html:22-29`).
- Après un changement de script, rends d'abord, regarde, exporte ensuite.

## Règles

1. **Unités : mètres, échelle 1 à l'export** (Blender 1 unité = 1 m). « À l'échelle du jeu (1) » : chibifarm `README.md:454` (Bourgcity). Vérifie l'échelle contre un objet connu (porte ≈ 2 m).
2. **Y-up à l'export** : `export_yup=True` (chibifarm `export_glb.py:37`) ; Blender reste Z-up, ne tourne pas les objets pour compenser. Note l'orientation de face : chibifarm = `-Y` dans Blender (`preview.py:11`), Portfoulio = `+Y` (`build_scene.py:5`).
3. **Origine au sol** : l'Empty racine définit le pied de l'asset, `z = 0` à l'export (chibifarm `README.md:464`, `export_glb.py:21-22`). Pivot au point de rotation pour ce qui s'anime (`legL`, `armR` : origine = point de rotation, chibifarm `README.md:478`). Origine = point de prise pour un outil (`README.md:11`).
4. **Noms stables, lus par le code, jamais renommés** : Empties de pivot, points d'accroche (`<arme>_muzzle`, `<arbre>_fruit_<n>`), maillages cachés de logique (`hidden`). Liste maintenue dans le README du projet (chibifarm `README.md:478-483`, Portfoulio `README.md:17` : `Screen_L`, `Key_<code>`, `Head`). Change le script **et** le code qui lit le nom, dans le même commit.
5. **Matériaux partagés par nom** : `mat(name, hex)` réutilise le matériau existant ; changer `Feuillage` recolore tous les arbres (chibifarm `README.md:458`, `kit.py:13-25`). Recolore par espèce en suffixant le nom (`Abeille_rayure`, `Sauterelle_fonce`, `build_insects.py:30-40`).
6. **Couleurs en sRGB → linéaire** : passe par `srgb()` avant de les poser dans la Base Color (chibifarm `kit.py:8-10`).
7. **Un seul mesh pour ce qui est instancié par milliers** (herbes : chibifarm `README.md:470`).
8. **Les sources sont les scripts** : modifier `build_*.py`, pas le `.blend` généré (chibifarm `README.md:456,480`). Garde le `.blend` rangé, versionné si le script en dépend (`mat()` y lit la palette).
9. **Matériaux procéduraux** (Noise, Color Ramp, bump) : perdus à l'export. Utilise des valeurs plates, ou bake en texture (`blender-mcp/SKILL.md:453-464`).
10. **Triangles** : bevel `segments=3` et plus multiplient les faces ; garde `limit_method='ANGLE'` (`kit.py:69-70`).

## Assets CC0 Poly Haven

Service distant public, **sans clé** : `https://api.polyhaven.com/files/<id>` (Portfoulio `blender/fetch_polyhaven.mjs:23`).

```bash
node blender/fetch_polyhaven.mjs    # télécharge dans blender/vendor/<id>/
```
- Modèles : `gltf['1k']` (le `.gltf` + `include` pour ses textures) ; textures : `Diffuse`, `Rough`, `nor_gl` en `1k`/`jpg` (`fetch_polyhaven.mjs:26-35`). 1k suffit : la cible est 1024 px.
- **Vérifie le MD5** de chaque fichier contre celui de l'API et abandonne sur écart (`fetch_polyhaven.mjs:13-18`) ; saute le téléchargement si le fichier est déjà là (`:14`).
- Téléchargement **avant** le build, une fois (prérequis noté en tête de `build_scene.py:3`). `vendor/` n'est pas du code : ne le modifie pas, importe-le depuis le build.
- **Consigne la licence** : liste chaque asset (id, URL, licence CC0, date) dans le README du projet. Portfoulio ne note aujourd'hui que « Poly Haven (CC0) » en commentaire (`blender/props.py:2`) ; fais mieux, un fichier `CREDITS` ou un tableau.
- Autres sources CC0 de Portfoulio : Human Base Meshes (Blender Studio), zip + MD5 (`fetch_polyhaven.mjs:38-42`).
- Reuse d'abord : cherche dans la bibliothèque du projet avant de télécharger.

## Pièges connus

- **Modificateur Array + `export_apply=True`** : fichier ×50 (voir Export).
- **Draco puis re-encodage** : ré-encoder un GLB déjà Draco le corrompt. Exporte brut, compresse une seule fois en dernier (`blender-mcp/SKILL.md:449-451`).
- **`optimize` sans les `--xxx false`** : noms et hiérarchie cassés, le code ne trouve plus ses objets (voir Optimisation).
- **Noms glTF ≠ noms Blender** : espaces → `_`, points supprimés (`Sphere.003` → `Sphere003`). Lis les noms dans le GLB exporté, ou n'utilise que `[a-z0-9_]` (`blender-mcp/SKILL.md:466-480`).
- **Matériaux créés à l'import d'un module** : `read_factory_settings` d'abord, sinon ils sont effacés (Portfoulio `build_scene.py:19`).
- **Racines décalées pour le rangement en grille** : si tu n'ancres pas à l'export, le décalage part dans le jeu (chibifarm `export_glb.py:3-4`).
- **Mesh orphelin après relance** : `start()` supprime les meshes sans utilisateur (`kit.py:47-49`) ; fais pareil dans un nouveau kit.
- **Caméras** : exporte-les seulement pour une scène animée (`export_cameras=True`), une seule caméra (Portfoulio `README.md:15`).
- **Propriétés personnalisées** (`outline`, `wind`, `hidden`) : vues côté Three.js seulement avec `export_extras=True`.
- **Texture trop lourde** : sans `--texture-size 1024`, les JPG 4k restent 4k.

## Checklist avant livraison

1. Rendu `preview.py` regardé ; échelle et origine corrects.
2. Triangles sous budget (`gltf-transform inspect`).
3. `gltf-transform optimize …` avec les flags ; Three.js charge le résultat (decoder meshopt présent).
4. Noms lus par le code vérifiés dans le GLB final.
5. Licence et origine de chaque asset externe consignées.
