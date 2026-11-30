# Vérification : relevé, boucle, vérificateur, validation

## Sommaire
- Relevé : construire `spec.json`
- Boucle : lancer, lire, corriger
- Règles d'écart
- Vérificateur
- Checklist de validation d'une page

## Relevé : construire `spec.json`

Placer `spec.json` à la racine du projet (ou `integration/spec.json`) et le versionner. Il sert à chaque tour de boucle et à la recette finale.

### D'où viennent les valeurs

| Maquette | Méthode |
|---|---|
| **HTML** (Claude Design, intégrateur précédent) | Ne rien recopier : `"mockup": "accueil.html"` sur la page et `"props": [liste]` sur chaque contrôle. Le script lit les valeurs dans la maquette à la même largeur. Capturer aussi la maquette avec `capture.mjs`, pour avoir une base de comparaison exacte pour `overlay.mjs`. |
| **Figma / XD** | Valeurs de l'inspecteur (Dev Mode) : `font-size`, `line-height` en px, `letter-spacing`, couleurs en hex, espacements entre blocs (auto-layout : `gap`, `padding`). Exporter chaque page en PNG à 1x, à la largeur du cadre. |
| **PNG / PDF seuls** | Ouvrir l'image et mesurer les distances en pixels sur l'export à 1x. Noter `"estimé": true` sur le contrôle et passer `--tolerance 2`. Les couleurs se lisent au pixel, au centre d'un aplat. |

Une valeur introuvable ou contradictoire (deux tailles de H2 différentes sur deux maquettes) va dans les questions du fichier de suivi. Ne pas en choisir une au hasard.

### Que contrôler

Par page, et à chaque largeur de maquette, au minimum :
- **Typographie** de chaque niveau visible (H1, H2, H3, texte courant, petits textes, prix) : `font-family`, `font-size`, `font-weight`, `line-height`, `letter-spacing`, `color`, `text-transform`.
- **Boutons et liens** : `background-color`, `color`, `padding`, `border-radius`, `border`, `font-size`, plus l'état `hover` (et `focus` sur les champs).
- **Mise en page** : `width` ou `max-width` du conteneur, `gap` des grilles, `grid-template-columns` ou largeur des cartes, `padding` et `margin` entre les sections.
- **Header et footer** : hauteur, taille du logo, espacements du menu.

Viser 10 à 30 contrôles par page. Un sélecteur doit cibler **un** élément représentatif : `.product-miniature:first-child .price`, pas `.price`.

### Exemple

```json
{
  "baseUrl": "http://localhost:8080",
  "mockupBase": "file:///chemin/projet/maquettes/",
  "hide": ["#cookie-banner", ".chat-widget"],
  "tolerancePx": 1,
  "pages": [
    {
      "name": "accueil", "path": "/", "widths": [375, 768, 1440],
      "checks": [
        { "selector": "h1", "props": { "font-size": "40px", "line-height": "48px", "font-weight": "700", "color": "#14213d" }, "widths": [1440] },
        { "selector": "h1", "props": { "font-size": "28px", "line-height": "34px" }, "widths": [375] },
        { "selector": ".btn-primary", "props": { "background-color": "#fca311", "padding": "14px 28px", "border-radius": "8px" } },
        { "selector": ".btn-primary", "state": "hover", "props": { "background-color": "#e08e00" } },
        { "selector": "#content .container", "props": { "max-width": "1200px" }, "widths": [1440] }
      ]
    },
    {
      "name": "categorie", "path": "/3-vetements", "mockup": "categorie.html", "widths": [375, 1440],
      "checks": [
        { "selector": "#js-product-list .products", "mockupSelector": ".grid-products", "props": ["gap", "grid-template-columns"] },
        { "selector": ".product-miniature:first-child .product-title", "mockupSelector": ".card:first-child h3", "props": ["font-size", "font-weight", "color", "line-height"] }
      ]
    }
  ]
}
```

Clés d'un contrôle : `selector`, `mockupSelector`, `props`, `widths`, `state` (`hover`, `focus`), `pseudo` (`::before`, `::after`, lu par `getComputedStyle(el, pseudo)`), `rect` (`true` : x, y, largeur et hauteur comparés à la maquette ; ou `{ "width": 120, "height": 40 }` en valeurs attendues ; tolérance = `tolerancePx`). `hide` (racine ou page) est appliqué des deux côtés, intégré et maquette. Détail en en-tête de `scripts/check-styles.mjs`.

Valeurs acceptées : px, %, couleurs hex ou rgb, mots-clés (`bold`, `none`…). La comparaison tolère ±`tolerancePx` sur les nombres de même unité. Les couleurs sont normalisées (`#FFF` = `rgb(255, 255, 255)`), et `font-family` ne compare que la première famille. Les valeurs calculées sont en px : écrire `24px`, pas `1.5rem`.

## Boucle : lancer, lire, corriger

