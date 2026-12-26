---
title: Digit roll
question: De combien ce nombre a-t-il changé ?
tags: mesure
line: Le nombre roule jusqu'au bon
group: morph
rank: 10
---
**Quand.** Une valeur que l'utilisateur surveille ou vient de modifier : total du panier, crédits restants, tests réussis.

**Pas quand.** Un nombre qui change plusieurs fois par seconde (chronomètre, cours de bourse) : il devient illisible. Un chiffre affiché au chargement : il n'a pas changé, il ne roule pas.

**Le détail qui compte.** Les unités partent d'abord, les rangs suivants avec 35 ms de retard. L'œil comprend l'ampleur du changement avant de lire le résultat. Les chiffres tabulaires évitent que la ligne tremble.

**Accessibilité.** Les colonnes sont masquées aux lecteurs d'écran ; la valeur est annoncée une fois, en clair, dans une zone `aria-live`.
