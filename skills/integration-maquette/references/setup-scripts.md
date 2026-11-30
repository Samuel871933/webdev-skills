# Scripts d'injection (données et configuration)

**PrestaShop : ne pas suivre ce fichier.** Suivre `prestaskill` `references/module-config.md` (simulation par défaut, `--apply`, sauvegarde des anciennes valeurs) et, pour les pages CMS et les données de test, `references/integration.md` § 1b et § 1d.

## Règles

- Dossier `scripts/setup/`, fichiers numérotés dans l'ordre d'exécution : `01_options.php`, `02_pages.php`, `03_menus.php`, `04_blocs.php`…
- **Idempotents** : chercher l'élément par une clé stable (slug, identifiant technique, référence) puis le mettre à jour, ou le créer s'il n'existe pas. Relancer le script ne crée jamais de doublon.
- **Simulation par défaut** : sans `--apply`, le script affiche ce qu'il ferait (`créer`, `mettre à jour`, `inchangé`) sans rien écrire.
- **API du CMS uniquement**, pas de SQL brut : les hooks, les caches et le multilingue sont respectés.
- Multilingue et multisite traités explicitement, ou refusés avec un message s'ils ne sont pas prévus.
- Sauvegarde de la base avant le premier `--apply`.
- Aucun secret dans les scripts (clés d'API, mots de passe) : ils se saisissent en BO.
- Versionnés, lancés en CLI. En recette, les rejouer sur une base vierge pour prouver qu'ils sont reproductibles.

## WordPress (WP-CLI)

`wp eval-file scripts/setup/02_pages.php` (simulation), puis `wp eval-file scripts/setup/02_pages.php apply` (argument positionnel : WP-CLI refuserait `--apply`).

```php
<?php
$apply = in_array('apply', $args ?? [], true);

$pages = [
    ['slug' => 'a-propos', 'title' => 'À propos', 'template' => 'templates/page-about.php'],
    ['slug' => 'contact',  'title' => 'Contact',  'template' => ''],
];

foreach ($pages as $p) {
    $existing = get_page_by_path($p['slug']);
    $data = ['post_title' => $p['title'], 'post_name' => $p['slug'], 'post_status' => 'publish', 'post_type' => 'page'];
    $action = $existing ? 'mettre à jour' : 'créer';
    WP_CLI::log("$action page {$p['slug']}");
    if (!$apply) { continue; }
    $id = $existing ? wp_update_post(['ID' => $existing->ID] + $data, true) : wp_insert_post($data, true);
    if (is_wp_error($id)) { WP_CLI::error($id->get_error_message()); }
    update_post_meta($id, '_wp_page_template', $p['template'] ?: 'default');
}
WP_CLI::success($apply ? 'Appliqué.' : 'Simulation : relancer avec apply.');
```

Options et réglages : `update_option()`. Thème : `set_theme_mod()`. Champs ACF : `update_field('cle_du_champ', $valeur, $id)`, en utilisant la **clé** du champ (`field_…`) quand la valeur n'existe pas encore. Menus : `wp_get_nav_menu_object()`, puis `wp_create_nav_menu()`, `wp_update_nav_menu_item()` et `set_theme_mod('nav_menu_locations', …)`.

## Sur mesure

Même logique dans le langage du projet : commande CLI (Symfony Command, Laravel Artisan…) ou fixtures idempotentes, passant par les repositories et services de l'application, jamais par du SQL direct sur des tables gérées par un ORM.
