---
title: Indicator stretch
question: Est-ce la même sélection qui s'est déplacée ?
tags: navigation, clavier
line: Le repère suit le choix
group: morph
rank: 90
width: 340
---
**Quand.** Contrôle segmenté, onglets, filtre exclusif : une seule sélection parmi des options visibles côte à côte.

**Pas quand.** Sélection multiple, ou options sur plusieurs lignes : l'indicateur traverserait des éléments sans rapport.

**Le détail qui compte.** Les deux bords n'ont pas la même durée : l'indicateur s'étire vers la cible puis se rassemble. Le texte sélectionné est une copie découpée par `clip-path`, il change de couleur au passage du bord et non d'un bloc.

**Accessibilité.** La copie est masquée aux lecteurs d'écran ; les vrais boutons portent `aria-checked`. Sans `@property`, l'indicateur se place sans transition.
