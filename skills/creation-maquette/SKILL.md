---
name: creation-maquette
description: Méthode de création de maquettes « design system d'abord » — on établit la direction artistique dans une page de design system (tokens de couleurs, typographie, espacements, composants communs et leurs états), on la fait valider, puis toutes les maquettes et prototypes HTML/CSS sont construits uniquement à partir de ce design system, sans aucune valeur en dur. Utilise-la dès qu'il faut créer, refondre ou prototyper des maquettes ou un site (« crée les maquettes », « fais un prototype HTML », « pose la DA », « design system », « charte graphique », « refonte graphique », « maquette la page X »), y compris après site-redesign-analyzer ou avec Claude Design. Se combine avec frontend-design (choix esthétiques) et passe la main à integration-maquette pour l'intégration.
---

# Création de maquettes : design system d'abord

Une maquette dessinée page par page dérive : trois gris presque identiques, quatre tailles de H2, un bouton différent par page. L'intégration hérite ensuite de cette dérive, puis le client aussi. Cette méthode l'empêche par construction : **on décide une fois, dans le design system, et les maquettes ne font qu'assembler.**

Le design system n'est pas une étape de plus. C'est le livrable qui rend toutes les maquettes cohérentes, rapides à produire et faciles à intégrer.

## Règles qui ne se négocient pas

