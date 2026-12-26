---
name: vendor-renewal-review
description: Prépare la décision sur un contrat de fournisseur ou un abonnement avant qu'il ne se reconduise tout seul, avec le dernier jour du préavis calculé, l'usage réel en face des factures, le coût d'un départ, trois choix chiffrés et la lettre prête. Utiliser quand une échéance approche, quand un fournisseur annonce une hausse, quand personne ne sait qui se sert encore d'un outil, ou pour faire le tri des abonnements. Ne pas utiliser pour lire un contrat pas encore signé (voir contract-first-read), pour mener la négociation (voir negotiation-trade-plan), ni pour les renouvellements de ses propres clients (voir renewal-risk-review).
metadata:
  domain: ops
  version: "1.0"
---

# Décider avant le contrat

Un contrat reconduit tout seul n'a été choisi par personne. La date qui compte n'est pas l'échéance : c'est le **dernier jour du préavis**, souvent plusieurs mois plus tôt. Après lui, il ne reste pas un choix, il reste une facture.

## Quand l'activer

- « L'abonnement se renouvelle au printemps, on garde ? »
- Hausse annoncée, budget à refaire, fournisseur racheté, équipe qui a changé d'outil.
- Une liste d'abonnements dont personne ne connaît l'usage.

## Quand ne pas l'activer

- Contrat reçu, pas encore signé : `contract-first-read`.
- La décision est prise, il faut obtenir de meilleures conditions : `negotiation-trade-plan`.
- Ce sont vos clients à vous qui renouvellent : `renewal-risk-review`.
- Une bibliothèque de code : `dependency-adoption-check`.
- Désaccord ouvert avec le fournisseur : un avocat, avant toute lettre.

## Procédure

### 1. Trouver la date, dans le contrat signé

Pas dans la facture, pas de mémoire. Quatre choses à relever, avec l'article : le dernier jour de la période, la durée de la reconduction, le préavis, **la forme de la lettre** (recommandé, courriel, bouton dans un compte).

`scripts/notice.mjs <dernier jour> <préavis> --reconduit=<durée>` donne le dernier jour, le jour où poster, et jusqu'où l'on s'engage sans rien faire. « Se renouvelle le 1er mars » veut dire que le dernier jour est la veille.

Contrat introuvable : demander au fournisseur la copie signée, par écrit, aujourd'hui.

### 2. Écrire en tête ce que coûte le silence

Prix de la période suivante, hausse comprise, et date de fin. « Ne rien faire : 27 000 € et trois ans. » C'est la ligne qui fait décider.

### 3. Mesurer l'usage, pas les licences

| Question | Où regarder |
|---|---|
| Qu'a-t-on payé en douze mois, tout compris ? | La comptabilité : options, dépassements, minimum dû |
| Qui s'est servi de la fonction **pour laquelle on paie** ? | Le journal de l'outil, sur 90 jours |
| Que se passe-t-il lundi si on le coupe ? | Les personnes, une par une |
| Quel outil déjà payé fait la même chose ? | La liste des abonnements |
| Le service promis a-t-il été rendu ? | Pannes, tickets, passages manqués, datés |

Une connexion n'est pas un usage. Et un usage rare n'est pas un usage inutile : la personne qui ouvre l'outil une fois par an le fait peut-être pour une obligation. **Lui parler avant de couper.**

Sans donnée : écrire « usage inconnu » et demander le relevé au fournisseur. Aucun pourcentage estimé.

### 4. Chiffrer le départ en l'essayant

Faire l'export **maintenant**, et le faire ouvrir par quelqu'un : pièces jointes, historique, accents, droits de lecture. Un export jamais essayé est une inconnue, à écrire comme telle.

Puis compter : le prix du remplaçant, les jours de travail, la période où l'on paie les deux, les connexions à refaire, et **ce que la loi oblige à garder** (factures, paie, dossiers). Le lieu où ces documents vivront se décide avant la lettre.

### 5. Poser trois choix sur la même durée

