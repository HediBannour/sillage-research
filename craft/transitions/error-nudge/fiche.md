---
title: Error nudge
question: Pourquoi mon envoi n'est-il pas passé ?
tags: formulaire
line: Un refus qui se sent
group: geste
rank: 110
span: 2
width: 384
zoom: 1.3
---
**Quand.** Refus après validation explicite : touche Entrée, bouton, sortie du champ.

**Pas quand.** Pendant la frappe : on ne reproche pas à quelqu'un de ne pas avoir fini. Plusieurs champs en erreur : seul le premier bouge, et il reçoit le focus.

**Le détail qui compte.** L'amplitude est de 4 px et s'amortit. Le message s'ouvre après le premier aller-retour : un signal, puis l'explication. Il dit quoi corriger (« il manque 2 chiffres »), pas seulement que c'est faux.

**Accessibilité.** `role="alert"` annonce le message, `aria-describedby` le relie au champ. En mouvement réduit, la couleur et le texte suffisent.
