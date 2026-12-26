---
title: Accordion unfold
question: Où se trouve la suite de cette question ?
tags: clavier, texte
line: La réponse se déplie à sa place
group: morph
rank: 60
width: 400
zoom: 0.86
---
**Quand.** Une liste de questions, des réglages avancés, le détail d'une ligne : du contenu utile à une partie des lecteurs seulement.

**Pas quand.** Tout le monde a besoin du contenu : affichez-le. Une seule rubrique dans la page : un titre et un paragraphe suffisent.

**Le détail qui compte.** La place s'ouvre d'abord, le texte arrive après un cinquième de la durée. Dans l'autre sens, le texte part avant que la place ne se referme, et la fermeture est plus courte. La hauteur n'est jamais mesurée en JavaScript : `grid-template-rows` passe de `0fr` à `1fr`.

**Accessibilité.** Fermé, le panneau est en `visibility: hidden` : ses liens ne reçoivent pas le focus. Le bouton est dans un titre et porte `aria-expanded`. En mouvement réduit, le panneau s'ouvre d'un coup.
