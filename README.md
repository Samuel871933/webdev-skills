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

Les scripts de `integration-maquette` demandent Playwright dans le projet : `npm i -D playwright && npx playwright install chromium`.

Sur PrestaShop, le plugin [prestaskill](https://github.com/Samuel871933/Prestaskill) charge ce skill et y ajoute ses conventions.
# dev-claude-skills
