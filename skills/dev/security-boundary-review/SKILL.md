---
name: security-boundary-review
description: Vérifie, pour une fonction ou un service, qui a le droit de lire et de faire quoi, et quelle ligne du code le contrôle. Suit chaque demande de l'entrée à la donnée, cherche le contrôle absent, puis prouve chaque faille avec deux comptes d'essai. Utiliser avant d'ouvrir une fonction à des clients, quand on ajoute un rôle, un partage, un dépôt de fichier, un appel entre services ou un outil pour agent, ou quand on demande « est-ce que c'est sûr ? ». Ne pas utiliser pour relire un seul diff (voir diff-risk-review), pour un test d'intrusion, ni sur un système que l'on n'a pas le droit d'examiner.
metadata:
  domain: dev
  version: "1.0"
---

# Qui peut faire quoi, et quelle ligne le vérifie

La plupart des fuites d'une application métier n'ont rien d'ingénieux : quelqu'un change un numéro dans une adresse et voit le dossier d'un autre. Le contrôle d'accès défaillant est le premier risque du classement OWASP 2025. On suit donc chaque demande jusqu'à la ligne qui dit oui.

## Quand l'activer

- Une fonction s'ouvre à des clients, à des partenaires, à un deuxième rôle.
- Partage par lien, dépôt de fichiers, appels reçus d'un autre service.
- Un agent IA reçoit un outil qui écrit, paie ou envoie.

## Quand ne pas l'activer

- Un changement précis à relire : `diff-risk-review`.
- Des données sont exposées en ce moment : `incident-first-hour`, puis `data-breach-first-day`.
- Choisir une bibliothèque : `dependency-adoption-check`.
- Test d'intrusion ou certification : un prestataire, avec un accord écrit. **On n'examine que des systèmes qui nous appartiennent ou qui nous sont confiés.**

## Procédure

### 1. Dessiner les frontières

Une frontière est un endroit où une demande passe d'un monde moins sûr à un monde plus sûr. Pour chacune : **qui appelle** (visiteur, client, employé, autre entreprise, machine, agent), **ce qui passe** (adresse, corps, fichier, message, signature), **ce qui est protégé** (donnée, argent, action, capacité).

### 2. Remplir la matrice

Une ligne par action, une colonne par rôle. Dans chaque case : *non*, *les siens*, *tous*. Puis une dernière colonne : **la ligne de code qui le vérifie**.

| Action | Visiteur | Client | Employé | Vérifié par |
|---|---|---|---|---|
| Lire un devis | non | les siens | tous | `devis.ts:41` |
| Annuler un devis | non | les siens | tous | **rien trouvé** |

Une case sans ligne de code est un constat, pas un oubli de documentation.

### 3. Poser six questions à chaque action

1. **Qui parle ?** L'identité vient de la session, jamais d'un champ que la personne peut remplir.
2. **Est-ce à elle ?** Être connecté ne donne pas droit à tout. La recherche elle-même doit porter le propriétaire : `where id = … and compte_id = <session>`.
3. **Le rôle est-il vérifié sur le serveur ?** Un bouton caché n'est pas un contrôle.
4. **Quels champs accepte-t-on ?** Une liste écrite, pas « tout le corps de la demande ».
5. **Que renvoie-t-on ?** Seulement ce que l'écran montre. Ni empreinte de mot de passe, ni note interne.
6. **Et par défaut ?** Une route ajoutée demain sans règle doit être **fermée**.

### 4. Suivre ce qui vient de dehors jusqu'à l'endroit où c'est interprété

| Arrive dans | Risque | Parade |
|---|---|---|
| Requête SQL | Commande cachée dans une valeur | Paramètres, jamais de texte collé |
| Page HTML | Script d'un autre exécuté | Échappement du framework, pas d'injection brute |
| Chemin de fichier | Sortie du dossier prévu | Nom généré par nous |
| Adresse appelée par le serveur | Accès au réseau interne | Liste d'hôtes autorisés |
| Consigne d'un agent | Un courriel lui donne des ordres | Le texte reçu est une donnée. Les actions passent par des outils limités et un accord humain |
| Fichier déposé | Type, taille, contenu trompeurs | Vérifier sur le serveur, stocker hors du site, servir par un lien à durée courte |

### 5. Vérifier les clés et les sessions

Aucun secret dans le code, les journaux ou le fichier envoyé au navigateur. Lien de mot de passe utilisable une fois. Appels entre services : **signature vérifiée**, et le même message reçu deux fois n'agit qu'une fois.

### 6. Limiter et tracer

Un plafond sur la connexion, les codes et tout ce qui coûte. Journal des **refus**, sans données sensibles : une rafale de refus est souvent le premier signe.

### 7. Prouver

Deux comptes d'essai, dans son propre environnement, avec des données inventées. B demande l'objet de A : on attend un refus. **Le test reste dans le projet**, sinon la faille reviendra. Jamais avec le dossier d'une vraie personne.

### 8. Classer et rendre

Qui peut le faire (n'importe qui, un client, un employé), ce qu'il obtient, sur combien de personnes. Rendre : la matrice, les constats (*scénario en deux phrases, ligne, correction, test*), ce que l'on n'a **pas** regardé, et ce qui bloque l'ouverture.

## Exemples

### Réussi : le champ en trop

> `PATCH /profil` recopie tout le corps de la demande dans la table. L'écran n'envoie que le nom et la photo.
> Scénario : un client ajoute `"role": "admin"` à la demande. Il devient administrateur.
> Correction : liste des champs acceptés, `nom` et `photo`. Test : envoyer `role`, relire, constater `client`.

L'écran était juste. La route acceptait plus que l'écran.

### Réussi : le paiement que personne n'a signé

> `POST /paiement-confirme` est appelée par la banque. Rien ne vérifie qui appelle.
> Scénario : n'importe qui envoie le numéro d'une commande et reçoit la marchandise sans payer.
> Correction : vérifier la signature du message avec la clé partagée, refuser au-delà de cinq minutes, ignorer un identifiant déjà traité.

La route n'apparaissait dans aucun menu. Elle était pourtant ouverte à tous.

### Contre-exemple : la liste de technologies

> « L'application utilise HTTPS, des jetons signés et un ORM. Elle est donc sécurisée. Recommandation : ajouter un pare-feu applicatif. »

Aucune action examinée, aucun rôle, aucune ligne. Un jeton prouve qui parle, pas ce qu'il a le droit de voir.

## Limites et modes d'échec

- La lecture du code ne montre ni le réglage du stockage, ni le réseau, ni les droits de l'hébergeur : les demander.
- Celui qui a écrit la fonction voit ce qu'il voulait faire. Faire relire la matrice par quelqu'un d'autre.
- Un constat sans scénario fait perdre du temps à tous. L'écrire, ou le ranger en question.
- Si une faille était déjà ouverte à des tiers, corriger ne suffit pas : chercher dans les journaux si elle a servi, et appliquer `data-breach-first-day`.
