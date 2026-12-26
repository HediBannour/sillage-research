---
title: Sheet recede
question: Ai-je quitté la page, ou suis-je toujours dessus ?
tags: navigation, clavier
line: La page cède le passage
group: sortie
rank: 40
span: 2
---
**Quand.** Un détail ou des réglages qu'on consulte sans perdre sa place dans une liste.

**Pas quand.** Le contenu mérite une adresse partageable : c'est une page. Une simple confirmation : un petit dialogue centré suffit.

**Le détail qui compte.** La page recule de 1,8 %. En dessous de 1 %, on ne perçoit rien ; au-delà de 3 %, le texte paraît flou et l'effet se remarque plus que le panneau.

**Accessibilité.** `dialog.showModal()` piège le focus, gère Échap et rend la page inerte. En mouvement réduit, le panneau apparaît en fondu à sa place et la page ne bouge pas. Le sens s'inverse seul en écriture de droite à gauche.
