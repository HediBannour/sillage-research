---
name: process-runbook
description: Transforme un savoir-faire tenu par une personne en procédure qu'une autre exécute sans aide, avec déclencheur, vérifications observables, cas d'arrêt et retour arrière. Fait supprimer les étapes inutiles avant d'écrire. Utiliser quand on demande une procédure, un mode opératoire, un runbook, une passation, ou quand une tâche dépend d'une seule personne. Ne pas utiliser pour une politique interne, une formation de fond, ou un processus à concevoir de zéro.
metadata:
  domain: ops
  version: "1.0"
---

# Écrire une procédure qui s'exécute

Une procédure ne se juge pas à la lecture. Elle est bonne quand une personne qui n'a **jamais** fait la tâche la finit seule, et sait **s'arrêter** quand quelque chose cloche. La plupart décrivent le jour où tout va bien.

## Quand l'activer

- « Il n'y a que Karim qui sait faire la clôture. »
- Absence, départ, astreinte, tâche faite deux fois par an.
- Une procédure existe et personne ne la suit.

## Quand ne pas l'activer

- Règle ou politique (« qui a le droit de… ») : autre document.
- Le processus n'existe pas : le faire trois fois à la main d'abord.
- La tâche est toujours identique et risquée à la main : l'automatiser. La procédure couvre alors la panne du script.

## Procédure

### 1. Observer, ne pas demander

Regarder la personne faire, ou reprendre ses traces (historique, courriels, captures). Ce qu'elle raconte omet ce qui est devenu réflexe. À chaque hésitation : *« Qu'est-ce que vous venez de vérifier ? »* La réponse est l'étape la plus précieuse.

Sans observation, écrire une version **« non essayée »** et le dire en tête.

### 2. Supprimer avant d'écrire

Pour chaque étape : qui utilise son résultat ? Que se passe-t-il si on la saute ? Une étape sans réponse est retirée ou signalée à la personne responsable. Décrire un processus absurde le rend durable.

### 3. Écrire l'en-tête

- **Déclencheur** : l'événement ou la date. « Chaque mois » ne suffit pas : « le 2e jour ouvré, après réception du relevé ».
- **Résultat** : ce qui existe à la fin et qui l'attend.
- **Avant de commencer** : accès, fichiers, durée, moment à éviter.
- **Propriétaire**, date du dernier essai réel.

### 4. Écrire les étapes

Une étape = **un geste, un résultat visible**.

> 4. Ouvrir *Banque › Rapprochement*, choisir le mois précédent.
> **Vous devez voir** : « Écart : 0,00 € ».
> **Sinon** : écart inférieur à 5 € → étape 5. Au-delà → **s'arrêter**, voir « Écart ».

- Verbe à l'infinitif, nom exact du bouton, valeur exacte.
- Aucun « vérifier que tout est correct » : dire *quoi*, *où*, *quelle valeur*.
- Aucun « si nécessaire » : donner la condition.
- Un geste **irréversible** est précédé d'un avertissement et suivi du moyen de revenir, ou de « sans retour ».

### 5. Écrire les pannes connues

Trois à cinq : ce que l'on voit → cause probable → quoi faire → **qui appeler, jusqu'à quelle heure**. Et la règle générale : *en cas de doute, à quelle étape peut-on s'arrêter sans dégât ?*

### 6. Faire exécuter par quelqu'un d'autre

La personne qui sait regarde **et se tait**. Chaque question posée est un trou à combler. Recommencer jusqu'à zéro question. C'est le seul contrôle qui vaille.

### 7. Entretenir

Chaque exécution finit par : date, durée, ce qui ne correspondait pas. Corriger le jour même. Au-delà de six mois sans exécution, faire un essai à blanc.

### 8. Rendre

L'en-tête, les étapes, les pannes, les étapes supprimées avec la raison, **les trous** (ce qu'il faut demander à la personne qui sait), et l'état : essayée par qui, quand, ou non essayée.

## Exemples

### Réussi : l'étape invisible

> Clôture de caisse. Karim disait : « Je lance l'export et j'envoie. » En le regardant : il **trie par montant et regarde les trois premières lignes**. Pourquoi ? « En mars, une ligne à 1 000 000 est passée. »
> Étape 3 : *Trier par montant décroissant. **Vous devez voir** moins de 5 000 € en première ligne. Sinon : s'arrêter, ouvrir le ticket de caisse correspondant.*

Le réflexe devient une étape, avec un seuil et une issue.

### Réussi : la procédure raccourcie

> 14 étapes relevées, 9 gardées. Supprimées : l'impression en double (archive jamais ouverte depuis 2021, confirmé par la comptable) et la recopie dans un tableur que plus personne ne lit.

Une demi-heure rendue chaque semaine, avant même d'écrire.

### Contre-exemple : la procédure du beau temps

> « 1. Se connecter au système. 2. Vérifier les données. 3. Lancer le traitement. 4. S'assurer que tout s'est bien passé. 5. En cas de problème, contacter le support. »

Quel système, quelles données, bien passé comment, quel support ? Le document existe, la dépendance à Karim aussi.

## Limites et modes d'échec

- Une procédure trop détaillée vieillit au premier changement d'écran. Garder le détail pour les gestes risqués.
- Elle ne remplace pas le jugement : dire où il est attendu et qui l'exerce.
- **Jamais de mot de passe ni de clé** dans le document : nommer le coffre et qui y donne accès.
- La personne qui sait peut craindre d'être remplacée. L'associer comme propriétaire, pas comme source à vider.
