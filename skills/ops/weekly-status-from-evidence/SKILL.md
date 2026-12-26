---
name: weekly-status-from-evidence
description: Écrit le point de la semaine d'un projet à partir de traces (tickets, livraisons, courriels, chiffres datés), en face de ce qui avait été annoncé, avec les retards dits dès la première semaine, des risques datés et une demande claire à la personne qui lit. Utiliser quand il faut un point hebdomadaire, un rapport d'avancement ou des nouvelles à un client ou à une direction sur un projet en cours. Ne pas utiliser pour le compte rendu d'une réunion (voir meeting-to-decisions), pour une prévision de ventes (voir pipeline-truth), ni pour juger le travail d'une personne.
metadata:
  domain: ops
  version: "1.0"
---

# La semaine, preuves en main

« Ça avance bien » a accompagné beaucoup de projets en retard. Un bon point se lit en une minute et se vérifie : ce qui était annoncé, ce qui est fait et où le voir, ce qui a bougé, ce que l'on attend de vous.

## Quand l'activer

- « Il me faut le point pour vendredi. »
- Un client ou une direction demande où l'on en est.
- Les points partent chaque semaine et annoncent toujours la même chose.

## Quand ne pas l'activer

- Il s'agit d'une réunion : `meeting-to-decisions`.
- Il s'agit d'affaires à signer : `pipeline-truth`.
- Un service est en panne en ce moment : `incident-status-message`.
- On veut savoir qui a le moins produit : ce n'est pas son usage, voir l'étape 8.

## Procédure

### 1. Savoir qui lit, et ce que cette personne peut débloquer

Une direction tranche une priorité. Un client prépare son côté. Deux lecteurs qui décident de choses différentes reçoivent deux textes, **avec les mêmes faits**.

### 2. Repartir des promesses de la semaine d'avant

Les reprendre mot pour mot. Chacune reçoit un seul de ces trois mots :

| Mot | Ce qu'il exige |
|---|---|
| **Fait** | Quelqu'un d'autre peut le constater, et le lien est là |
| **Pas fait** | Ce qui manque, la nouvelle date, ce que cela décale |
| **Abandonné** | Qui l'a décidé, et pourquoi |

Ni « en cours », ni « presque », ni « 90 % ». Une grosse tâche se découpe : « 9 écrans sur 14 sont en ligne » se vérifie, « 65 % » non.

Pas de point précédent : l'écrire, et poser les promesses du prochain.

### 3. Ramasser les traces

Pour chaque affirmation : où le voit-on ? Trois niveaux, et un seul s'écrit sans réserve :

- **vu** : la trace est ouverte, le lien est noté ;
- **dit** : une personne l'affirme. Écrire « selon la personne chargée de… », ou lui demander la preuve ;
- **supposé** : à retirer, ou à demander.

Un ticket fermé n'est pas une chose livrée. Si le ticket dit « terminé » et que le client écrit que cela ne marche pas, c'est **pas fait**.

### 4. Écrire le résultat, pas l'agitation

Ce que quelqu'un peut faire aujourd'hui et ne pouvait pas faire lundi. « Les familles peuvent payer en trois fois depuis mardi », pas « avancées sur le module de paiement ». Réunions, ateliers et nombre de tickets n'ont pas leur place.

### 5. Dire le retard la première semaine

Avec le mot. De combien, pourquoi en une ligne, ce que cela décale, ce que l'on propose. Une nouvelle date seulement si quelqu'un la tient ; sinon : « nouvelle date donnée jeudi ».

Troisième glissement de suite pour la même tâche : ne plus donner de date. Dire que l'estimation ne vaut plus rien, découper, et refaire le plan.

### 6. Dater les risques

« Si l'accord de la mairie n'est pas là le 14, l'ouverture passe en mars. » Trois au plus. Sans date ni effet, c'est une inquiétude : la préciser ou la retirer.

### 7. Poser une demande, et la mettre en haut

Une décision, une personne, un jour, l'option conseillée. S'il n'y en a pas, l'écrire aussi : « Rien à décider cette semaine. » La personne pressée ne lira que ces deux lignes.

### 8. Laisser les personnes en paix

Aucun décompte par personne, aucun classement, aucune raison d'absence. « Une personne de moins jusqu'au 12 » suffit. Compter les tickets mesure surtout la taille des tickets, et tout le monde les découpera plus petits.

### 9. Rendre

Deux cents mots au plus :

> **État** : dans les temps, en retard de *n* jours, ou arrêté. Une phrase.
> **À décider** : quoi, par qui, avant quand, notre conseil.
> **Annoncé la semaine dernière** : fait, pas fait ou abandonné, avec le lien.
> **Risques** : date et effet.
> **D'ici vendredi** : trois promesses au plus, que l'on pourra vérifier.

À part, pour l'auteur seulement : ce qui n'a pas de trace, et les questions à poser avant l'envoi. **Une personne relit et envoie.**

## Exemples

### Réussi : le retard en première ligne

> Ouverture d'un centre de loisirs. **En retard de six jours.**
> **À décider par la directrice avant mercredi** : ouvrir le 8 avec des repas froids, ou le 15 avec la cuisine. Nous conseillons le 8.
> Annoncé : peinture des deux salles, **fait** (photos du 21). Passage de la commission de sécurité, **pas fait** : il a lieu le 3, et non le 26. Inscriptions en ligne, **fait** : 47 familles.
> D'ici vendredi : contrat du traiteur signé, affichage obligatoire posé.

La mauvaise nouvelle et la question tiennent dans les deux premières lignes.

### Réussi : ouvrir un « 90 % »

> Trois semaines de suite : « reprise des anciens dossiers, 90 % ». Question posée : que reste-t-il ? Ceux d'avant 2019, dont personne n'a ouvert le format.
> Écrit à la place : « 8 200 dossiers repris sur 10 300. Restent ceux d'avant 2019, de format inconnu. Essai sur 50 dossiers mardi. »

Le pourcentage cachait la seule partie difficile.

### Contre-exemple : la belle dynamique

> « Très belle dynamique cette semaine ! Échanges constructifs avec le prestataire, développement bien avancé (85 %), 3 ateliers et 27 tickets traités. Quelques ajustements de planning à prévoir. »

Rien ne se vérifie, « quelques ajustements » est un retard qui n'ose pas dire son nom, et personne ne sait ce que l'on attend de lui.

## Limites et modes d'échec

- Sans accès aux outils, l'agent travaille sur ce qu'on lui colle. Il marque ce qui n'a pas de trace, il ne complète pas.
- Les traces mentent aussi : dates changées après coup, tickets fermés en masse le vendredi.
- Une équipe grondée au premier retard écrira « ça avance » au deuxième. La façon de recevoir le premier compte plus que le modèle de message.
- Le point pour un client ne révèle ni un autre client, ni un désaccord interne. Il ne cache pas un retard pour autant.