À chaque tour :
1. Vider les caches du CMS (PS : cache Smarty et Smart cache CSS/JS ; WP : plugin de cache, transients ; build front relancé).
2. `node $S/capture.mjs <url> <page> --widths <largeurs de la maquette> --hide "<bandeaux>"`
3. `node $S/check-styles.mjs spec.json <page>` : copier les lignes d'écart dans le fichier de suivi.
4. `node $S/overlay.mjs <maquette>-<l>.png shots/<page>-<l>.png shots/diff-<page>-<l>.png` pour chaque largeur, puis **ouvrir l'image produite et la regarder** :
   - **noir** : identique. **Gris clair le long des textes** : anticrénelage, à ignorer. **Rouge** : écart réel ;
   - toute la zone sous une hauteur y est rouge : un bloc au-dessus a une hauteur fausse. Corriger ce bloc d'abord, puis relancer ;
   - « largeurs différentes » : la capture n'est pas à la largeur de la maquette. Corriger la commande avant d'interpréter quoi que ce soit ;
   - « Zones à examiner » donne les plages en y : comparer ces bandes dans les colonnes maquette et intégré.
5. Chaque écart vu sur l'overlay mais absent de `check-styles` (image, alignement, ordre, élément manquant) : l'ajouter au tableau d'écarts **et** ajouter le contrôle à `spec.json`, pour qu'il ne revienne pas.
6. Corriger de haut en bas, puis recommencer.

Le pourcentage de pixels différents sert de tendance (il doit baisser à chaque tour), pas de critère : un contenu réel différent de la maquette le gonfle sans que ce soit une erreur.

## Règles d'écart

Format, dans le fichier de suivi :
`| Page | Largeur | Élément | Attendu | Mesuré | Capture | Statut |`, avec un statut `ouvert`, `corrigé` ou `accepté : <raison>`.

- Toute sortie de `check-styles` hors tolérance est un écart. Pas de « presque ».
- `accepté` exige une raison vérifiable : contrainte technique du CMS (citer le fichier), contenu réel différent de la maquette, ou accord de l'utilisateur. « Négligeable » n'est pas une raison.
- Différence de contenu (texte réel contre texte de la maquette) : ce n'est pas un écart de style. Utiliser les mêmes données de test que la maquette quand c'est possible, sinon la noter.
- Écart corrigé : le passer à `corrigé` au tour suivant, seulement quand `check-styles` ne le sort plus.
- Après 3 tours sur le même écart : le passer en question à l'utilisateur, avec l'attendu, le mesuré et ce qui a été essayé.

## Vérificateur

Lancé quand l'intégrateur annonce une page à 0 écart ouvert. C'est un agent qui **n'a pas écrit** le code de la page : avec swarmod, un autre `swarmod:lieutenant` ; sinon, un sous-agent neuf. Brief, à compléter :

```
Vérifie la conformité de la page <nom> (<url>) à sa maquette. Tu ne modifies aucun fichier.
Maquettes : <chemins>, largeurs <liste>. Spec : <chemin spec.json>. Scripts : <dossier skill>/scripts.
1. Vide les caches (<commande>), lance capture.mjs, check-styles.mjs spec.json <nom>, overlay.mjs à chaque largeur.
2. Ouvre chaque overlay et compare la maquette à l'intégré, bande par bande de haut en bas.
3. Déroule la checklist de validation (<chemin>/references/verification.md § Checklist).
4. Teste aussi 320 et les largeurs intermédiaires (480, 600, 900, 1024, 1200, 1920) pour débordement et retours à la ligne seulement (pas de comparaison pixel), ainsi que --engine webkit à 375.
5. `check-styles` à 0 écart ne prouve rien sur ce qu'il ne mesure pas : états, modales et tiroirs (ouvrir menu mobile, panier, modale d'ajout), pseudo-éléments, positions et ratios d'images, H1 unique, langue des textes. Cherche-les sur l'overlay et la checklist.
Rapport : STATUS conforme | non conforme, puis le tableau | Page | Largeur | Élément | Attendu | Mesuré | Capture | Statut |
avec chaque écart, y compris ceux vus seulement sur l'image. Aucun avis sans capture à l'appui.
```

L'intégrateur corrige ce que le vérificateur renvoie, puis le vérificateur repasse. La page est « validée » quand son rapport dit `conforme`.

## Checklist de validation d'une page

Chaque point se prouve par une capture ou une sortie de commande :
- [ ] `check-styles.mjs` : 0 écart ouvert à chaque largeur de maquette (nécessaire, pas suffisant : tous les points suivants restent obligatoires)
- [ ] Overlays regardés à chaque largeur : pas de zone rouge non expliquée
- [ ] Entre les breakpoints et aux extrêmes (320, puis 480, 600, 900, 1024, 1200, 1920 px ; sans comparaison pixel) : pas de débordement, pas de retour à la ligne accidentel, pas de scroll horizontal
- [ ] États : hover, focus visible, actif, désactivé, erreur de formulaire, chargement, vide (panier vide, aucun résultat)
- [ ] Contenus extrêmes : titre très long, texte absent, image manquante, 0 et 50 éléments
- [ ] Toutes les données viennent du back-office (aucun texte métier en dur)
- [ ] Console JS sans erreur, aucune notice PHP (mode debug actif)
- [ ] Accessibilité de base : un seul H1, hiérarchie des titres, `alt`, labels des champs, contraste, navigation au clavier
- [ ] Images dimensionnées, compressées, `loading="lazy"` sous la ligne de flottaison ; pas de CSS ou JS mort ajouté
- [ ] Rendu WebKit (Safari) vérifié : `capture.mjs --engine webkit`
- [ ] Langue : aucun texte d'interface resté dans une autre langue
