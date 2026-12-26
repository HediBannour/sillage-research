---
title: Dialog lift
question: Que dois-je décider avant de continuer ?
tags: clavier
line: La question passe devant
group: entree
rank: 70
span: 2
---
**Quand.** Une décision qui bloque la suite : suppression, départ sans enregistrer, conflit de version.

**Pas quand.** Une information sans réponse attendue : un message discret suffit. Un formulaire long : ouvrez une page ou un panneau latéral.

**Le détail qui compte.** Le dialogue monte de 16 px à l'arrivée et ne redescend que de 6 px au départ. La sortie prend les deux tiers du temps de l'entrée : la décision est prise, rien ne doit retenir.

**Accessibilité.** `showModal()` retient le focus, gère Échap et rend la page inerte. Le focus arrive sur le choix sans conséquence. En mouvement réduit, il reste un fondu.
