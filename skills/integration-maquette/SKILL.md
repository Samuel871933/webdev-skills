---
name: integration-maquette
description: Méthode d'intégration de maquettes en 4 phases (données et configuration, composants communs, CSS commun, pages une par une) fidèle au pixel, avec boucle de vérification outillée (captures, styles calculés comparés à la maquette, diff visuel) et validation bloquante page par page. Utilise-la dès qu'il faut intégrer, reprendre ou vérifier des maquettes (Figma, XD, PNG, PDF, maquettes HTML Claude Design) sur n'importe quel site : sur mesure, statique, framework front, PrestaShop, WordPress ou autre CMS, quand l'utilisateur dit « intégrer la maquette », « coller à la maquette », « pixel perfect », « comparer avec la maquette », « la page ne ressemble pas à la maquette », ou quand prestaskill le demande. Sur PrestaShop, s'utilise avec le skill prestaskill s'il est installé.
---

# Intégration de maquettes

Le but est une intégration conforme à la maquette du premier coup, et non une page « jolie » qu'il faut faire reprendre plusieurs fois. Ce que l'agent ne mesure pas, il le rate. Ce skill impose donc de **mesurer** (scripts), de **prouver** (captures et tableau d'écarts) et de **faire vérifier par un autre agent** que celui qui a intégré.

Ce skill donne la méthode. Les spécificités du CMS viennent d'ailleurs :

| Projet | Conventions qui priment sur ce skill |
|---|---|
| PrestaShop | Skill `prestaskill` : `references/integration.md` (étape 0 environnement, inventaire des pages, états dynamiques, traductions), suivi dans `PRESTASHOP.md` § Intégration, scripts de config selon `references/module-config.md` |
| WordPress | [references/wordpress.md](references/wordpress.md) |
| Sur mesure / autre CMS | Ce skill seul ; suivi dans `INTEGRATION.md` ([references/tracking.md](references/tracking.md)) |

Dans la suite, « fichier de suivi » désigne `PRESTASHOP.md` § Intégration sur PrestaShop, `INTEGRATION.md` ailleurs.

## Règles qui ne se négocient pas

1. **Mesurer avant d'écrire le CSS.** Les valeurs de la maquette (tailles, graisses, interlignages, couleurs, espacements, largeurs) sont relevées dans `spec.json` *avant* la première ligne de CSS. Sans relevé, l'agent recopie à l'œil et se trompe de 2 à 8 px partout.
2. **Une page n'est validée que sur preuve** : `check-styles.mjs` sort 0 écart (ou chaque écart restant est justifié dans le fichier de suivi), l'overlay de chaque largeur a été regardé **et** la checklist de [references/verification.md](references/verification.md) est déroulée. **0 écart est nécessaire, jamais suffisant** : `check-styles` ne voit que les propriétés listées dans `spec.json`. Il ne voit pas les états (modales, tiroirs, menus mobiles), les pseudo-éléments non déclarés, les positions et ratios d'image, les retours à la ligne aux largeurs intermédiaires, la sémantique (nombre de H1, `alt`) ni la langue des textes. Dans un test réel, 0 écart des deux côtés cachait 9 écarts réels. « Ça a l'air bon » n'est pas une preuve.
3. **L'intégrateur ne valide pas sa propre page.** Un vérificateur qui n'a pas écrit le code relance les scripts et lit les captures (§ Vérificateur). Celui qui a écrit le CSS voit ce qu'il croit avoir fait.
4. **Une page à la fois**, jusqu'à la validation, avant la suivante. Exception : les pages qui partagent les mêmes partials avancent ensemble.
5. **Rien de métier en dur** : tout texte, image, lien ou réglage que le client modifiera plus tard vient de sa source de données (back-office du CMS : module, option, champ, bloc ; sans CMS : fichier de données, base, API), injecté par script si besoin ([references/setup-scripts.md](references/setup-scripts.md)).
6. **Ne pas inventer** : une intention de maquette ambiguë, un état non maquetté ou une valeur illisible sont notés dans le fichier de suivi (§ Questions) et demandés. On ne tranche pas seul.

## Démarche : 4 phases, dans cet ordre

```
0. Cadrage et inventaire
1. Données et configuration     ← avant toute ligne de front
2. Composants communs           ← structure et templates
3. CSS commun                   ← tokens, base, styles des composants
4. Pages une par une            ← boucle de comparaison jusqu'à 0 écart
5. Back-office et recette
```

**On ne passe jamais à la phase suivante sans avoir validé la précédente** (porte de sortie en fin de chaque phase). Le statut de chaque phase est tenu dans le fichier de suivi.

### 0. Cadrage et inventaire
- Stack : CMS et version exacte, thème parent, build (Sass, Vite…). Sur PrestaShop, prestaskill le fait (scan, `PRESTASHOP.md`).
- Maquettes : toutes les pages, tous les breakpoints, états (hover, focus, erreur, vide). **Noter la largeur de référence de chaque maquette** : les captures se font à ces largeurs exactes.
- Local ou préprod uniquement. Sauvegarde de la base avant tout script.
- Outillage, une seule fois par projet : `npm i -D playwright && npx playwright install chromium webkit`. Les scripts sont dans `<dossier de ce skill>/scripts/` et se lancent **depuis la racine du projet**.
- Parcourir **toutes** les maquettes et remplir le fichier de suivi (créé s'il manque) avec trois inventaires :
  - **Données** : chaque élément de contenu ou de réglage (textes, images, menus, liens, blocs, coordonnées, réseaux sociaux…), sa source (avec un CMS : réglage natif, module ou plugin, page ou bloc de contenu, champ, traduction ; sans CMS : fichier de données, base, API) et qui le modifiera.
  - **Composants communs** : bouton, champ, carte produit ou article, header, footer, menu, fil d'Ariane, pagination, modale… avec le fichier prévu, les pages qui l'utilisent et la donnée qui l'alimente.
  - **Pages** : la liste, dans l'ordre d'intégration de la phase 4.

Porte : inventaires validés par l'utilisateur.

### 1. Données et configuration
Développer et configurer **tout ce qui alimente le front avant de l'intégrer**, avec des données de test réalistes (textes longs, images aux bons ratios) :
- **Avec un CMS** (PrestaShop, WordPress…) : modules ou plugins à installer, configurer ou créer, champs et types de contenu, menus, blocs, pages de contenu, réglages, traductions. Tout passe par des scripts idempotents ([references/setup-scripts.md](references/setup-scripts.md)), jamais de saisie manuelle non rejouable.
- **Sans CMS** (site sur mesure, statique, framework front) : la source de chaque donnée (fichiers de données JSON ou Markdown, base, API, fichiers de traduction), leur modèle, et le code qui les charge. Aucun texte ni lien répété en dur dans les templates.

Porte : chaque donnée de l'inventaire existe à sa source et s'y modifie (en BO avec un CMS) ; les scripts de setup tournent deux fois sans erreur ni doublon.

### 2. Composants communs
Mettre en place la structure de chaque composant de l'inventaire : template ou partial, branché sur sa donnée réelle (phase 1), réutilisé partout où il apparaît. Aucun texte, lien ou image en dur. Thème enfant ou surcharges seulement : jamais de modification du cœur ni du thème parent.

Porte : chaque composant s'affiche avec ses vraies données, sur au moins une page, sans erreur (logs du CMS et console du navigateur propres).

### 3. CSS commun
1. **Relevé de la maquette → `spec.json`** ([references/verification.md](references/verification.md) § Relevé) : les design tokens (couleurs, familles, tailles, graisses, interlignages, espacements, rayons, ombres, breakpoints), puis les points de contrôle de chaque composant et de chaque page (sélecteur et propriétés attendues, à chaque largeur). Maquette **HTML** : ne rien recopier, déclarer `"mockup"` et la liste des propriétés.
2. **Tokens** dans les variables du thème. Aucune valeur magique dans les composants.
3. **Base** : polices, typographie (h1 à h6, paragraphes, liens, listes), couleurs, conteneur et grille, formulaires.
4. **Styles des composants** de la phase 2, mobile d'abord.

Porte : la boucle de la phase 4 (capture, `check-styles`, overlay) passée sur les composants, à toutes les largeurs, avec 0 écart ouvert. Une erreur sur un composant se répète sur toutes les pages : on la corrige ici, une fois.

### 4. Pages une par une : la boucle
Ordre : gabarit global → listings → fiche → contenus → panier et tunnel → compte → erreurs. Une page ne commence qu'une fois la précédente validée (les pages qui partagent les mêmes partials avancent ensemble). Le CSS propre à une page ne s'écrit qu'ici : ce qui est commun a été fait en phase 3.

```
intégrer → capture.mjs → check-styles.mjs → overlay.mjs (regarder l'image) → écarts dans le suivi → corriger
   ↑___________________________________________________________________________________________|
   sortie : 0 écart ouvert à toutes les largeurs + overlays regardés + checklist → vérificateur → page « validée »
```

```bash
S=<dossier de ce skill>/scripts
node $S/capture.mjs  http://localhost/ accueil --widths 375,768,1440    # shots/accueil-<largeur>.png
node $S/check-styles.mjs spec.json accueil                             # tableau d'écarts, code de sortie 1 si écart
node $S/overlay.mjs maquettes/accueil-1440.png shots/accueil-1440.png                    # → shots/diff-accueil-1440.png ; --band 400-1200 pour recadrer
```

Nommage commun aux trois scripts : capture `<nom>-<largeur>[-<moteur>].png` (`accueil-375.png`, `accueil-375-webkit.png`), overlay `diff-<même nom>.png`, colonne Capture du tableau d'écarts idem (`--engine webkit` partout où on l'utilise).

**Largeurs.** Les largeurs de référence, avec comparaison pixel, sont celles de la maquette : par défaut **375, 768, 1440**. Pour une maquette fluide, balayer en plus 320 et des largeurs intermédiaires (ex. 480, 600, 900, 1024, 1200, 1920) **sans comparaison pixel** : seulement débordement, scroll horizontal et retours à la ligne accidentels.

- Vider les caches du CMS avant chaque capture. Sinon on mesure l'ancien CSS.
- Corriger **de haut en bas** : un bloc trop haut décale tout ce qui suit, et l'overlay montre alors de faux écarts en dessous.
- Un écart qui vient d'un composant commun se corrige dans le composant (phase 3), puis on relance `check-styles.mjs` sur les pages déjà validées.
- Après **3 tours** sans résorber le même écart, arrêter et le poser en question à l'utilisateur (valeur de maquette incohérente, contrainte du CMS…). Ne pas boucler indéfiniment.
- Lecture de l'overlay et règles d'écart : [references/verification.md](references/verification.md) § Boucle.

**Vérificateur.** Quand l'intégrateur annonce 0 écart, un vérificateur indépendant reprend la page (brief type dans [references/verification.md](references/verification.md) § Vérificateur). Il relance les trois scripts, regarde chaque overlay zone par zone, déroule la checklist de validation et renvoie les écarts trouvés. La page passe à « validée » seulement sur son rapport sans écart ouvert.

Avec swarmod : l'intégrateur est un `swarmod:lieutenant` et le vérificateur un **autre** `swarmod:lieutenant` (il faut lancer des commandes, ce qu'un soldier ne peut pas). Deux pages qui ne partagent aucun fichier peuvent avancer en parallèle. Les partials communs restent à un seul agent. Un écart récurrent devient une note `NOTE <zone>: … — proof: <chemin>`. Sans swarmod : un sous-agent neuf, qui ne reçoit que l'URL, `spec.json`, les maquettes et la checklist.

