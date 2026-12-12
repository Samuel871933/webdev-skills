# Recettes three.js

Réglages de départ, à valider par capture. Vérifie les noms d'API sur la version installée (`node_modules/three/package.json`) : three renomme et déprécie souvent ; un avertissement console « deprecated » se corrige tout de suite.

## Sommaire
1. Rendu et étalonnage · 2. Lumière et environnement · 3. Ciel et brouillard · 4. Terrain et îles · 5. Eau · 6. Végétation et instancing · 7. Post-process · 8. Perf et mémoire

## 1. Rendu et étalonnage
```js
renderer.outputColorSpace = THREE.SRGBColorSpace;        // défaut récent, à confirmer
renderer.toneMapping = THREE.AgXToneMapping;             // ou ACESFilmicToneMapping (plus contrasté), NeutralToneMapping (fidèle)
renderer.toneMappingExposure = 1.0;                      // règle l'exposition AVANT de toucher aux intensités
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
```
- Textures de couleur (albedo) : `texture.colorSpace = THREE.SRGBColorSpace`. Normal/roughness/AO : laisser linéaire. Une couleur délavée ou trop sombre vient souvent de là.
- Couleurs écrites en hex dans le code = sRGB ; `new THREE.Color('#3a7')` gère la conversion.
- Cible de lecture : luminance moyenne 0,35-0,55 pour une scène de jour, écrêtage < 2 %.

## 2. Lumière et environnement
- Un soleil (`DirectionalLight`) + une lumière de ciel (`HemisphereLight` ciel/sol) ou un environnement PMREM. Jamais une `AmbientLight` seule : elle aplatit tout.
- Environnement sans HDR : `scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture` (`three/addons/environments/RoomEnvironment.js`), ou depuis le ciel (`pmrem.fromScene(skyScene)`) pour que les reflets aient la couleur du ciel. `scene.environmentIntensity` dose l'apport.
- Soleil bas = ombres longues et chaudes, ciel opposé froid : décaler la teinte soleil (orangé) et hémisphère (bleuté) donne du volume gratuitement.
- Ombres : caméra d'ombre serrée sur la zone vue (`shadow.camera.left/right/top/bottom`), qui suit la caméra par pas d'un texel (évite le scintillement) ; `shadow.bias` ~ -0.0005 et `shadow.normalBias` ~ 0.02-0.05 contre l'acné. Grandes scènes : CSM (`three/addons/csm/CSM.js`).
- Contact : sous un objet posé, une ombre douce (décal en dégradé radial ou AO en couleurs de sommets) évite l'effet « flotte ».

## 3. Ciel et brouillard
- Ciel : `Sky` (`three/addons/objects/Sky.js`, turbidité/rayleigh) ou dôme en dégradé shader (zénith → horizon).
- `scene.fog = new THREE.Fog(couleurHorizon, near, far)` ou `FogExp2` ; **la couleur du brouillard = la couleur du ciel à l'horizon**, sinon on voit une ligne.
- Perspective atmosphérique : au loin, contraste et saturation baissent et la teinte tire vers le ciel. Le brouillard le fait en partie ; pour les matériaux custom, ajouter `#include <fog_fragment>`.

## 4. Terrain et îles
- Bruit fractal (fBm) sur une forme de base (masque radial pour une île) ; érosion simple ou terrasses pour casser le côté « blob ».
- Couleur par hauteur ET pente : sable près de l'eau, herbe sur le plat, roche sur les pentes fortes (`1 - normal.y`), mélangée par bruit pour éviter les bandes nettes.
- AO bon marché en couleurs de sommets (creux plus sombres) ; variation de teinte basse fréquence pour casser la répétition.
- La silhouette compte plus que le détail : vérifier la vue lointaine d'abord.

## 5. Eau
- Couleur par profondeur : turquoise clair sur haut-fond → bleu profond au large (profondeur lue depuis la hauteur du terrain ou une depth texture).
- Fresnel : plus de reflet du ciel en vue rasante, plus de transparence/couleur en vue plongeante. Au loin l'eau doit prendre la valeur du ciel.
- Écume au rivage (bande selon la profondeur + bruit animé) et sur les crêtes des vagues ; vagues de Gerstner (somme de 3-6 directions) pour la forme, normal maps défilantes pour le détail.
- Reflet du soleil : un spéculaire étroit et fort, pas un plan blanc. Éviter la grille de vertices visible au loin (LOD ou maillage radial dense près de la caméra).

## 6. Végétation et instancing
- `InstancedMesh` : par instance, rotation Y aléatoire, échelle 0,8-1,25, légère inclinaison, teinte (`setColorAt`) variée. Répartition par bruit ou Poisson disk, densité selon pente/hauteur, pas de grille.
- Vent : déplacement dans le vertex shader pondéré par la hauteur du sommet, phase par instance.
- Après modification : `mesh.instanceMatrix.needsUpdate = true` ; `computeBoundingSphere()` si les instances bougent beaucoup (culling).

## 7. Post-process
- Peu, juste : étalonnage/vignette légère, bloom seulement sur ce qui émet (seuil haut), SMAA/FXAA si pas de MSAA. Chaque passe se paie en fps : capture avant/après.
- `OutputPass` en dernier (tone mapping + espace couleur) quand on passe par `EffectComposer`.

## 8. Perf et mémoire
- `renderer.info.render.calls` / `.triangles` par vue ; `renderer.info.memory` qui grimpe = fuite (dispose manquant).
- Fusion des pièces fixes par matériau : `mergeGeometries` (`three/addons/utils/BufferGeometryUtils.js`). Matériaux partagés au lieu de clones.
- LOD (`THREE.LOD`) ou imposteur/proxy pour les objets lointains ; frustum culling actif (bounding spheres justes).
- Shaders : `onBeforeCompile` pour étendre un matériau standard plutôt qu'un `ShaderMaterial` complet (on garde lumière, ombres, brouillard).
- Pas de `new Vector3()` ni de closures dans `animate()` ; réutiliser des temporaires.
