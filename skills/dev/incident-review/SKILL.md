---
name: incident-review
description: Écrit le bilan d'un incident terminé, avec une chronologie sourcée, le temps perdu à chaque phase, plusieurs causes plutôt qu'un coupable, et trois actions au plus qui auraient changé le déroulement. Utiliser après une panne, une perte de données, une erreur coûteuse ou un accident évité de peu, quand on demande un post-mortem ou un retour d'expérience, ou quand la même panne revient. Ne pas utiliser pendant l'incident (voir incident-first-hour), pour une campagne décevante (voir campaign-postmortem), ni pour préparer une sanction.
metadata:
  domain: dev
  version: "1.0"
---

# Le bilan qui change quelque chose

Un bilan ne cherche pas qui a cliqué. Il cherche ce qui rendait l'erreur facile, la panne longue et l'alerte muette. Il se termine par trois actions faites, pas par quinze souhaits.

## Quand l'activer

- « Écris le post-mortem », « il faut un retour d'expérience ».
- Des personnes touchées, des données perdues, une intervention en urgence, une alerte qui n'a pas sonné.
- Rien n'est arrivé, mais il s'en est fallu de peu : c'est le bilan le moins cher.

## Quand ne pas l'activer

- L'incident dure encore : `incident-first-hour`.
- On veut établir une faute : c'est une autre procédure, avec les ressources humaines. Mêler les deux fait taire tout le monde.
- Des ventes ou une campagne sous l'objectif : `campaign-postmortem`.

## Procédure

### 1. Réunir les traces dans les deux jours

Journal, messages, courbes, livraisons, appels. Chaque ligne garde **l'heure et la source**. Les souvenirs se réécrivent vite. Ce que l'on ignore s'écrit « inconnu ».

### 2. Tracer la frise et mesurer les quatre durées

| De | À | Ce que la durée révèle |
|---|---|---|
| Début réel | Quelqu'un le sait | La surveillance |
| Quelqu'un le sait | On comprend assez pour agir | Les outils, la documentation, les accès |
| On agit | Les gens sont soulagés | Les moyens de secours |
| Soulagés | Tout est réparé | La dette laissée derrière |

**La plus longue des quatre désigne où travailler.** Ce n'est souvent pas là où se trouvait l'erreur.

**Quelqu'un ou quelque chose avait-il prévenu ?** Une alarme, un message, une remarque restée sans réponse : couper alors la première durée en deux, *avant le signal* et *après le signal*. La seconde est du temps perdu alors que l'on pouvait déjà savoir. C'est la moins chère à supprimer : à qui le signal arrive-t-il, et qui répond ?

### 3. Dire l'effet

Combien de personnes, combien de temps, quoi de perdu, combien d'argent. Du point de vue de ceux qui l'ont subi.

### 4. Chercher les causes, au pluriel

À chaque moment clé, une question : **« Pourquoi ce geste paraissait-il raisonnable à cet instant ? »** Qu'avait la personne sous les yeux ? Que croyait-elle ?

Classer ce que l'on trouve : ce qui a **déclenché**, ce qui a **laissé passer**, ce qui a **aggravé**, ce qui a **retardé**. S'arrêter à ce que l'on peut changer. « Erreur humaine » est l'endroit où la question commence, jamais une réponse.

On propose d'écarter ou de sanctionner la personne ? **Le déconseiller, clairement et avec la raison** : le même piège attend la suivante, et plus personne ne dira ce qu'il a fait. Seule une faute volontaire se traite, et ailleurs.

### 5. Noter ce qui a marché, et la chance

Ce qui a limité les dégâts est à garder. Et : « Où a-t-on eu de la chance ? » La chance ne sera pas là la prochaine fois.

### 6. Choisir trois actions au plus

Chaque action a un nom, une date, et une preuve qu'elle est faite. **Proposer soi-même un rôle et un jour**, avec « à confirmer » s'il le faut : un champ laissé vide n'engage personne. L'essayer sur la frise : **si elle avait existé, quelle ligne aurait changé ?** Sans réponse, la retirer.

Préférer, dans l'ordre : rendre l'erreur impossible, la rendre visible tout de suite, en réduire l'effet. « Faire plus attention », « rappeler les consignes » et « former l'équipe » ne changent rien seuls.

### 7. Écrire sans nommer

Des rôles : « la personne d'astreinte ». Les actions, elles, ont un responsable. Faire relire par ceux qui y étaient **avant** de diffuser.

### 8. Écrire la version pour les clients

Ce qui est arrivé, ce que cela a changé pour eux, ce qui a été réparé, ce qui sera différent. Une page au plus, sans jargon ni « désagrément ».

### 9. Revenir à trente jours

Les trois actions sont-elles faites ? La preuve ? Une action non faite est une décision de la direction : la lui faire prendre.

## Exemples

### Réussi : l'erreur qui n'était pas humaine

> Une commande de nettoyage part sur la base de production au lieu de la base d'essai.
> « Pourquoi était-ce raisonnable ? » Les deux fenêtres ont la même couleur, le même nom, la même invite. L'accès de production est ouvert en permanence.
> Actions : accès de production sur demande, pour une heure (Lina, 12 mai) ; la commande demande de taper le nom de la base (Hugo, 9 mai).

Personne n'a été « rappelé à la vigilance ». Le geste n'est plus possible.

### Réussi : regarder la durée, pas le défaut

> Début 2 h 10. Un client écrit à 5 h 50. Réparé à 6 h 05.
> **Trois heures quarante pour le savoir, quinze minutes pour réparer.** L'action porte sur l'alerte, pas sur le défaut : essai de commande automatique toutes les cinq minutes, qui réveille l'astreinte.

### Contre-exemple : le bilan de politesse

> « Cause racine : erreur humaine. Actions : rappeler les bonnes pratiques, être plus vigilant, revoir l'architecture, améliorer la communication. »

Une seule cause, qui est une personne. Quatre actions sans nom ni date, dont aucune n'aurait changé la nuit.

## Limites et modes d'échec

- Après coup, tout paraît évident. Écarter les phrases qui commencent par « il aurait suffi de ».
- « Sans coupable » ne veut pas dire « sans responsable » : chaque action a un nom.
- Blessure, litige, donnée personnelle : demander à un juriste ce qui s'écrit et où cela se garde. Voir `data-breach-first-day`.
- Un bilan que personne ne relit à trente jours était une cérémonie.