| | Garder tel quel | Réduire ou renégocier | Partir |
|---|---|---|---|
| Coût sur la période | | | |
| Ce que l'on perd | | | |
| À faire, et avant quand | | | |
| Ce que l'on ignore encore | | | |

Une recommandation en une phrase, et ce qui la ferait changer.

### 6. Demander tôt, et peu

Tant que le préavis court. Dans l'ordre : ajuster le volume à l'usage, raccourcir la reconduction, raccourcir le préavis, plafonner la hausse par écrit, garantir l'export. Le prix en dernier.

La discussion traîne ? Demander **un report écrit de la date de préavis**, accepté par les deux. « Ne vous inquiétez pas, on s'arrangera » au téléphone ne suspend rien. Ne jamais annoncer un départ que l'on n'est pas prêt à faire.

### 7. Faire décider

Un nom, une date, avant le jour où poster. Et choisir d'avance ce qui se passe **sans réponse** : la lettre part, ou le contrat continue. Sinon, c'est le contrat qui choisit.

### 8. Envoyer, prouver, noter la suite

La lettre : référence du contrat, article, date de fin, refus de la reconduction, demande de confirmation, d'export et d'effacement des données. Dans **la forme exigée**, avec la preuve d'envoi et de réception rangée à côté du contrat.

Le jour même : la prochaine date de préavis dans l'agenda de **deux** personnes. Les accès se ferment et le prélèvement s'arrête **à la fin**, pas avant.

### 9. Rendre

Une page : la date et ce que coûte le silence, l'usage avec ses sources, les trois choix, la recommandation, qui décide et quand, la lettre en brouillon. **Une personne décide, signe et envoie.**

## Exemples

### Réussi : la règle écrite d'avance

> Logiciel de billetterie d'un musée. Fin de période : 30 juin 2027, préavis de trois mois, reconduction de trois ans. Dernier jour : mardi 30 mars. À poster avant le 16 mars.
> **Ne rien faire : 27 000 € et un engagement jusqu'au 30 juin 2030.**
> Décision demandée à la directrice pour le 1er mars. Écrit dessous : « Sans réponse ce jour-là, la lettre part. »

On peut toujours signer de nouveau. On ne sort pas de trois ans d'un simple courriel.

### Réussi : l'outil ouvert une fois par an

> Outil de plans, une seule personne, trois ouvertures en douze mois. Tout le monde veut couper. On l'appelle : chaque janvier, elle en sort le plan d'évacuation, obligatoire.
> Choix retenu : exporter les plans, les refaire dans l'outil de dessin déjà payé, les faire valider, **puis** partir à l'échéance.

Le chiffre disait « inutile ». L'appel a pris quatre minutes.

### Contre-exemple : le conseil sans date

> « L'outil semble peu utilisé au regard de son coût. Nous recommandons de négocier une remise de 20 % ou d'étudier des alternatives. »

Aucune date : le préavis est passé depuis onze jours. Aucun usage mesuré, personne pour décider, et une remise demandée par quelqu'un qui n'a plus rien à offrir en échange.

## Limites et modes d'échec

- Le calcul suit la lecture courante d'un préavis « au moins trois mois avant le terme ». Le contrat peut compter autrement, et son texte l'emporte. Dans le doute, poster plus tôt.
- Préavis dépassé : le contrat est sans doute reconduit. Lire la clause de sortie, demander franchement un geste, noter la prochaine date. Ne pas inventer un motif juridique.
- En France, un prestataire doit rappeler par écrit à un particulier, et à une association ou une copropriété qui n'agit pas à titre professionnel, qu'il peut refuser la reconduction, entre trois mois et un mois avant la fin de ce droit. Sans ce rappel, le client part quand il veut, sans frais (Code de la consommation, L215-1 et L215-3). Entre professionnels, le contrat décide. Règle vérifiée en décembre 2026, à faire confirmer.
- Le relevé d'usage parle d'une fonction et d'une équipe. Il ne sert pas à surveiller une personne.
