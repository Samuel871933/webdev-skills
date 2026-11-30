# Design system : tokens, page, composants, suivi

## Sommaire
- Organisation des fichiers
- Tokens
- Structure de la page design-system.html (moodboard, checklist waouh)
- Composants et états
- Suivi : DESIGN.md
- Checklist d'une maquette

## Organisation des fichiers

```
maquettes/
  tokens.css            ← seule source des valeurs
  components.css        ← styles des composants, en tokens sémantiques uniquement
  design-system.html    ← la page de DA, tirée des deux fichiers ci-dessus
  accueil.html          ← une maquette par template
  fiche-produit.html
  img/                  ← images réelles ou placeholders aux bons ratios
DESIGN.md               ← suivi, parti pris, décisions, questions
```

Les maquettes sont du HTML/CSS plat : aucun framework, aucun build, elles s'ouvrent en double-cliquant. Un peu de JS natif est permis pour les états (menu, onglets, modale), mais on préfère les éléments natifs (`<dialog>`, `popover`, `<details>`).

## Tokens

Trois niveaux. Une maquette n'utilise **que** le niveau 2 (et le 3 dans `components.css`).

| Niveau | Exemples | Qui l'utilise |
|---|---|---|
| 1. Primitives | `--blue-600: #1d4ed8;` `--size-5: 1.25rem;` `--space-4: 1rem;` | Seulement `tokens.css`, pour définir le niveau 2 |
| 2. Sémantiques | `--color-bg`, `--color-text`, `--color-text-muted`, `--color-accent`, `--color-border`, `--color-danger`, `--font-body`, `--text-h1`, `--space-section`, `--radius-m`, `--shadow-card` | Maquettes et `components.css` |
| 3. Composant | `--button-bg: var(--color-accent);` `--card-padding: var(--space-5);` | `components.css` seulement |

Contenu minimal de `tokens.css` :
- **Couleurs** : fond, surface, texte, texte secondaire, bordure, accent (et son texte), état (succès, alerte, erreur, info). Mode sombre optionnel : avec `light-dark()` sur les tokens sémantiques, jamais dans les maquettes.
- **Typographie** : 2 familles au maximum (titres et texte), une échelle de 6 à 8 tailles fluides avec `clamp()`, les graisses utilisées, les interlignages (sans unité), l'espacement des lettres des capitales.
- **Espacements** : une échelle (4, 8, 12, 16, 24, 32, 48, 64, 96 px en rem) puis les sémantiques (`--space-stack`, `--space-section`, `--gutter`).
- **Formes** : rayons (2 ou 3), bordures, ombres (2 ou 3), largeur max du conteneur.
- **Mouvement** : durées et easings, neutralisés sous `prefers-reduced-motion`.
- **Breakpoints** : notés en commentaire (une media query ne lit pas une variable). On préfère `@container` pour les composants.

Nommage : par rôle, pas par apparence. `--color-accent` survit à un changement de marque, `--color-blue` non.

## Structure de la page design-system.html : un moodboard

La page est une **planche de tendance** : elle doit impressionner un client en réunion, se comprendre sans lire, et rester un vrai design system (tokens nommés, valeurs visibles, contrastes calculés, états des composants). Gabarit : `assets/design-system.html`. Chaque section est une **bande pleine largeur sur un aplat différent** de la palette. Dans cet ordre :

1. **Parti pris** : héros en aplat ou dégradé de marque, **spécimen typographique énorme** (une ou deux lettres ou le nom, à la taille `--size-display`), la phrase de DA, le logo.
2. **Mots-clés d'ambiance** : 5 à 8 mots (énergie, chaleur, précision…), chacun sur une surface de la palette.
3. **Collage d'images réelles de la marque** : grille éditoriale asymétrique (formats et tailles mêlés, un grand bloc dominant), avec en intercalaire une citation, un mot, un motif. Les images sont les vraies images de la marque (site existant, brief, banque d'images). Un emplacement dégradé « IMAGE À REMPLACER » est toléré en brouillon, jamais à la validation.
4. **Couleurs en proportions 60/30/10** : trois grands aplats à leur proportion d'usage (dominante, secondaire, accent), puis les tokens : nom, valeur, contraste calculé contre le fond et contre le texte posé dessus. Un contraste qui ne passe pas est affiché en rouge et se corrige avant validation.
5. **Typographie** : le spécimen géant, les deux familles, puis chaque niveau (H1 à H6, chapô, texte, petit texte, libellé, prix) avec un vrai texte, le token et la taille aux largeurs minimale et maximale.
6. **Motifs et textures** : motifs de marque, dégradés, grain, formes, définis en tokens (`--pattern-*`, `--gradient-*`) et réutilisés comme fonds ; puis espacements, rayons, ombres.
7. **Composants en contexte** : les mêmes composants sur au moins trois fonds (clair, couleur de marque, sombre), avec tous leurs états (voir ci-dessous). Un composant montré seul sur fond blanc ne prouve pas qu'il tient sur la marque.

