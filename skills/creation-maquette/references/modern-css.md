# CSS moderne pour les maquettes

Les règles qui comptent pour un design system et des maquettes HTML, résumées. Le détail et les exemples sont dans [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance) (Apache-2.0). Si la CLI est disponible, `npx modern-web-guidance@latest search <sujet>` puis `retrieve <id>` donne le guide à jour.

Base des liens : `https://github.com/GoogleChrome/modern-web-guidance/blob/main/skills/modern-web-guidance/guides/`

| Sujet | Règles | Guide |
|---|---|---|
| Tokens | Custom properties sur `:root`, en niveaux (primitive → sémantique → composant). Aucune valeur inline dans les composants. | `css/css.md` |
| Couleur | Contraste 4.5:1 (texte), 3:1 (grand texte, interface). Les variantes (survol, fond léger) se dérivent avec `color-mix(in oklab, …)` dans `tokens.css`, pas à la main. | `visual-design/color.md` |
| Mode sombre | `color-scheme: light dark` sur `:root`, `light-dark()` sur les tokens sémantiques uniquement. | `visual-design/dark-mode.md` |
| Typographie | Tailles fluides avec `clamp()`, le max ne dépasse pas 2,5 fois le min (le zoom à 200 % doit rester utile). `line-height` sans unité. `text-wrap: balance` sur les titres, `pretty` sur les paragraphes. | `visual-design/typography.md` |
| Polices | Polices de secours ajustées (`size-adjust`, `ascent-override`) pour éviter le saut au chargement. 2 familles au maximum. | `visual-design/visually-stable-font-fallbacks.md` |
| Layout | Grid et flex avec `gap`, `subgrid` pour aligner les cartes, propriétés logiques (`margin-inline`, `padding-block`). | `css/css-layout.md` |
| Responsive | `@container` pour les composants, media queries pour le gabarit, `dvh` plutôt que `vh`, `aspect-ratio` sur les médias. | `css/responsive-design.md` |
| Sélecteurs | `:has()` pour styler un parent selon son contenu (carte sans image, champ en erreur). | `css/style-parent-with-has.md` |
| Modale | `<dialog>` + `showModal()`, focus géré nativement. | `ui-components/dialog.md` |
| Popover, menus | Attribut `popover`, ouverture déclarative avec `commandfor` / `command`. | `ui-behaviors/declarative-dialog-popover-control.md` |
| Transitions | View transitions pour les changements d'état, désactivées sous `prefers-reduced-motion`. | `ui-behaviors/same-document-transitions.md` |
| Accessibilité | HTML natif avant ARIA, un seul `<h1>`, jamais de `tabindex` positif, focus toujours visible. | `accessibility/accessibility.md` |

Une maquette sert de référence pour l'intégration : une technique que le site cible ne supportera pas (navigateurs imposés par le client, thème CMS ancien) est notée dans `DESIGN.md` § Décisions, avec sa solution de repli.
