# Modèle `INTEGRATION.md` (hors PrestaShop)

Sur PrestaShop, le suivi va dans `PRESTASHOP.md` § Intégration (format : `prestaskill` `references/project-file.md`).

Créé en phase 0 et mis à jour **à chaque phase terminée**, pas seulement à la fin : une session peut être coupée à tout moment, et la suivante repart de ce fichier.

```markdown
# Suivi d'intégration — <projet>

## Stack
CMS / version, thème (parent / enfant), PHP, build, URL locale, réglages modifiés pour le dev (à remettre à la livraison)

## Phases
| Phase | Statut (à faire / en cours / validée) | Porte de sortie vérifiée le |
| 0. Cadrage et inventaire | | |
| 1. Données et configuration | | |
| 2. Composants communs | | |
| 3. CSS commun | | |
| 4. Pages | | |
| 5. BO et recette | | |

## Maquettes
| Page | Fichier(s) | Largeurs de référence | Spec (`spec.json` : nom de page) |

## Sources de données
| Donnée | Source | Script | Statut |

## Éléments configurables
| Élément | Mécanisme (option / module / champ / bloc) | Script | Vérifié en BO |

## Tokens
| Token | Valeur maquette | Variable |

## Composants
| Composant | Fichier | Pages | Statut |

## Pages
| Page | Statut (à faire / en cours / à vérifier / validée) | Largeurs validées | Dernier passage du vérificateur |

## Écarts
| Page | Largeur | Élément | Attendu | Mesuré | Capture | Statut |

## Questions
- [page] question précise + options possibles
```

Une page passe à « validée » uniquement sur le rapport `conforme` du vérificateur.