La page se lit aux trois largeurs. C'est aussi elle qui sert de référence au vérificateur.

### Checklist « effet waouh »

À passer sur les captures avant de demander la validation :

- [ ] Est-ce coloré ? Les couleurs de marque occupent de grandes surfaces (au moins la moitié de la hauteur de la page), pas seulement des boutons.
- [ ] Voit-on la marque sans lire un mot (couleurs, images, forme, ton) ?
- [ ] Les vraies images de la marque sont-elles là, en collage asymétrique ?
- [ ] Les proportions 60/30/10 sont-elles visibles d'un coup d'œil ?
- [ ] Le spécimen typographique est-il énorme ?
- [ ] Y a-t-il des mots-clés d'ambiance et au moins un motif ou une texture de marque ?
- [ ] Les composants sont-ils montrés sur plusieurs fonds ?
- [ ] Le DS reste-t-il complet : tokens nommés, valeurs, contrastes calculés, états ?

### Anti-modèle : la page de doc plate

Fond blanc, titres de section sobres, pastilles de couleur alignées en rangée, liste de tailles de texte, boutons sur blanc. C'est un inventaire, pas une direction artistique : le client ne voit pas la marque et ne peut pas la valider. Si la page ressemble à une doc technique, elle est à refaire.

## Composants et états

Liste de base, à compléter ou réduire selon l'inventaire de la phase 0 :

| Composant | États à montrer |
|---|---|
| Bouton (primaire, secondaire, lien, icône) | défaut, survol, focus, actif, désactivé, chargement |
| Champ (texte, zone de texte, select, case, radio, interrupteur) | vide, rempli, focus, erreur avec message, désactivé, aide |
| Formulaire | complet, avec erreurs, envoyé |
| Carte (produit, article, service) | défaut, survol, titre long sur 3 lignes, sans image, badge |
| Header et navigation | desktop, mobile fermé, mobile ouvert, sous-menu, page active |
| Footer | complet |
| Fil d'Ariane, pagination, onglets | court, long, élément actif |
| Alerte, toast | succès, info, avertissement, erreur |
| Modale (`<dialog>`) | ouverte, avec formulaire |
| Badge, tag, prix | normal, promo, rupture |
| Tableau (back-office) | rempli, vide, tri, ligne sélectionnée |
| États de page | liste vide, chargement (skeleton), 404 |

## Suivi : DESIGN.md

```markdown
# Design — <projet>

## Statut
| Phase | Statut | Date |
|---|---|---|
| 0. Cadrage | validé / en cours | |
| 1. Design system | | |
| 2. Maquettes | 3/8 validées | |

## Parti pris
<3 à 5 lignes : ton, références, ce qu'on évite>

## Templates
| Template | Fichier | Largeurs | Statut |
|---|---|---|---|

## Composants
| Composant | Templates qui l'utilisent | Statut |
|---|---|---|

## Décisions
- <date> — <décision et pourquoi> (ex. ajout de --color-surface-2 pour les cartes sur fond gris)

## Questions
- [ ] <question ouverte, à qui>
```

## Checklist d'une maquette

Pour le vérificateur, qui n'a pas écrit la maquette :

- [ ] `node <skill>/scripts/check-tokens.mjs maquettes/<template>.html` sort 0 écart.
- [ ] La maquette charge `tokens.css` et `components.css` ; aucun composant n'est restylé localement.
- [ ] Captures à 375, 768 et 1440 regardées : rien ne déborde, pas de scroll horizontal, la hiérarchie se lit.
- [ ] Chaque composant est celui de `design-system.html`, au même rendu.
- [ ] Les états dynamiques du template sont montrés (menu ouvert, erreur, vide).
- [ ] Contenus réalistes : titres longs, vraies longueurs de texte, images aux bons ratios.
- [ ] Un seul `<h1>`, titres dans l'ordre, `alt` sur les images, focus visible au clavier, libellés sur les champs.
- [ ] Tout ce qui est nouveau a été ajouté au design system d'abord (règle 3) et noté dans `DESIGN.md` § Décisions.
