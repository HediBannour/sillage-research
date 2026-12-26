---
name: incident-status-message
description: Écrit les messages destinés aux clients pendant une panne, du premier au dernier, avec qui est touché, ce qui marche encore, quoi faire en attendant et l'heure du prochain message, sans cause supposée ni retour promis. Utiliser quand un service est en panne ou ralenti et qu'il faut prévenir par une page d'état, un courriel, un texto, un répondeur ou une réponse de support, et quand il faut annoncer que c'est rétabli. Ne pas utiliser pour conduire la réparation (voir incident-first-hour), pour le bilan d'après (voir incident-review), ni pour prévenir d'une fuite de données (voir data-breach-first-day).
metadata:
  domain: support
  version: "1.0"
---

# Prévenir pendant la panne

Pendant une panne, un client se demande trois choses : est-ce que cela vient de moi, que puis-je faire, quand aurai-je des nouvelles ? « Nos équipes sont mobilisées » ne répond à aucune. Il appellera donc pour les poser.

## Quand l'activer

- Une panne ou un fort ralentissement que des clients ont remarqué, ou vont remarquer.
- La panne dure et personne n'a rien écrit depuis une heure.
- C'est rétabli : il reste à le dire, et à dire ce qu'il faut refaire.
- Une coupure prévue : même message, envoyé avant, avec un début et une fin.

## Quand ne pas l'activer

- Il faut d'abord arrêter les dégâts : `incident-first-hour`.
- C'est fini, on veut comprendre : `incident-review`.
- Des données personnelles ont été vues ou emportées : `data-breach-first-day`. Ce message-là a un contenu fixé par la loi.
- Une seule personne est gênée : une réponse, et `bug-report-from-customer`.

## Procédure

### 1. Réunir cinq faits, et marquer les trous

*Qui* est touché, *ce qu'il ne peut plus faire*, *depuis quelle heure*, *ce qui marche encore*, *quoi faire en attendant*. Les demander à la personne qui coordonne la réparation.

Un fait manquant s'écrit « nous ne le savons pas encore », ou ne s'écrit pas. « Quelques utilisateurs » est un nombre : il se vérifie comme les autres.

### 2. Choisir un seul endroit qui fait foi

Une page d'état, hébergée ailleurs que ce qui est en panne. Le courriel, le texto, le répondeur et les réponses du support disent l'essentiel et y renvoient. Sans page d'état, un seul message daté, que l'on complète par le bas.

### 3. Envoyer le premier dans le quart d'heure

Trois lignes suffisent. Attendre de connaître la cause est la raison la plus courante du silence, et la moins bonne.

> **10 h 20.** [Ce que l'on ne peut plus faire] depuis 10 h 05, pour [qui]. [Ce qui marche encore.] En attendant : [un geste]. Prochain message à 10 h 50, même sans nouveauté.

### 4. Dire quoi faire, et quoi ne pas faire

C'est la phrase la plus utile. « Ne repassez pas votre commande : elle est peut-être déjà enregistrée. » « Restez connecté. » « Notez les ventes sur papier, vous les saisirez ce soir. »

La faire valider par quelqu'un qui connaît le produit : un mauvais conseil crée une deuxième panne.

### 5. Tenir l'heure annoncée

| Situation | Rythme |
|---|---|
| Travail arrêté | Toutes les 30 minutes |
| Gêne, avec un moyen de faire autrement | Toutes les 2 heures |
| Réparation longue, nuit | « Prochain message demain à 7 h » |

Sans nouveauté, écrire quand même : « Toujours en panne, nous cherchons encore. Même consigne. » Une heure manquée, et plus personne ne croit les suivantes.

### 6. Garder les mêmes faits partout

| Pour | Ce qui change |
|---|---|
| Clients bloqués | Courriel ou texto. Le geste d'abord |
| Clients non touchés | La page d'état seulement. Ne pas inquiéter tout le fichier |
| Support | Une réponse prête, et ce qu'il ne faut pas promettre |
| Commerciaux | Qui appeler, par ordre de dommage |
| Téléphone | Quinze secondes, au tout début de l'annonce |

Du texte, jamais une image. L'heure avec son fuseau dès que des clients sont ailleurs.

### 7. Relire ce qui ne s'écrit pas

- Une cause supposée, un fournisseur ou une personne à blâmer.
- « Rétabli dans l'heure », si personne ne tient cette heure.
- « Aucune donnée perdue », si personne n'a vérifié.
- « Léger ralentissement », quand rien ne marche.
- « Gêne occasionnée », « dans les plus brefs délais », et le jargon.
- Un détail qui aiderait quelqu'un à attaquer le service.

### 8. Écrire la fin

« Rétabli depuis 11 h 40 », une fois constaté **du côté des clients**, pas quand le correctif part. Puis : ce qu'il faut refaire, ce qui a pu se perdre, à qui écrire.

Une seule excuse, pour la conséquence : « Vous n'avez pas pu encaisser pendant 95 minutes. Nous en sommes désolés. » Un bilan ne se promet qu'avec une date et quelqu'un pour l'écrire. Un dédommagement se décide, il ne s'improvise pas dans un message.

### 9. Rendre

Les messages prêts, un par canal, avec leurs heures ; les faits qui manquent ; l'heure du suivant et qui l'écrit. **Une personne valide et envoie.**

## Exemples

### Réussi : le message qui n'annonce rien

> **14 h 10.** Les caisses n'acceptent plus la carte depuis 13 h 55, dans toutes les boutiques. Les espèces marchent. En attendant : ne repassez pas une carte refusée, le client pourrait être débité deux fois. Prochain message à 14 h 40.
> **14 h 40.** Toujours en panne, nous cherchons encore. Même consigne. Prochain message à 15 h 10.

Le second n'apprend rien, et c'est le plus important des deux : il arrive à l'heure dite.

### Réussi : vérifier « quelques utilisateurs »

> Proposé : « Un problème chez notre hébergeur affecte quelques utilisateurs. » Vérifié : deux clients sur cinq, et l'hébergeur ne signale rien.
> Envoyé : « Deux clients sur cinq ne peuvent plus ouvrir leurs documents depuis 8 h 30. Les autres travaillent normalement. Nous vérifions que les fichiers sont intacts : réponse à 9 h 30. »

### Contre-exemple : le message pour personne

> « Nous rencontrons actuellement des perturbations techniques. Nos équipes sont pleinement mobilisées pour un retour à la normale dans les plus brefs délais. Nous vous prions de nous excuser pour la gêne occasionnée. »

Ni heure, ni étendue, ni geste. Le standard sera saturé dans dix minutes.

## Limites et modes d'échec

- Un agent sans accès aux systèmes ne constate rien. Il demande les faits et laisse les trous visibles.
- Santé, énergie, banque, télécoms : une autorité doit parfois être prévenue, dans un délai court. Demander à la personne chargée de la conformité.
- Trop de canaux à la fois finissent par se contredire. Deux suffisent la plupart du temps.
- Le ton compte moins que l'heure. Un message sec et ponctuel vaut mieux qu'un message chaleureux en retard.
