---
name: token-rescue
description: Remet de l'ordre dans des couleurs, tailles et espacements éparpillés, en mesurant l'usage réel, en fusionnant ce que l'œil ne distingue pas et en migrant par petits lots vérifiés à l'image. Utiliser quand un projet compte des dizaines de gris, avant un thème sombre, ou quand chaque écran a ses propres valeurs. Ne pas utiliser pour choisir une palette de départ, ni pour changer l'identité de la marque.
metadata:
  domain: design
  version: "1.0"
---

# Sauver des variables de style

Un projet de trois ans contient souvent quarante gris. Personne ne les a décidés. Les renommer ne sert à rien ; il faut en **retirer**, sans que l'écran change de façon visible.

## Quand l'activer

- « On veut un thème sombre » alors que les couleurs sont écrites en dur.
- Deux boutons identiques n'ont pas la même hauteur.

## Quand ne pas l'activer

- Le projet n'a pas encore de palette : `constrained-palette`.
- La marque change : c'est une refonte, pas un sauvetage.

## Procédure

### 1. Mesurer avant de juger

```bash
# Valeurs écrites en dur
grep -rhoiE '#[0-9a-f]{3,8}\b|(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\([^)]+\)' src | tr 'A-Z' 'a-z' | sort | uniq -c | sort -rn
# Classes Tailwind qui portent une couleur
grep -rhoE '\b(bg|text|border|ring|outline|fill|stroke|divide|shadow|from|via|to|accent|caret|decoration|placeholder)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3}(/[0-9]+)?' src | sort | uniq -c | sort -rn
```

Écarter à la main les ancres (`#face`) et les numéros de ticket. Même relevé pour les tailles de texte, rayons, ombres et espacements. Garder le **compte** : une couleur employée 412 fois et une employée une fois ne se traitent pas de la même façon.

### 2. Regrouper par rôle, pas par teinte

Demander à chaque valeur : texte, texte second, fond, surface, bordure, action, état ? Une même teinte peut avoir deux rôles ; elle aura deux noms.

### 3. Fusionner ce que l'œil ne voit pas

Deux couleurs du même rôle à moins de 2 unités de distance (OKLab × 100) n'en font qu'une : garder la plus employée. Entre 2 et 5 : regarder côte à côte. Au-delà : une intention à retrouver, ou une erreur à montrer.

**Contrôler le contraste** après fusion : 4,5 pour 1 pour un texte, 3 pour 1 pour un contour utile.

### 4. Nommer pour décider

`--ink-2`, `--surface`, `--rule` disent quand employer la valeur. `--gray-450` dit seulement à quoi elle ressemble, et devient faux en thème sombre. Deux étages suffisent : les valeurs, puis les rôles.

### 5. Migrer par lots vérifiables

1. Ajouter les variables sans rien brancher.
2. Remplacer **un rôle** partout. Un rôle par demande de fusion.
3. Comparer des captures avant et après, sur cinq écrans représentatifs.
4. Passer au rôle suivant.

L'automatisation remplace les valeurs exactes ; les cas ambigus se lisent un par un.

### 6. Fermer la porte

Une règle de lint refuse toute couleur en dur hors du fichier des variables. Sans elle, les quarante gris reviennent en six mois. Les exceptions restantes sont listées avec leur raison.

### 7. Rendre

Le relevé avant et après, le tableau ancien vers nouveau, les captures comparées, la règle, les exceptions.

## Exemples

### Réussi : 43 gris, 6 rôles

> 43 gris, dont 31 employés moins de cinq fois. Il en reste neuf : six rôles et les trois teintes d'un graphique. 29 fusions sous le seuil de 2, cinq décidées côte à côte. Quatre lots, aucun écart visible sur cinq écrans, une règle de lint.

Le nombre d'usages a dit par où commencer.

### Réussi : une fusion refusée

> `#767676` et `#7c7c7c` sont proches, mais le second tombe à 4,2 pour 1 sur blanc. On garde le premier et on note que douze textes étaient sous le seuil.

Le sauvetage corrige un défaut d'accessibilité au passage, en le disant.

### Contre-exemple : tout renommer

> `#888` devient `--color-gray-1`, `#898989` devient `--color-gray-2`, et ainsi de suite jusqu'à 43.

Le désordre est intact ; il a maintenant des noms.

## Limites et modes d'échec

- Les images, courriels et graphiques échappent souvent au relevé. Les chercher à part.
- Une couleur composée avec une transparence dépend du fond : comparer le résultat, pas la valeur.
- Si deux équipes livrent en même temps, geler les styles pendant un lot, ou accepter des conflits.
