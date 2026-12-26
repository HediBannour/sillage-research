---
name: form-completion-audit
description: Reprend un formulaire que les gens abandonnent ou remplissent mal, en retirant les questions que personne n'utilise, en trouvant le champ où l'on part, puis en réglant l'ordre, la saisie au téléphone, les erreurs et la reprise. Utiliser pour une inscription, un devis, un dossier ou un paiement qui n'aboutit pas, avant d'en créer un, ou quand le support le remplit à la place des gens. Ne pas utiliser si l'on part à cause du prix ou d'une surprise en fin de parcours, ni pour les autres états d'un écran (voir empty-and-error-states).
metadata:
  domain: design
  version: "1.0"
---

# Un formulaire que l'on finit

Chaque champ est une question posée à quelqu'un qui voulait autre chose. On en retire d'abord. On ordonne ensuite. On soigne enfin ce qui reste : le téléphone, l'erreur, le retour en arrière.

## Quand l'activer

- « Les gens commencent et ne finissent pas. »
- Le support remplit le formulaire au téléphone.
- Un formulaire à créer : l'étape 1 évite la moitié du travail.

## Quand ne pas l'activer

- On part en découvrant un prix, des frais ou un engagement : le formulaire n'y est pour rien, l'annoncer plus tôt. Voir `landing-proof-page`.
- Vide, attente, hors ligne : `empty-and-error-states`.
- Une première utilisation trop longue dans son ensemble : `onboarding-first-value`.

## Procédure

### 1. Faire comparaître chaque champ

| Question | Si la réponse est « personne » ou « on ne sait jamais » |
|---|---|
| Qui lit cette réponse ? | **Retirer** |
| Quelle décision change-t-elle ? | **Retirer** |
| Peut-on l'obtenir autrement ? | **Déduire** (ville depuis l'adresse, société depuis son numéro) |
| En a-t-on besoin maintenant ? | **Repousser** après l'envoi, ou au moment où elle sert |

Ce qui reste a un nom en face : qui s'en sert, pour quoi. Collecter « au cas où » est aussi un problème de droit : le RGPD demande de s'en tenir au nécessaire.

### 2. Trouver le champ où l'on part

Le plus utile : **le dernier champ touché avant l'abandon**, et le nombre d'erreurs par champ. Sans mesure, regarder cinq personnes le remplir, sans les aider, sur leur téléphone. Ne pas raccourcir au hasard : souvent, un seul champ fait partir.

### 3. Ordonner

Commencer par ce qui est facile et lié au but. Finir par ce qui est sensible, avec la raison écrite à côté. Une colonne. Sur téléphone, ou si les réponses changent la suite : une question par page.

### 4. Régler la saisie

| Point | Règle |
|---|---|
| Intitulé | Toujours visible, au-dessus. Un texte gris dans le champ disparaît quand on écrit : ce n'est pas un intitulé |
| Clavier | `type="email"`, `type="tel"`, `inputmode="numeric"` pour un code. Pas `type="number"` pour un identifiant |
| Remplissage | `autocomplete` renseigné, coller autorisé, partout |
| Format | **Accepter ce que les gens écrivent** : espaces, points, +33. Nettoyer soi-même |
| Facultatif | L'écrire en toutes lettres : « (facultatif) » |
| Aide | Dans la page, à côté du champ, pas dans une bulle |
| Cases | Jamais cochées d'avance |

### 5. Écrire les erreurs

- Pas pendant la frappe. En quittant le champ, ou à l'envoi.
- À l'envoi : un résumé en tête, et le même message sous chaque champ. Le focus va au premier.
- Le message dit **quoi écrire** : « Il manque un chiffre : le code postal en a 5. » Pas « Champ invalide ».
- **On n'efface jamais une réponse**, même fausse.
- Le bouton d'envoi reste actif. Un bouton gris ne dit pas ce qui manque.

### 6. Si c'est long

Annoncer ce qu'il faudra avoir sous la main **avant** de commencer. Enregistrer au fur et à mesure, permettre de reprendre sur un autre appareil. Revenir en arrière sans rien perdre. Ne jamais demander deux fois la même chose. Relire avant d'envoyer.

### 7. Soigner la fin

Dire ce qui a été reçu, ce qui se passe maintenant, quand, et comment corriger.

### 8. Prévoir la mesure

Commencés, finis, erreurs par champ. Et **la qualité en aval** : un champ retiré qui oblige à rappeler chaque client coûte plus qu'il ne rapporte.

### 9. Rendre

Un tableau *champ, qui s'en sert, décision* (garder, retirer, déduire, repousser), le nouvel ordre, les messages d'erreur écrits, les réglages de saisie, et ce que l'on mesurera.

## Exemples

### Réussi : de 23 à 9 questions

> Adhésion à une association. « Profession » et « nombre d'enfants » : personne ne les lit. **Retirés.** « Date de naissance » sert à savoir s'il faut l'accord d'un parent : remplacée par « Avez-vous moins de 18 ans ? ». « Mode de paiement préféré » : demandé au moment de payer.

La trésorière a relu la liste : elle utilisait neuf réponses sur vingt-trois.

### Réussi : un seul champ faisait partir

> Demande de dépannage. Dernier champ touché avant l'abandon, quatre fois sur dix : « numéro de contrat ». Il est au dos d'une facture que personne n'a sous la main dans une cave inondée.
> Rendu facultatif. Le support retrouve le contrat avec le nom et la commune.

Retirer dix autres champs n'aurait rien changé.

### Contre-exemple : la punition

> « Erreur : champ invalide. » Tous les champs sont vides de nouveau. Le numéro de téléphone était refusé à cause de ses espaces.

La personne a bien répondu. C'est la machine qui n'a pas su lire, et c'est elle qui recommence.

## Limites et modes d'échec

- Certaines questions sont imposées (identité, santé, crédit). On ne les retire pas : on explique pourquoi, et on les place bien.
- Moins de champs n'est pas toujours mieux : une question juste peut éviter un mauvais rendez-vous.
- Un formulaire plus fluide ne doit pas cacher un engagement. Ni frais découverts à la fin, ni case piégée.
- Avec peu de passages par semaine, cinq observations valent mieux qu'un test chiffré.
