---
name: feedback-synthesis
description: Transforme un tas de retours clients (tickets, avis, appels, messages) en problèmes classés, avec citations traçables, poids réel et ce que les retours ne disent pas. Remonte de la fonction demandée au problème vécu et traite les biais de source. Utiliser quand on demande de résumer des retours, de prioriser des demandes, de préparer une feuille de route. Ne pas utiliser pour analyser une enquête chiffrée représentative, ni pour répondre à un client précis.
metadata:
  domain: produit
  version: "1.0"
---

# Synthèse de retours

Un résumé de retours donne des thèmes (« ergonomie », « performance ») dont personne ne fait rien. Une synthèse donne des **problèmes** : quelqu'un, dans une situation, bloqué par quelque chose, avec une conséquence. Chaque affirmation doit pouvoir être remontée jusqu'à une phrase réelle.

## Quand l'activer

- Des dizaines de tickets, d'avis, de notes d'appel à rendre exploitables.
- « Tout le monde demande un mode sombre » : vérifier qui est « tout le monde ».

## Quand ne pas l'activer

- Moins de cinq retours : les lire et les citer, sans statistiques.
- Enquête représentative avec réponses fermées : analyse chiffrée.
- Le problème est connu et prouvé : passer à la décision.

## Procédure

### 1. Décrire la source avant le contenu

D'où viennent les retours, sur quelle période, qui **ne peut pas** y figurer. Les tickets viennent de ceux qui restent assez pour se plaindre ; les partis sont muets. Écrire cette phrase en tête du rendu.

### 2. Découper en unités

Un message peut contenir trois problèmes. Pour chaque unité : identifiant du message, qui (segment, offre, ancienneté), citation **exacte**, et type : panne, manque, incompréhension, attente, éloge.

Retirer les données personnelles des citations. Garder l'identifiant.

### 3. Remonter de la demande au problème

« Ajoutez un export Excel » n'est pas un problème. Chercher dans le texte ce qui se passe juste avant : *« … parce que ma comptable n'a pas de compte »*. Le problème est l'accès de la comptable.

Si le texte ne le dit pas, écrire **« problème inconnu, à demander »**. Ne pas le deviner.

### 4. Regrouper par problème, pas par mot

Deux retours vont ensemble si **une même correction** les résout. « Lent » au démarrage et « lent » à l'export sont deux problèmes. Laisser un tas « isolé » : il contient parfois le plus important.

### 5. Peser

| Critère | Question |
|---|---|
| Étendue | Combien de **personnes ou comptes** différents, pas de messages |
| Gravité | Bloqué, contourné, agacé |
| Valeur | Quels segments, quel revenu, quel moment (essai, renouvellement) |
| Confiance | Dit une fois, dit par plusieurs, **observé** dans l'usage |

Un compte qui écrit quatorze fois compte pour un. Ne pas fabriquer un score unique : montrer les quatre colonnes et argumenter l'ordre.

### 6. Chercher ce qui contredit

Pour les trois premiers problèmes : un retour contraire, un segment qui n'en souffre pas, une donnée d'usage qui dément. Si rien n'a été cherché, l'écrire.

### 7. Rendre

En une page :

1. d'où ça vient et ce que ça ne peut pas dire ;
2. trois à cinq problèmes : *qui, situation, blocage, conséquence*, les quatre colonnes, deux citations avec identifiant ;
3. les demandes populaires **non retenues**, et pourquoi ;
4. la prochaine vérification pour chacun : une question, une mesure, une observation.

Ne pas proposer de solution dans la même liste : elle ferme la discussion trop tôt.

## Exemples

### Réussi : la demande cachait un accès

> **Les gérants ne peuvent pas transmettre leurs factures à leur comptable sans tout refaire.**
> 9 comptes sur 41, surtout de 1 à 5 salariés. Contourné, environ une heure par mois. Dit par 9, non observé.
> « je lui envoie des captures d'écran » (T-118) · « elle me redemande tout en Excel » (T-203)
> Demandes d'origine : export Excel (6), compte gratuit pour la comptable (2), envoi automatique (1).
> Contraire : les comptes de plus de 20 salariés ont déjà un accès et n'en parlent pas.

Trois demandes différentes, un seul problème, des identifiants.

### Réussi : une demande populaire écartée

> « Mode sombre » : 22 messages, **5 personnes**, dont une 14 fois. Agacement, aucun départ associé. Non retenu ; à revoir si l'usage de nuit dépasse 20 %.

Compter les personnes change le classement. Le rejet a une condition de retour.

### Contre-exemple : le nuage de thèmes

> « Thèmes principaux : ergonomie (35 %), performance (28 %), fonctionnalités (22 %). Les utilisateurs apprécient la simplicité mais souhaitent des améliorations. Recommandation : améliorer l'expérience utilisateur. »

Aucune citation, aucun problème, des pourcentages de messages présentés comme des utilisateurs. La recommandation pouvait s'écrire sans lire les retours.

## Limites et modes d'échec

- Les retours disent où ça fait mal, pas ce qu'il faut construire ni combien cela vaut.
- Un modèle peut fabriquer une citation plausible. **Vérifier chaque citation par une recherche exacte** dans la source avant de rendre.
- Au-delà de quelques centaines de messages, travailler par lots avec les mêmes règles, puis relire un échantillon d'au moins trente pour contrôler le classement.
- Les gros clients écrivent mieux et plus. Leur poids est un choix commercial, à assumer par écrit.
