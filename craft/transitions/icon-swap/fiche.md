---
title: Icon swap
question: Mon clic a-t-il été pris en compte ?
tags: attente
line: L'icône change d'avis
group: morph
rank: 80
width: 200
zoom: 1.6
---
**Quand.** Un bouton à icône dont l'état bascule : copier puis copié, lire puis pause, afficher puis masquer.

**Pas quand.** Le bouton porte un texte : changez le texte, avec `label-swap`. L'icône mène ailleurs : elle n'a pas d'état.

**Le détail qui compte.** La sortie est plus courte que l'entrée, et l'arrivante attend le premier tiers. Trois pixels de flou cachent l'instant où deux tracés se superposent ; davantage se verrait.

**Accessibilité.** Une icône ne parle pas : le nom du bouton change avec elle, ou un `role="status"` annonce le résultat. En mouvement réduit, il reste un fondu.
