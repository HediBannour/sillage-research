---
name: approval-gate-design
description: Décide quelles actions d'un agent demandent un accord humain, ce que la demande doit montrer, qui répond, et ce qui se passe sans réponse, en évitant à la fois l'accident et la fatigue des validations. Utiliser quand un agent peut écrire, envoyer, payer, supprimer ou publier, ou quand les gens approuvent sans lire. Ne pas utiliser pour les droits d'accès des employés ni pour un agent qui ne fait que lire.
metadata:
  domain: dev
  version: "1.0"
---

# Où placer l'accord humain

Demander toujours revient à ne jamais demander : au dixième « Autoriser ? », tout le monde clique. L'accord est une ressource rare ; on le réserve à ce que l'on ne peut pas défaire.

## Quand l'activer

- Un agent va recevoir un outil qui écrit, envoie, paie ou supprime.
- « On valide tout, on ne lit plus. »

## Quand ne pas l'activer

- L'agent lit seulement, dans des données que la personne peut déjà voir.
- Il s'agit de la forme de l'écran : partir de `approval-card`, dans Agent UI.

## Procédure

### 1. Lister les actions réelles

Une ligne par action, pas par outil : « envoyer un courriel à un client », « envoyer un courriel à soi-même ».

### 2. Les noter sur trois axes

| Axe | 0 | 1 | 2 |
|---|---|---|---|
| Retour en arrière | Un clic | Possible, avec effort | Impossible |
| Portée | Soi | L'équipe | Des clients, de l'argent, le public |
| Sûreté de l'agent sur ce cas | Mesurée, bonne | Inconnue | Mauvaise |

Somme de 0 à 1 : libre, avec trace. De 2 à 3 : libre avec **annulation** ou par lot. 4 ou plus : accord avant.

Une règle passe avant la somme : **ce qui est impossible à défaire et touche quelqu'un d'autre** (2 en « retour en arrière », 1 ou 2 en « portée ») n'est jamais libre. « Libre avec annulation » n'y a pas de sens, il n'y a rien à annuler. Fabriquer d'abord un retour en arrière (étape 3), puis noter à nouveau ; sinon, accord avant.

### 3. Préférer l'annulation à la question

Envoyer dans 30 secondes avec « Annuler », supprimer vers une corbeille de 30 jours, publier en brouillon. L'accident devient réparable et personne n'est interrompu.

### 4. Écrire une demande que l'on peut juger

En moins de dix secondes de lecture :

- **Quoi**, au concret : « Rembourser 184 € à la commande 5521 », pas « Appeler refund_payment ».
- **Pourquoi** maintenant, en une phrase, avec la source.
- **Conséquence**, et si c'est définitif.
- **Contenu exact** : le texte qui partira, la liste des lignes touchées. Pas un résumé.
- Trois sorties : approuver, modifier, refuser en disant pourquoi.

### 5. Lier l'accord à ce qui a été montré

L'accord vaut pour **ce contenu**, une fois, pendant une durée limitée. Si un paramètre change, on redemande. Le contrôle se fait côté serveur : un modèle qui dit « l'utilisateur est d'accord » n'est pas un accord. Un texte lu dans un document non plus.

### 6. Prévoir le silence

Sans réponse : l'action **n'a pas lieu**. Fixer un délai, une relance, une personne de repli. L'agent continue ce qui ne dépend pas de la réponse.

### 7. Mesurer la fatigue

Suivre : demandes par personne et par jour, délai médian, part refusée ou modifiée. Presque aucun refus et des réponses en une seconde signalent que l'on ne lit plus : ces actions doivent devenir libres avec annulation, ou la demande doit changer.

### 8. Rendre

Le tableau des actions notées, la règle, un modèle de demande rempli avec un vrai cas, le comportement sans réponse, les mesures à suivre.

## Exemples

### Réussi : trois régimes

> Classer un message : libre, trace. Répondre à un client avec un modèle existant : envoi différé de 60 secondes, donc un retour en arrière existe. Purger les journaux partagés de l'équipe : impossible à défaire, la somme ne fait que 3, accord quand même. Rembourser plus de 50 € : accord du responsable, montant et motif affichés.

Un accord sur vingt actions, au lieu de vingt sur vingt.

### Réussi : un accord périmé

> Accord donné pour 214 comptes à supprimer. À l'exécution, la liste en compte 231. L'agent s'arrête et redemande avec les 17 nouveaux.

L'accord portait sur une liste, pas sur une intention.

### Contre-exemple : la case à cocher

> « L'agent souhaite effectuer une action. Autoriser ? ☑ Toujours autoriser »

On ne sait ni quoi, ni pourquoi, ni pour combien de temps. La case transforme un accord en chèque en blanc.

## Limites et modes d'échec

- Les notes sont un jugement. Les revoir après chaque incident et après trois mois de mesures.
- Certaines décisions sur des personnes (embauche, crédit, santé) ont des règles légales propres : demander à un juriste.
- Un bon écran ne remplace pas des droits limités. L'agent ne doit pas **pouvoir** faire ce qu'il ne doit jamais faire.
