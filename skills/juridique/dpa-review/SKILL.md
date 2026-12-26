---
name: dpa-review
description: Relit un accord de sous-traitance de données personnelles (DPA) face à l'article 28 du RGPD, clause par clause avec citation, distingue ce que la loi impose de ce qui se négocie, et propose le texte de remplacement. Utiliser quand un fournisseur envoie un DPA, qu'un client demande le vôtre, ou avant de confier des données à un nouvel outil. Ne pas utiliser pour un avis juridique définitif, un contrat commercial général, un droit hors Union européenne, ou des responsables conjoints.
metadata:
  domain: juridique
  version: "1.0"
---

# Relire un accord de sous-traitance

Un DPA peut porter tous les bons titres et n'accorder presque rien : « assistance raisonnable, aux frais du client », « audit : consultation de notre site ». On relit donc **ce que chaque clause oblige à faire**, pas sa présence.

Ce skill prépare une relecture. Il ne remplace pas un avocat ou un délégué à la protection des données, et le dit dans son rendu.

## Quand l'activer

- DPA reçu d'un fournisseur, ou modèle à envoyer à ses clients.
- Nouvel outil qui recevra des données de clients ou de salariés.
- Changement de sous-traitant ultérieur annoncé.

## Quand ne pas l'activer

- Le fournisseur décide lui-même de l'usage des données : il n'est pas sous-traitant, autre régime.
- Responsables conjoints : accord de l'article 26.
- Prix, garantie, propriété intellectuelle : relecture du contrat principal.

## Procédure

### 1. Établir les faits, avant les clauses

1. **Qui est quoi ?** Responsable, sous-traitant, dans quel sens signe-t-on ?
2. Quelles données, de qui, combien ? Données sensibles (santé, opinions, biométrie) ou enfants ?
3. Où vont-elles, **accès à distance compris** ?
4. Que se passe-t-il si le fournisseur s'arrête demain ?

Le risque fixe l'exigence : un outil de sondage interne et un logiciel de paie n'appellent pas la même négociation. Fait inconnu : l'écrire, ne pas supposer.

### 2. Lire avec la grille

`references/article-28.md` contient les mentions obligatoires, ce qui les vide de leur sens, et un texte de remplacement. Pour chaque ligne : **citation exacte et numéro de clause**, puis un état.

| État | Sens |
|---|---|
| Conforme | L'obligation existe et peut être exercée |
| Creux | Le titre est là, l'obligation est vidée |
| Absent | Rien trouvé, **annexes et documents liés compris** |
| Contraire | La clause dit l'inverse |

Une clause introuvable se cherche aussi dans les annexes, les liens et les conditions générales. Un document lié qui n'a pas été fourni est « non lu », pas « absent ».

### 3. Séparer trois niveaux

- **Obligatoire** : l'article 28 l'exige. Pas de signature sans cela.
- **À négocier** : la loi laisse du champ (délai de notification, coût des audits, plafond de responsabilité). Donner la position souhaitée, l'acceptable, la limite.
- **Confort** : à laisser tomber si cela bloque.

Ne pas présenter une préférence comme une obligation : le fournisseur le saura, et le reste perdra son poids.

### 4. Regarder les cinq endroits où cela casse

1. **Sous-traitants ultérieurs** : autorisation générale sans préavis ni droit d'opposition utile. Que se passe-t-il si l'on s'oppose ?
2. **Transferts hors Union** : pays, mécanisme (décision d'adéquation, clauses types de 2021), analyse d'impact du transfert.
3. **Violation** : « dans les meilleurs délais » est le mot de la loi, mais **vous** avez 72 heures dès que vous en avez connaissance. Demander 24 à 48 heures et le contenu de l'alerte.
4. **Fin du contrat** : qui choisit entre rendre et effacer ? Sous quel délai, sauvegardes comprises ? Preuve ?
5. **Réemploi** : « améliorer nos services », « données agrégées », « entraîner nos modèles ». Le fournisseur devient alors responsable de cet usage.

### 5. Proposer le texte

Pour chaque point obligatoire ou à négocier : la phrase de remplacement **la plus courte**, prête à coller, et une phrase d'explication adressée au fournisseur, sans jargon ni menace.

### 6. Rendre

1. Recommandation : *signer*, *signer après correction de…*, *ne pas signer*.
2. Faits établis et faits manquants.
3. Tableau : exigence, clause citée, état, niveau, proposition.
4. Trois points à faire trancher par une personne compétente.
5. Mention : relecture préparatoire, texte vérifié à telle date.

## Exemples

### Réussi : la clause creuse

> **Audit — art. 28(3)(h) — CREUX — obligatoire.**
> Clause 9.2 : « Le Client peut consulter les certifications publiées sur le site du Prestataire. »
> Consulter un site ne permet ni inspection ni auditeur mandaté.
> Proposé : « Le Prestataire met à disposition les informations nécessaires pour démontrer le respect de ses obligations, permet la réalisation d'audits, y compris des inspections, par le Client ou un auditeur qu'il mandate, et y contribue, une fois par an avec 30 jours de préavis, et à tout moment après une violation. »
> Au fournisseur : « Votre rapport annuel nous suffira en général ; nous avons besoin de garder la possibilité prévue par la loi. »

Citation, raison, texte, et une phrase qui facilite l'accord.

### Réussi : ne pas surjouer

> **Délai de violation : « sans retard injustifié ».** Conforme à l'article 33(2). **Niveau : à négocier**, pas obligatoire. Souhaité 24 h, acceptable 48 h, limite 72 h. Outil de sondage sans donnée sensible : ne pas bloquer la signature pour cela.

La distinction protège la crédibilité des vraies exigences.

### Contre-exemple : la case cochée

> « Le DPA couvre la confidentialité ✅, la sécurité ✅, les sous-traitants ✅, les audits ✅ et la suppression ✅. Il est conforme au RGPD, vous pouvez signer. »

Les titres ont été lus, pas les obligations. Aucune citation ne permet de vérifier, et « conforme » est une conclusion juridique que l'outil n'a pas à rendre.

## Limites et modes d'échec

- Le texte signé ne dit pas ce que le fournisseur fait. Vérifier aussi la liste réelle des sous-traitants et les mesures de sécurité.
- Les décisions d'adéquation et les clauses types évoluent, parfois brutalement : **vérifier leur validité le jour même** sur le site de la Commission ou de l'autorité.
- Un modèle peut attribuer une clause à un mauvais numéro. Rechercher chaque citation dans le document avant d'envoyer.
- Certaines données exigent davantage : hébergement de santé, paie, secteur public, mineurs.
- Le document est confidentiel : ne pas le déposer dans un outil dont on n'a pas soi-même le DPA.
