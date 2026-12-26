---
title: Popover origin
question: D'où vient ce menu ?
tags: navigation, clavier
line: Le menu naît de son bouton
group: entree
rank: 20
---
**Quand.** Menu, sélecteur de date, aide contextuelle : tout ce qui s'ouvre à côté d'un déclencheur et se referme au clic extérieur.

**Pas quand.** Le contenu exige une décision avant de continuer : c'est un dialogue. Une info-bulle : elle apparaît sans échelle, sur un simple fondu.

**Le détail qui compte.** La sortie est plus courte que l'entrée, sans script : la transition déclarée sur l'état fermé sert à fermer, celle de `:popover-open` sert à ouvrir. L'échelle part de 0,95 ; plus bas, le menu semble jeté au visage.

**Accessibilité.** L'API `popover` fournit la touche Échap, le retour du focus et le clic extérieur. `display` et `overlay` sont transitionnés, donc la sortie reste visible.
