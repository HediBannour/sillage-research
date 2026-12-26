---
name: usability-test-script
description: Prépare et mène un test d'utilisation avec cinq personnes, à partir de tâches écrites sans vendre la mèche, d'une observation notée par faits et d'un tri par gravité, pour décider quoi corriger cette semaine. Utiliser quand un écran ou un prototype est prêt et que l'on hésite, avant une livraison, ou quand des gens abandonnent sans dire pourquoi. Ne pas utiliser pour savoir si le besoin existe, ni pour comparer deux versions en chiffres.
metadata:
  domain: produit
  version: "1.0"
---

# Regarder cinq personnes essayer

Demander « c'est clair ? » donne toujours oui. Donner une tâche et se taire donne la vérité, souvent en trois minutes.

## Quand l'activer

- Un prototype cliquable ou un écran livré, un abandon inexpliqué.

## Quand ne pas l'activer

- Savoir si quelqu'un en veut : `switch-interview`.
- Choisir entre deux versions en production avec beaucoup de trafic : `experiment-readout`.

## Procédure

### 1. Écrire la question

« Une gérante arrive-t-elle à inviter une vendeuse sans aide ? » Une à trois questions. Ce sont elles qui choisissent les tâches.

### 2. Recruter cinq personnes qui font déjà ce métier

Pas des collègues, pas des amis. Cinq suffisent pour trouver l'essentiel d'un parcours ; elles ne permettent **aucun pourcentage**. Deux publics très différents : cinq de chaque. Prévoir un dédommagement et l'accord pour enregistrer.

### 3. Écrire les tâches

Une situation et un but, sans les mots de l'écran.

| À éviter | À écrire |
|---|---|
| « Cliquez sur Inviter un membre » | « Samira commence lundi. Faites en sorte qu'elle voie le planning. » |
| « Trouvez-vous le bouton facilement ? » | Rien. On regarde. |

Trois à cinq tâches, la plus importante en deuxième. Écrire d'avance ce qui compte comme réussi.

### 4. Ouvrir la séance

« Nous testons l'écran, pas vous. Dites à voix haute ce que vous cherchez. Je répondrai peut-être par une question. » Commencer par une question facile sur leur travail.

### 5. Se taire

Compter jusqu'à dix avant de parler. Si la personne demande « c'est là ? », répondre « Que feriez-vous si je n'étais pas là ? ». Aider seulement si la suite est bloquée, et **noter la tâche comme échouée**.

### 6. Noter des faits

« Cherche 40 s dans Réglages, dit *membre, c'est pour les clients ?* » et non « n'a pas compris ». Mot exact, endroit, durée, réussite seule, avec aide ou non.

### 7. Trier le jour même

| Gravité | Critère |
|---|---|
| 1. Bloque | Une tâche importante échoue |
| 2. Freine | Réussie avec un détour ou une erreur rattrapée |
| 3. Agace | Remarquée, sans effet |

Corriger les 1, même vues une seule fois si la cause est évidente. Pour les 2, en choisir deux ou trois. Garder les 3 en note.

### 8. Rendre

Le script, puis le tableau : tâche, réussites sur cinq, faits, gravité, correction proposée. Retester la correction avec deux ou trois personnes nouvelles.

## Exemples

### Réussi : un mot en trop

> Tâche : faire voir le planning à Samira. Quatre sur cinq cherchent « Équipe », l'écran dit « Membres », mot qu'ils réservent aux abonnés. Un échec, trois détours. Correction : un mot. Nouveau test avec trois personnes : trois réussites.

### Réussi : accepter l'échec

> Le parcours d'import échoue cinq fois sur cinq au même endroit. La livraison est repoussée de quatre jours.

Le test a coûté une journée ; la livraison aurait coûté des semaines de support.

### Contre-exemple : la visite guidée

> « Alors là, vous voyez, vous cliquez ici… C'est intuitif, non ? » Cinq collègues disent oui. Rapport : « 100 % de satisfaction ».

Personne n'a rien essayé, et cinq personnes ne font pas un pourcentage.

## Limites et modes d'échec

- Une personne observée fait plus d'efforts qu'en vrai. Un parcours tout juste réussi en test échouera souvent dans la vie.
- Un prototype sans vraies données cache les problèmes de volume.
- Le test dit **où** ça bloque, rarement si la fonction est utile.
