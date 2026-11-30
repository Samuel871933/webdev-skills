# Briefs des rôles

À compléter et donner tels quels. Le sous-agent ne lit **que** ce qui est listé : pas le SKILL.md entier.

## Intégrateur (une page, ou les composants en phase 3)

```
Intègre la page <nom> (<url>). Maquettes : <chemins>, largeurs <liste>. Spec : <spec.json>. Scripts : <S>.
Lis : SKILL.md § Règles et § 4 ; verification.md § Boucle, § Règles d'écart, § Checklist (ce dernier DÈS LE DÉBUT : elle guide l'intégration, elle n'est pas qu'un contrôle final). Rien d'autre.
1. Entrée de la page dans spec.json (url, shots, contrôles) AVANT le CSS.
2. Intègre en traitant d'emblée états (menu mobile/tiroir, modales dont ajout au panier, hover/focus), H1 unique, alt, langue de tous les libellés (aria compris), retours à la ligne à 320 et aux largeurs intermédiaires, ratios d'images.
3. Boucle : vider les caches, `node $S/verify.mjs spec.json <nom>`, ne regarder que les bandes qu'il liste, corriger de haut en bas.
Rends : fichiers changés, sortie finale de verify.mjs, écarts restants justifiés, questions. Tu ne te déclares pas « validé ».
```

## Vérificateur (autre agent que l'intégrateur ; il ne modifie aucun fichier)

```
Vérifie la page <nom> (<url>) face à ses maquettes <chemins>. Spec : <spec.json>. Scripts : <S>.
Lis : verification.md § Checklist et § Règles d'écart. Rien d'autre.
1. Vide les caches, lance `node $S/verify.mjs spec.json <nom>` (+ `--engine webkit --widths 375`), regarde les seules bandes listées.
2. Déroule la checklist, y compris ce que verify ne voit pas : états (ouvrir menu mobile, panier, modale d'ajout), pseudo-éléments, positions et ratios d'images, H1, alt, langue.
3. 320 et largeurs intermédiaires : débordement et retours à la ligne seulement.
Rends : STATUS conforme | non conforme, puis le tableau | Page | Largeur | Élément | Attendu | Mesuré | Capture | Statut | avec chaque écart, y compris ceux vus seulement sur l'image. Aucun avis sans capture.
```
