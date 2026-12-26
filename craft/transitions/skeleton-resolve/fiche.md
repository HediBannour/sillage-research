---
title: Skeleton resolve
question: Est-ce que ça charge, ou est-ce vide ?
tags: attente
line: L'attente devient le contenu
group: sortie
rank: 30
width: 372
zoom: 0.92
---
**Quand.** Le contenu a une forme prévisible et met plus de 200 ms à venir.

**Pas quand.** La forme est inconnue (réponse libre d'un agent) : préférer un libellé d'activité. Un rechargement : garder l'ancien contenu, légèrement atténué.

**Le détail qui compte.** Un délai de grâce de 180 ms : si la réponse est rapide, le squelette n'apparaît jamais et l'écran ne clignote pas. L'attente et le contenu partagent la même case de grille, rien ne se décale à l'arrivée.

**Accessibilité.** `aria-busy` annonce l'attente, le squelette est masqué. La pulsation porte sur l'opacité seule et s'arrête en mouvement réduit.
