---
name: data-breach-first-day
description: Guide les premières heures après une fuite possible de données personnelles dans l'Union européenne, en contenant sans effacer les preuves, en établissant les faits, en évaluant le risque pour les personnes et en préparant la notification dans les 72 heures. Utiliser quand un fichier est parti au mauvais destinataire, qu'un accès non autorisé est constaté ou qu'un appareil est volé. Ne pas utiliser comme avis juridique, ni pour une panne sans données personnelles.
metadata:
  domain: juridique
  version: "1.0"
---

# Le premier jour d'une fuite de données

L'heure compte, mais la première erreur est de tout nettoyer. On arrête la fuite, on garde les traces, on écrit ce que l'on sait, puis on décide.

## Quand l'activer

- Fichier envoyé au mauvais destinataire, base accessible, compte piraté, ordinateur volé, rançongiciel.

## Quand ne pas l'activer

- Panne sans perte, accès ni altération de données personnelles : `incident-first-hour`.
- Relire un contrat de sous-traitance : `dpa-review`.
- Une personne demande ses données ou leur effacement, sans fuite : `data-subject-request`.

## Procédure

### 1. Noter l'heure et ouvrir le registre

L'heure à laquelle on a **pris connaissance** de la violation, par qui, comment. Le délai de 72 heures part de là, week-end compris. Ouvrir un journal : chaque action, son heure, son auteur.

Ouvrir aussi la fiche de la violation au **registre des violations** : faits, effets, mesures prises. L'article 33, paragraphe 5, l'exige pour **toute** violation, notifiée ou non.

### 2. Contenir sans détruire

- Couper l'accès : clé révoquée, partage fermé, sessions terminées, compte suspendu. Boîte de courriel piratée : le mot de passe ne suffit pas, vérifier aussi les règles de transfert et les appareils connectés.
- **Ne pas** réinstaller, ne pas effacer les journaux, ne pas éteindre une machine sans avis technique. Copier les journaux d'abord.
- Envoi par erreur : demander la suppression et une confirmation écrite.

### 3. Prévenir en interne

La direction, la personne chargée de la protection des données (DPO) s'il y en a une, la technique, un avocat, l'assureur. Un seul canal, un seul porte-parole. **Aucune déclaration publique** avant les faits.

### 4. Établir les faits

| Question | Su | Supposé | Inconnu |
|---|---|---|---|
| Quelles données ? | | | |
| Combien de personnes, dans quels pays ? | | | |
| Qui a pu les voir, depuis quand ? | | | |
| Chiffrées ? La clé est-elle sauve ? | | | |
| Copiées, ou seulement exposées ? | | | |

Ne jamais présenter un « supposé » comme « su ». « Aucune preuve de copie » ne veut pas dire « aucune copie ».

### 5. Connaître son rôle

**Responsable de traitement** : on évalue et on notifie. **Sous-traitant** : on prévient son client **dans les meilleurs délais**, sans attendre d'avoir tout compris ; c'est lui qui notifie. Vérifier le délai écrit au contrat.

### 6. Évaluer le risque pour les personnes

Pas pour l'entreprise. Nature des données (santé, bancaire, mots de passe, mineurs), nombre, facilité d'identification, conséquences possibles.

- Risque improbable : pas de notification. La raison est écrite au registre.
- Risque : notification à l'autorité (en France, la CNIL) dans les 72 heures si possible.
- Risque **élevé** : prévenir aussi les personnes, dans les meilleurs délais.

Le DPO ou un juriste conseille ; **le responsable de traitement décide**, et c'est lui qui répond du choix. Écrire l'avis reçu et la décision **au registre**, surtout s'ils diffèrent.

### 7. Notifier même incomplet

On peut envoyer une première notification puis la compléter. Contenu : nature, catégories et nombre approximatif, conséquences probables, mesures prises, contact. Un retard au-delà de 72 heures s'explique dans la notification.

### 8. Écrire aux personnes, si nécessaire

Ce qui s'est passé, quelles données, ce que **vous** risquez, ce que nous avons fait, ce que vous pouvez faire, un contact humain. Pas de « Votre sécurité est notre priorité ». Aucun lien de connexion : les fraudeurs copieront ce message.

### 9. Rendre

Le journal, la fiche du registre, le tableau des faits, l'évaluation argumentée, un projet de notification, un projet de message, la liste des inconnues avec qui les lève et quand.

## Exemples

### Réussi : le mauvais destinataire

> 9 h 12 : un tableur de 340 salariés avec salaires part chez un client. 9 h 20 : appel, demande de suppression, confirmation écrite à 10 h 05. Faits : une personne l'a ouvert. Évaluation : données sensibles pour les personnes, destinataire connu et de bonne foi. Avis du DPO : notifier et informer les salariés. La directrice décide dans ce sens à 11 h 30. Tout est au journal, et la violation au registre.

### Réussi : écrire l'inconnu

> « Une base de 12 000 adresses était accessible du 3 au 11. Nous ne savons pas encore si elle a été copiée ; les journaux ne couvrent que cinq jours sur neuf. »

La phrase tiendra dans un mois.

### Contre-exemple : le grand nettoyage

> Le serveur est réinstallé dans l'heure. Le soir, communiqué : « Aucune donnée n'a été compromise. » Trois jours plus tard, le fichier est en ligne.

Plus de preuves, et une affirmation fausse.

## Limites et modes d'échec

- Ce guide résume les articles 33 et 34 du RGPD. Le texte, l'autorité et un juriste priment.
- D'autres obligations peuvent s'ajouter : santé, banque, télécoms, opérateurs essentiels, autres pays.
- Payer une rançon est une décision grave et encadrée : jamais sans avocat, assureur et autorités.