### 5. Back-office (ou sources de données) et recette
- Chaque zone éditable est modifiable à sa source (en BO avec un CMS), avec des libellés clairs et les tailles d'images indiquées.
- **Test de robustesse** : à la source des données, mettre un titre deux fois plus long, changer une image, supprimer un élément, puis relancer la boucle. Le front ne doit pas casser.
- Les scripts de setup sont **conservés** : idempotents et rejouables. Un second `--apply` doit afficher « rien à changer » ; sinon le script est à corriger. Ne pas les rejouer sur une base vierge en recette, seulement vérifier cette idempotence sur la base courante.
- Recette finale : relancer `check-styles.mjs spec.json` sur **toutes** les pages (une retouche de composant casse souvent une autre page), rejouer les scripts de setup, remettre les réglages de production.

## Intégration longue : plusieurs contextes

Ne pas tout mener dans un seul contexte. Un brief d'intégrateur **par phase ou par page** (URL, maquettes et largeurs, `spec.json`, page à traiter, règles de ce skill), et le fichier de suivi (`PRESTASHOP.md`, `INTEGRATION.md`) comme mémoire partagée : inventaires, statuts, écarts, questions et notes y sont écrits au fil de l'eau, le contexte suivant repart de là.

## Rendre la main

La réponse finale contient, page par page :
- le statut ;
- le tableau d'écarts restants, avec leur justification ;
- les chemins des captures et des overlays ;
- la sortie de `check-styles.mjs` (nombre de propriétés vérifiées, nombre d'écarts) ;
- les questions ouvertes.

Rien d'autre ne permet à l'utilisateur de savoir que c'est conforme sans tout revérifier lui-même.

## Références

| Fichier | À lire quand |
|---|---|
| [references/verification.md](references/verification.md) | Avant la phase 3 : relevé, `spec.json`, boucle, règles d'écart, brief du vérificateur, checklist de validation |
| [references/setup-scripts.md](references/setup-scripts.md) | Phase 1, hors PrestaShop : scripts d'injection idempotents |
| [references/wordpress.md](references/wordpress.md) | Projet WordPress |
| [references/tracking.md](references/tracking.md) | Projet hors PrestaShop : modèle `INTEGRATION.md` |
| `scripts/capture.mjs` | Captures pleine page aux largeurs voulues (`--engine webkit` pour Safari, `--hide` pour les bandeaux) |
| `scripts/check-styles.mjs` | Styles calculés comparés à `spec.json` ou à la maquette HTML (`--self-test` pour vérifier le script) |
| `scripts/overlay.mjs` | Image maquette \| intégré \| différence, % de pixels et zones d'écart |
