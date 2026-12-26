---
name: data-subject-request
description: Traite la demande d'une personne qui veut voir, corriger ou faire effacer ses données, avec la date limite calculée, une vérification d'identité mesurée, la recherche partout où les données se trouvent, ce qui se communique, ce qui se garde et pourquoi, et la lettre de réponse. Utiliser quand quelqu'un écrit « donnez-moi mes données », « supprimez mon compte », « d'où tenez-vous mon adresse ? », même sans citer le RGPD et même par un message au support. Ne pas utiliser pour une fuite de données (voir data-breach-first-day), pour relire un contrat de sous-traitance (voir dpa-review), ni comme avis juridique.
metadata:
  domain: juridique
  version: "1.0"
---

# Répondre à « donnez-moi mes données »

Ces demandes arrivent rarement avec un titre. Trois lignes dans un message au support, un « supprimez-moi » en bas d'une réclamation : le délai court quand même. Ce travail ne remplace ni un juriste, ni la personne chargée des données. Il fait répondre à temps, et complètement.

## Quand l'activer

- « Que savez-vous sur moi ? », « effacez tout », « qui vous a donné mon numéro ? ».
- Un ancien client, un ancien salarié, un candidat, un prospect.
- On ne sait pas s'il faut répondre, ni quand.

## Quand ne pas l'activer

- Des données sont parties chez quelqu'un d'autre : `data-breach-first-day`.
- Un contrat de sous-traitance à relire : `dpa-review`.
- La personne veut un remboursement, et rien de plus : `refund-decision`.
- L'autorité de protection des données a déjà écrit : un juriste, aujourd'hui.

## Procédure

### 1. Reconnaître et dater

Aucune forme n'est exigée. Le délai part du jour où le message **arrive** par un canal officiel, même s'il n'est lu que dix jours plus tard. Il est d'**un mois** : même quantième du mois suivant, reporté au jour ouvrable suivant s'il tombe un week-end ou un jour férié. Le calculer avec `scripts/deadline.mjs <date>`, et le noter à côté d'un nom.

C'est un maximum. Deux mois de plus sont possibles si la demande est **vraiment complexe**, à condition de prévenir la personne, avec le motif, **avant la fin du premier mois**. Le volume de travail seul n'est pas un motif.

### 2. Accuser réception

Le jour même si possible : reçu, sous quelle date la réponse viendra, qui s'en occupe.

### 3. Vérifier l'identité, sans en faire un mur

- Elle écrit depuis son compte ou son adresse connue : **c'est vérifié.**
- Un doute raisonnable : envoyer un lien ou un code à l'adresse connue, ou poser une question dont elle seule a la réponse. Le délai est suspendu, si la question est partie sans tarder.
- Une copie de carte d'identité par défaut : non. On recueille une donnée sensible pour répondre à une question simple.

### 4. Savoir de qui sont les données

Vous décidez pourquoi et comment elles servent : **à vous de répondre.** Vous les traitez pour un client : transmettre à ce client sans attendre, le dire à la personne, ne rien effacer de votre propre chef.

### 5. Chercher partout

Logiciel de vente, facturation, support, courriel, tableaux partagés, lettre d'information, publicité, formulaires, papier, enregistrements, journaux, prestataires, mémoire des agents IA. **Les notes internes en font partie** : ce que l'on a écrit sur quelqu'un lui sera montré.

Tenir un tableau : *où, quoi, depuis quand, pourquoi, qui l'a reçu, d'où cela vient, jusqu'à quand.*

### 6. Accès : communiquer

La copie des données, plus l'explication : à quoi elles servent, à qui elles ont été transmises, combien de temps elles sont gardées, d'où elles viennent, ses droits, et comment se plaindre à la CNIL. Lisible, gratuit, par la même voie que la demande.

Masquer ce qui concerne d'autres personnes. Le droit porte sur les **données**, pas sur chaque document : un tableau peut suffire quand il y a des milliers de messages. On peut inviter la personne à préciser. Si elle refuse, on répond quand même.

### 7. Effacement : trier, ne pas tout promettre

| Ce que l'on a | Décision habituelle |
|---|---|
| Lettre d'information, publicité, profil | Effacer |
| Note, pièce d'identité, copie sans utilité | Effacer |
| Facture et pièces comptables | **Garder dix ans** après la clôture de l'exercice : le code de commerce l'impose. Les sortir de l'usage courant |
| Litige en cours ou prévisible | Garder ce qui sert de preuve, le temps utile |

Ce qui est gardé se **dit**, avec la raison et la durée. L'effacement se transmet à ceux à qui l'on a donné les données. Si elle demande l'accès **et** l'effacement : communiquer d'abord, effacer ensuite.

### 8. Répondre

Une page : ce que vous avez demandé, ce que nous faisons, ce que nous gardons et pourquoi, la date, un nom, et la voie de recours. **Un refus se motive aussi dans le mois**, avec la possibilité de saisir la CNIL ou un juge.

### 9. Garder la trace, puis corriger

Date de réception, date de réponse, ce qui a été fait, sans refaire un dossier sur la personne. Puis : pourquoi avait-on encore cela ? La réponse supprime la prochaine demande.

### 10. Rendre

La date limite, le tableau des données, les décisions, la lettre, ce qui manque encore, et ce qu'un juriste doit trancher. **Une personne valide, envoie et efface.**

## Exemples

### Réussi : trois lignes en bas d'une réclamation

> « Et tant qu'on y est, vous avez quoi comme infos sur moi au juste ? » Écrit le 4 juin à un club de sport, au milieu d'une plainte sur les vestiaires.
> Deux fils : les vestiaires au support, la question au registre. Échéance : lundi 6 juillet. Trouvé : fiche d'adhésion, passages de badge gardés depuis 2019. Communiqués. Les passages de plus de trois mois sont effacés **pour tout le monde**.

La demande d'une personne a montré une durée que personne n'avait choisie.

### Réussi : vérifier sans pièce d'identité

> Une demande arrive d'une adresse inconnue, au nom d'une abonnée. Le jour même, un lien part vers l'adresse de son dossier. Elle clique : la réponse suit. Personne n'a envoyé de passeport.

### Contre-exemple : décourager

> « Merci de nous adresser un courrier recommandé avec copie recto verso de votre pièce d'identité. Votre demande sera étudiée sous 90 jours ouvrés. »

Une forme que rien n'impose, une pièce inutile, un délai trois fois trop long. C'est la réponse qui amène une plainte.

## Limites et modes d'échec

- Santé, police, archives, mineurs : règles particulières. Un dossier médical suit des délais plus courts. Demander à un juriste.
- Une demande manifestement infondée ou excessive peut être refusée. C'est à l'organisme de le prouver, et c'est rare.
- Effacer trop vite détruit une preuve ou enfreint une obligation. Effacer « visuellement » n'est pas effacer.
- Règles vérifiées en décembre 2026, sur les textes du Comité européen de la protection des données et de la CNIL. Hors de l'Union, d'autres règles s'appliquent.
