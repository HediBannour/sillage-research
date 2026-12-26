---
name: motion-audit
description: Audite et corrige les animations d'une interface web, à partir du code puis du navigateur. Donne à chaque mouvement un rôle, une durée et une courbe, ou le supprime. Utiliser quand une interface paraît lente, gadget ou saccadée, avant une mise en ligne, ou quand on demande de revoir transitions, micro-interactions, prefers-reduced-motion. Ne pas utiliser pour créer une animation de marque, une vidéo ou un shader.
metadata:
  domain: design
  version: "1.0"
---

# Audit de mouvement

Un mouvement est justifié s'il répond à une question que l'utilisateur se pose. Ton travail consiste à trouver cette question pour chacun, ou à retirer le mouvement. Un audit réussi supprime plus qu'il n'ajoute.

## Quand l'activer

- « L'interface fait cheap », « c'est lent », « ça saute », « trop d'animations ».
- Relecture d'une branche qui ajoute des transitions, avant fusion.
- Mise en conformité avec la préférence de mouvement réduit.

## Quand ne pas l'activer

- L'application est lente à répondre : mesurer le réseau et le rendu d'abord. Raccourcir une animation ne rattrape pas une requête de deux secondes.
- Film, générique, animation de logo : autre métier, autres critères.
- Il n'existe encore aucune interface : commencer par une grammaire de mouvement, pas par un audit.

## Procédure

### 1. Relever

Lancer `scripts/audit-motion.mjs` sur le dossier source :

```bash
node scripts/audit-motion.mjs src/
```

Il liste ce qui se voit dans le code : `transition: all`, propriétés qui déclenchent une mise en page, durées hors bornes, boucles sans condition, absence de réponse au mouvement réduit. Il ne voit ni la pertinence ni les animations pilotées par une bibliothèque JavaScript : compléter par une recherche de `animate(`, `motion.`, `gsap`, `requestAnimationFrame`.

### 2. Classer chaque mouvement par rôle

| Rôle | Question de l'utilisateur | Durée de départ |
|---|---|---|
| Réponse | Mon geste est-il reçu ? | 80 à 150 ms |
| Entrée | D'où ça vient ? | 180 à 280 ms |
| Sortie | Où est-ce parti ? | 65 % de l'entrée |
| Déplacement | Est-ce le même objet ? | 200 à 350 ms |
| Scène | Qu'est-ce qui vient de changer d'état ? | 500 à 900 ms, une par écran |

**Aucun rôle ne convient : supprimer.** C'est le cas de presque toutes les apparitions au défilement et des cartes qui se soulèvent au survol sans être cliquables.

### 3. Vérifier les cinq fautes qui se voient le plus

1. **Origine fausse.** Un menu qui grandit depuis son centre alors que son bouton est en haut à gauche. Corriger `transform-origin`.
2. **Sortie aussi longue que l'entrée.** L'utilisateur a déjà décidé de partir.
3. **Images clés sur un état réversible.** Un clic rapide fait sauter l'élément à sa position de départ. Remplacer par une transition, qui repart de la position courante.
4. **Propriété de mise en page animée** (`height`, `top`, `margin`). Passer à `transform` ou `clip-path`. Un bloc qui s'ouvre en poussant la suite n'a pas d'équivalent : `grid-template-rows` de `0fr` à `1fr` évite de mesurer la hauteur, **pas** de recalculer la page à chaque image. L'accepter pour un bloc court, jamais sous une longue liste.
5. **Cascade sur du contenu à lire.** Une liste de vingt lignes qui arrive une par une retarde la lecture d'une seconde.

### 4. Traiter le mouvement réduit

Réduire n'est pas supprimer. Garder les fondus courts (80 à 120 ms) qui signalent un changement, annuler les distances, les échelles et les boucles. Une boucle d'activité doit laisser une image fixe qui dit encore « en cours ».

Critère de décision : *sans mouvement, l'utilisateur sait-il encore ce qui s'est passé ?* Si non, ajouter un texte ou une marque, pas une animation.

### 5. Vérifier dans le navigateur

- Ralentir à 10 % dans le panneau Animations : origine, chevauchement, fin.
- Cliquer dix fois en deux secondes : rien ne saute, rien ne reste coincé.
- Refaire l'action au clavier.
- Activer le mouvement réduit dans les outils de rendu.

### 6. Rendre

Un tableau : fichier et ligne, rôle, verdict (`garder`, `corriger`, `supprimer`), valeur actuelle, valeur proposée. Puis le correctif. Terminer par le bilan : combien de mouvements avant, combien après.

## Exemples

### Réussi : menu contextuel

> `menu.css:14` — entrée. `transition: all 400ms ease`, échelle depuis 0,5, origine au centre.
> **Corriger :** `opacity` et `scale` seulement, 220 ms, départ à 0,95, `transform-origin: top left` ; sortie en 140 ms.
> Raison : à 0,5 le menu traverse l'écran avant d'être lisible ; `all` animait aussi l'ombre et la bordure.

Chaque valeur change pour une raison nommée, et l'origine est prise sur le bouton réel.

### Réussi : page marketing

> 23 apparitions au défilement, même fondu montant de 600 ms. **Supprimer les 23.** Le contenu est là quand on arrive.
> Garder une scène : la démonstration du produit, qui se joue quand l'utilisateur appuie dessus.
> Bilan : 31 mouvements avant, 6 après.

L'audit assume une suppression massive au lieu de proposer 23 courbes plus douces.

### Contre-exemple : l'audit qui ajoute

> « Pour rendre l'expérience plus fluide et engageante, je propose d'ajouter un effet de rebond aux boutons, une cascade de 100 ms sur les cartes et un parallaxe sur l'en-tête. »

Aucun mouvement existant n'est cité, aucun ne reçoit de rôle, et la réponse à « trop d'animations » est d'en mettre davantage. « Fluide » et « engageant » ne sont pas des constats.

## Limites et modes d'échec

- Le script lit le texte du code, pas le rendu. Une classe utilitaire générée ou un style calculé lui échappent : le passage au navigateur reste obligatoire.
- Les durées du tableau valent pour un écran d'ordinateur et de téléphone. Sur une grande surface murale ou un téléviseur, les allonger de 30 à 50 %.
- Risque d'excès : tout supprimer. Un changement d'état brutal est aussi un défaut. Si l'utilisateur ne peut pas dire ce qui a changé, il manque un mouvement.
- Une charte de marque peut imposer une signature animée. La signaler comme contrainte, ne pas la « corriger ».
