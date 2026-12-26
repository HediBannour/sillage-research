---
name: decision-spec
description: Écrit une spécification courte qui prend les décisions difficiles au lieu de décrire des écrans. Pose le problème et sa preuve, tranche les cas limites, écrit ce qu'on ne fait pas et le chiffre qui fera garder ou retirer. Utiliser quand on demande une spec, un PRD, un cadrage, ou quand une équipe commence à coder sans accord sur le comportement. Ne pas utiliser pour une correction évidente, une architecture technique, ou un appel d'offres.
metadata:
  domain: produit
  version: "1.0"
---

# Spécification de décisions

Une spécification est réussie quand la personne qui code **n'a plus de question dont la réponse coûte cher à changer**. Les écrans se devinent ; ce qui arrive quand deux personnes modifient le même objet, non.

## Quand l'activer

- « Écris la spec / le PRD de… », idée à transformer en travail.
- Une équipe revient sans cesse avec « et si… ? ».

## Quand ne pas l'activer

- Correction ou retouche dont le résultat est évident : un ticket de trois lignes.
- Le problème n'est pas établi : recherche d'abord (`switch-interview`, `feedback-synthesis`).
- Choix technique interne : note d'architecture.

## Procédure

### 1. Écrire le problème sans la solution

Qui, dans quelle situation, que se passe-t-il aujourd'hui, que cela coûte-t-il, **d'où le sait-on**. Interdit : le nom de la fonction. « Les utilisateurs n'ont pas de tableau de bord » est une solution déguisée.

Aucune preuve : écrire « hypothèse », et proposer la vérification la moins chère **avant** la suite.

### 2. Chercher les décisions

Passer la fonction au crible de ces questions. Ne garder que celles dont la réponse n'est pas évidente.

- **Existant :** que deviennent les données et les comptes déjà là ?
- **Droits :** qui voit, qui modifie, qui perd l'accès et quand ?
- **Deux à la fois :** deux personnes, deux onglets, deux clics ?
- **Vide, énorme, faux :** zéro élément, dix mille, un fichier illisible ?
- **Retour en arrière :** que peut-on annuler, jusqu'à quand ?
- **Argent :** que se passe-t-il en cours de mois, en cas d'échec de paiement ?
- **Le dehors :** un fournisseur est en panne, un courriel rebondit ?
- **Suppression :** que garde-t-on, combien de temps, pourquoi ?

### 3. Trancher

Pour chaque décision : l'option retenue, **la raison**, l'option rejetée, et *réversible ou non*.

- Réversible à faible coût → décider maintenant, sans réunion.
- Difficile à défaire (données, prix, promesse publique) → nommer qui décide et pour quand.

« À définir » n'est pas une décision. S'il en reste une, elle porte un nom et une date.

### 4. Couper

Première version = le plus petit ensemble qui résout le problème pour **un** segment, du début à la fin. Écrire ce qu'on ne fait pas, avec la raison : c'est la section que l'équipe relira.

Test : enlever chaque élément. Si le problème reste résolu, il sort.

### 5. Écrire le comportement par exemples

Trois à huit scénarios, avec de vraies valeurs : *situation → geste → résultat visible*. Au moins un échec. Pas de « le système doit gérer les erreurs ».

### 6. Dire comment on saura

Un indicateur du **problème**, pas de l'usage de la fonction ; son niveau actuel ; le niveau et la date qui font garder ; ce qui fait **retirer**. Un garde-fou : ce qui ne doit pas se dégrader.

### 7. Rendre

Deux pages au plus : problème et preuve, hors périmètre, décisions, scénarios, mesure, questions ouvertes avec nom et date. Puis, en une ligne, la décision la plus fragile.

## Exemples

### Réussi : la décision que personne ne posait

> **Partage de dossier avec un comptable externe.**
> *Décision 3 — le salarié qui a invité le comptable quitte l'entreprise.* L'accès reste, transféré à l'administrateur, qui est prévenu. Rejeté : le couper, car une clôture en cours serait bloquée (3 cas sur 14 tickets). Réversible : oui.
> *Pas dans cette version :* droits par document. Aucun des 14 ne le demande.
> *Garder si* les envois par capture d'écran passent de 9 comptes sur 41 à moins de 3 d'ici le 30 avril. *Retirer si* moins de 5 invitations acceptées.

La décision pénible est prise, justifiée par des cas, et la fin est prévue.

### Réussi : arrêter avant d'écrire

> Demande : spec d'un module de messagerie interne. Problème écrit : « les équipes ne se répondent pas ». Preuve : une remarque en réunion. **Spec non écrite.** Vérification proposée : lire 30 échanges de la semaine dernière et compter les questions restées sans réponse.

Une heure de lecture avant six semaines de code.

### Contre-exemple : le PRD de décoration

> « Vision : devenir la référence de la collaboration. Personas : Marie, 34 ans, dynamique. Exigences : interface intuitive, performances optimales, gestion des erreurs. Mesure du succès : augmenter l'engagement. »

Aucune décision. « Marie » est inventée. « Gestion des erreurs » renvoie le travail à la personne qui code, qui décidera seule un vendredi soir.

## Limites et modes d'échec

- La spécification est un accord, pas une prophétie : la corriger quand la construction apprend quelque chose, avec la date.
- Trop de décisions prises d'avance figent l'équipe. Laisser ouvert ce qui est réversible et local.
- Un modèle remplit volontiers les trous avec des règles plausibles. Marquer **supposé** tout ce qui ne vient pas de la demande.
- Droit, paie, santé, sécurité : la règle vient d'un texte ou d'une personne compétente, pas de cette méthode.
