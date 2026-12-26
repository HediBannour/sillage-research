---
title: Label swap
question: Où en est l'action que je viens de lancer ?
tags: attente, texte
line: Le bouton raconte la suite
group: morph
rank: 120
width: 130
zoom: 2.1
---
**Quand.** Un bouton qui passe par « Enregistrer », « Enregistrement », « Enregistré ». Le même endroit raconte toute l'action.

**Pas quand.** L'action peut échouer avec un message long : l'erreur a besoin de sa propre place, à côté du champ concerné.

**Le détail qui compte.** Les trois libellés sont empilés dans la même case de grille : le bouton prend la largeur du plus long et ne bouge plus. Un libellé passé sort par le haut, un libellé à venir attend en bas.

**Accessibilité.** `visibility: hidden` retire les libellés inactifs de l'arbre d'accessibilité : le bouton n'a jamais qu'un seul nom.