1. **Pas de maquette avant un design system validé.** La page `design-system.html` est montrée et validée par l'utilisateur avant la première maquette.
2. **Une seule source de vérité : `tokens.css`.** Une maquette n'a aucune couleur, taille, espacement, rayon ou ombre en dur. Tout passe par `var(--…)`. `scripts/check-tokens.mjs` le prouve (code de sortie 0).
3. **Un besoin nouveau remonte au design system.** Il manque une couleur, une taille ou un composant ? On l'ajoute d'abord à `tokens.css` et à la page du design system, puis on l'utilise. Jamais de variante locale « juste pour cette page ».
4. **Chaque composant est montré avec tous ses états** : défaut, survol, focus, actif, désactivé, erreur, vide, contenu long. Un état absent du design system sera inventé plus tard à l'intégration.
5. **Accessibilité dès le design system** : contrastes calculés et affichés (4.5:1 pour le texte, 3:1 pour les grands textes et les éléments d'interface), focus visible, cibles de 44 px minimum. On ne corrige pas ça en recette.
6. **Ne pas inventer le contenu ni l'identité.** Un logo, une couleur de marque ou un texte manquant va dans les questions (§ Questions de `DESIGN.md`) et on le demande. On utilise des contenus réalistes (longueurs réelles, vraies photos ou des placeholders aux bons ratios), jamais du lorem ipsum de trois mots.

## Démarche : 4 phases, dans cet ordre

```
0. Cadrage            ← sources, inventaire des templates et des composants
1. Design system      ← tokens.css + design-system.html   → VALIDATION
2. Maquettes          ← une par template, assemblées depuis le DS → VALIDATION page par page
3. Passage de relais  ← vers integration-maquette, Claude Design ou le client
```

**On ne passe jamais à la phase suivante sans avoir validé la précédente.** Le statut de chaque phase est tenu dans `DESIGN.md` (modèle dans [references/design-system.md](references/design-system.md) § Suivi).

### 0. Cadrage
- **Sources** : brief, charte du client, logo, site existant. Si un site existe, lancer `site-redesign-analyzer` d'abord : il fournit la palette, les polices, les variables CSS et la liste des templates.
- **Inventaire des templates** : une maquette par **template**, pas par page (`fiche-produit.html` sert pour tous les produits). Noter les largeurs de référence (par défaut 375, 768 et 1440).
- **Inventaire des composants** : en parcourant les templates, lister chaque élément répété (header, footer, bouton, champ, carte, fil d'Ariane, pagination, modale, alerte…) et les templates qui l'utilisent. La liste de base est dans [references/design-system.md](references/design-system.md) § Composants.
- **Direction artistique** : avec le skill `frontend-design` s'il est installé. On en tire un parti pris écrit en 3 à 5 lignes (ton, références, ce qu'on évite) dans `DESIGN.md`.

Porte : inventaires et parti pris validés par l'utilisateur.

### 1. Design system
Partir des fichiers de départ du skill, copiés dans `maquettes/` : `assets/tokens.css`, `assets/components.css` et `assets/design-system.html`. Leurs valeurs sont des exemples, à remplacer par la DA du projet.

1. **Tokens** dans `maquettes/tokens.css`, en trois niveaux ([references/design-system.md](references/design-system.md) § Tokens) :
   - les primitives (la palette brute, l'échelle typographique, l'échelle d'espacements) ;
   - les tokens sémantiques (`--color-text`, `--color-accent`, `--space-section`…), les seuls que les maquettes utilisent ;
   - les tokens de composant si besoin (`--button-radius`).
2. **Page `design-system.html`** : un **moodboard** (aplats pleine largeur, collage d'images réelles, spécimen typo énorme, mots-clés, motifs, composants sur plusieurs fonds), format et checklist « effet waouh » dans [references/design-system.md](references/design-system.md) § Structure. Les couleurs de marque sont assumées en surfaces, pas cantonnées aux boutons. Elle montre tout, tiré de `tokens.css` : la palette et ses contrastes, l'échelle typographique avec un vrai texte, les espacements, les rayons et les ombres, puis chaque composant avec tous ses états, aux trois largeurs.
3. **CSS des composants** dans `maquettes/components.css`, écrit uniquement avec les tokens sémantiques. C'est ce fichier que les maquettes réutiliseront.
4. Vérifier : `node <skill>/scripts/check-tokens.mjs maquettes/` → 0 écart. Faire des captures avec le script d'integration-maquette s'il est installé (`capture.mjs file://…/design-system.html ds --widths 375,768,1440`) et les **regarder**.

Règles CSS modernes à appliquer (tokens, couleur, typo fluide, mode sombre, layout, composants natifs) : [references/modern-css.md](references/modern-css.md).

Porte : l'utilisateur a validé `design-system.html` ; `check-tokens` sort 0 ; tous les contrastes affichés passent.

### 2. Maquettes, une par template
Chaque maquette `maquettes/<template>.html` charge `tokens.css` et `components.css`. Son `<style>` local ne contient que la **mise en page** propre au template (grille, ordre des blocs), elle aussi avec les tokens.

- Ordre : gabarit global (header et footer) → accueil → listings → fiche → contenus → formulaires (contact, panier, compte) → erreurs.
- Mobile d'abord, puis vérifier aux trois largeurs.
- Pour chaque maquette : `check-tokens.mjs` → 0 écart, captures aux trois largeurs regardées, états dynamiques montrés (menu ouvert, liste vide, erreur de formulaire).
- Un template d'une interface d'administration (back-office) suit la même règle, avec ses composants (tableau, formulaire CRUD, filtres) ajoutés au design system.

**Vérificateur.** Comme pour l'intégration, l'auteur ne valide pas sa propre maquette. Un autre agent (sous-agent neuf, ou `legion run` sur un autre bras) reçoit seulement les chemins des fichiers et la checklist de [references/design-system.md](references/design-system.md) § Checklist d'une maquette. Il relance `check-tokens`, regarde les captures et liste les écarts. La maquette passe à « validée » sur son rapport.

Avec plusieurs agents : deux templates qui ne partagent aucun fichier peuvent avancer en parallèle. `tokens.css` et `components.css` restent à un seul agent, puisque toute modification y remonte (règle 3).

Porte : chaque maquette est validée par l'utilisateur.

### 3. Passage de relais
- **Vers l'intégration** : les maquettes HTML sont la référence directe d'`integration-maquette`. Dans son `spec.json`, on déclare `"mockup": "<template>.html"`, et `check-styles.mjs` lit les valeurs dans la maquette : aucun relevé à la main. `tokens.css` devient les variables du thème (sur PrestaShop, la table de correspondance de prestaskill).
- **Vers Claude Design ou le client** : `design-system.html` plus les maquettes, et `DESIGN.md` avec le parti pris, les décisions et les questions ouvertes.

## Rendre la main

La réponse finale contient :
- le statut de chaque phase et de chaque maquette ;
- la sortie de `check-tokens.mjs` (fichiers scannés, nombre d'écarts) ;
- les chemins de `design-system.html`, des maquettes et des captures ;
- les tokens ajoutés en cours de route (règle 3) ;
- les questions ouvertes.

## Références

| Fichier | À lire quand |
|---|---|
| [references/design-system.md](references/design-system.md) | Phases 0 et 1 : niveaux de tokens, structure de la page DS, liste des composants et états, modèle `DESIGN.md`, checklist d'une maquette |
| [references/modern-css.md](references/modern-css.md) | Avant d'écrire du CSS : règles modernes résumées, avec liens vers les guides GoogleChrome/modern-web-guidance |
| `assets/tokens.css` | Départ de `tokens.css` (à adapter, jamais utilisé tel quel) |
| `assets/components.css` | Départ des composants communs, écrits en tokens |
| `assets/design-system.html` | Départ de la page du design system (contrastes calculés en direct) |
| `scripts/check-tokens.mjs` | Valeurs en dur dans les maquettes (`--self-test` pour vérifier le script) |
