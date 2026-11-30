# WordPress

## Cadrage
- Relever : version de WP, thème actif et parent (`wp theme list`), plugins (`wp plugin list --status=active`), builder éventuel (Gutenberg, Elementor, ACF Blocks…), version de PHP.
- Mode debug pendant l'intégration (`WP_DEBUG`, `WP_DEBUG_LOG`, `SCRIPT_DEBUG` dans `wp-config.php` local ; ne pas versionner ce fichier). Désactiver les plugins de cache et de minification, et noter leur état d'origine pour la livraison.

## Thème
- **Thème enfant** obligatoire si le parent vient d'un tiers : `style.css` (en-tête `Template: <parent>`) et `functions.php`, avec les styles mis en file par `wp_enqueue_style` et la dépendance au parent. Ne jamais modifier le parent.
- Thème sur mesure : arborescence standard (`templates/`, `parts/`, `template-parts/`, `inc/`). Un composant = un `get_template_part('template-parts/<composant>', null, $args)`.
- Thème bloc (FSE) : les design tokens vont dans `theme.json` (`settings.color.palette`, `typography.fontSizes`, `spacing.spacingSizes`, `layout.contentSize`) et pas dans le CSS. Les composants deviennent des block patterns ou des blocs.
- Polices locales (`woff2`), déclarées dans `theme.json` (`fontFace`) ou en `@font-face`, avec `font-display: swap`. Pas de Google Fonts chargées depuis leur CDN si le RGPD l'interdit au client.

## Ce qui est configurable : quel mécanisme
| Élément | Mécanisme |
|---|---|
| Logo, identité, couleurs modifiables | Customizer (`add_theme_support('custom-logo')`, `set_theme_mod`) ou styles globaux (FSE) |
| Menus | Emplacements `register_nav_menus` + menus natifs |
| Blocs de contenu de page (hero, arguments, FAQ) | Blocs Gutenberg / patterns, ou champs ACF (groupes par modèle de page) |
| Contenus répétés (équipe, références, témoignages) | Type de contenu personnalisé (`register_post_type`) + champs |
| Footer, colonnes | Zones de widgets ou template part `footer` |
| Textes d'interface du thème | `__()` / `esc_html_e()` avec le text domain du thème, fichiers `.po`/`.mo` |
| Boutique | WooCommerce : surcharges dans `<thème>/woocommerce/` (copier uniquement le template modifié, garder son en-tête `@version`) |

## Sécurité et propreté dans les templates
- Échappement à la sortie : `esc_html`, `esc_attr`, `esc_url`, `wp_kses_post` pour le contenu riche.
- Images : `wp_get_attachment_image()` (srcset et lazy automatiques) et des tailles déclarées avec `add_image_size` aux dimensions de la maquette.
- Aucun CSS en ligne ni de valeur magique : variables CSS issues des tokens.

## Caches à vider avant chaque capture
`wp cache flush`, `wp transient delete --all`, plugin de cache (purge), rebuild des assets (`npm run build`). Pour WooCommerce : régénérer les tables de lookup si des produits de test ont été créés.

## Pages à ne pas oublier
404, résultats de recherche (avec et sans résultat), archive et article de blog, pages légales, formulaire de contact (envoyé, erreur), et pour WooCommerce : boutique, catégorie, fiche, panier (vide et plein), commande, confirmation, mon compte, emails transactionnels.
