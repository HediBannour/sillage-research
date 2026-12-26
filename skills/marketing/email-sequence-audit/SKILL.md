---
name: email-sequence-audit
description: Relit une suite de courriels automatiques comme la personne qui la reçoit, vérifie déclencheurs, chevauchements, consentement et désinscription, retire les messages sans raison et réécrit les autres. Utiliser quand une séquence d'accueil, de relance ou de réactivation donne peu, quand les désinscriptions montent, ou avant d'en écrire une nouvelle. Ne pas utiliser pour une lettre d'information éditoriale, ni pour la prospection à froid (voir first-contact-message).
metadata:
  domain: marketing
  version: "1.0"
---

# Auditer une suite de courriels

La plupart des séquences ont été écrites un message à la fois, par trois personnes. Personne ne les a jamais reçues dans l'ordre. C'est par là qu'on commence.

## Quand l'activer

- « Notre séquence d'accueil ne convertit pas », désinscriptions en hausse, courriels qui se croisent.

## Quand ne pas l'activer

- Les messages arrivent en indésirables : régler d'abord SPF, DKIM, DMARC et la réputation du domaine.
- Le produit perd les gens à la première utilisation : `onboarding-first-value`.
- Écrire à des personnes qui n'ont rien demandé : `first-contact-message`.

## Procédure

### 1. La recevoir

S'inscrire avec une adresse neuve, ou reconstituer la suite réelle d'une personne sur 30 jours, **toutes** automatisations comprises. Noter date, heure, expéditeur, objet.

### 2. Dessiner la carte

| N° | Déclencheur | Attend | S'arrête si | Raison d'exister pour la personne |
|---|---|---|---|---|

Une dernière colonne vide : le message est retiré. « Pour rester présent » n'est pas une raison pour la personne.

### 3. Chercher les fautes de logique

- **Croisement** : deux séquences le même jour.
- **Retard** : « Commencez maintenant » alors que c'est déjà fait.
- **Boucle** : une relance qui continue après l'achat, l'annulation ou une réponse.
- **Trou** : rien au moment où la personne est bloquée.

Une condition d'arrêt manquante est plus grave qu'une mauvaise phrase.

### 4. Vérifier le droit

Consentement ou intérêt légitime selon le cas, objet qui dit la vérité, expéditeur identifiable, **désinscription en un clic** qui fonctionne. Distinguer un message de service (facture, mot de passe) d'un message commercial : on ne glisse pas de publicité dans le premier. Dans le doute, demander à un juriste.

### 5. Juger chaque message

- Une seule idée, un seul geste.
- L'objet annonce le contenu ; les deux premières lignes servent seules, dans l'aperçu.
- Lisible sans images, sur téléphone, en moins de 30 secondes.
- Écrit par une personne qui peut lire la réponse. `noreply` ferme la meilleure source d'information.

### 6. Déclencher sur un acte, pas sur un calendrier

« Trois jours après l'inscription » dit quelque chose du calendrier. « A importé un fichier, n'a invité personne » dit quelque chose de la personne.

### 7. Mesurer ce qui compte

L'ouverture est faussée par les logiciels qui chargent les images d'avance. Suivre l'**acte visé** dans les sept jours, et le comparer à un petit groupe qui ne reçoit rien. Sans ce groupe, on attribue au courriel ce qui serait arrivé quand même.

### 8. Rendre

La carte corrigée, les messages retirés avec leur raison, les textes réécrits, les conditions d'arrêt à programmer, la mesure et le groupe témoin.

## Exemples

### Réussi : huit messages devenus trois

> Huit messages en douze jours. Quatre sans raison, un en double avec la facturation. Restent : « Votre premier fichier » si rien n'est importé après un jour, « Il manque une colonne » si l'import a échoué, « Votre essai finit jeudi » avec ce qui sera gardé. Chacun s'arrête dès que l'acte est fait.

### Réussi : dire la fin d'essai

> Objet : « Votre essai finit jeudi 14 ». Corps : ce qui s'arrête, ce qui reste (les données, 60 jours), le prix, comment partir. Un bouton.

Aucune menace, et les réponses arrivent à une vraie adresse.

### Contre-exemple : la fausse conversation

> Objet : « Re: notre appel ». « Avez-vous vu mon dernier message ? » envoyé par une machine à quelqu'un qui n'a jamais appelé.

L'objet ment. L'ouverture monte, la confiance et la délivrabilité tombent.

## Limites et modes d'échec

- Un groupe témoin demande du volume. En dessous de quelques centaines de personnes, lire les réponses vaut mieux.
- Les règles diffèrent selon le pays et selon que le destinataire est un professionnel ou un particulier.
- Retirer des messages peut faire baisser un chiffre à court terme. Fixer d'avance la durée de l'essai.
