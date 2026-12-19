# webdev-skills

Skills de développement web pour Claude Code.

## Installation

```
/plugin marketplace add Samuel871933/dev-claude-skills
/plugin install webdev-skills@webdev-skills
```

## Skills

| Skill | Rôle |
|---|---|
| `integration-maquette` | Intégration de maquettes (Figma, XD, PNG, PDF, HTML) sur tout site : sur mesure, statique, framework front, PrestaShop, WordPress. Quatre phases dans l'ordre : données et configuration, composants communs, CSS commun, pages une par une. Chaque page est validée par une boucle mesurée (captures Playwright, styles calculés comparés à la maquette, image de différence) puis par un vérificateur indépendant. |
| `creation-maquette` | Méthode de création de maquettes « design system d'abord » : cadrage, puis une page de design system validée (tokens de couleurs, typographie, espacements, composants et leurs états, contrastes calculés), puis une maquette HTML/CSS par template construite uniquement à partir des tokens (`check-tokens.mjs` refuse les valeurs en dur). Les maquettes servent ensuite de référence directe à `integration-maquette`. |
| `threejs-craft` | Scènes et jeux three.js beaux et rapides : direction artistique déclarée, références réelles, un système à la fois, liste anti-« slop », budgets de perf. `scripts/shots.mjs` capture des caméras fixes avant/après avec chiffres (luminance, contraste, saturation, écrêtage, fps, draw calls) et une planche contact. Section pour diriger Codex par `legion run`. Inspiré de [world-taste](https://github.com/StarKnightt/world-taste) (MIT). |

Les scripts de `integration-maquette` demandent Playwright dans le projet : `npm i -D playwright && npx playwright install chromium`.

Sur PrestaShop, le plugin [prestaskill](https://github.com/Samuel871933/Prestaskill) charge ce skill et y ajoute ses conventions.
# dev-claude-skills
