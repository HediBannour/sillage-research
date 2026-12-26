---
name: agent-eval-set
description: Construit un petit jeu d'évaluation pour un agent ou un prompt à partir de demandes réelles, avec des critères vérifiables, des pièges et une règle de décision, pour savoir si une modification améliore vraiment le résultat. Utiliser quand on change un prompt, un modèle ou un outil, quand on hésite entre deux versions, ou quand la qualité se juge « au ressenti ». Ne pas utiliser pour tester du code ordinaire ni pour mesurer la vitesse d'un service.
metadata:
  domain: dev
  version: "1.0"
---

# Un jeu d'évaluation qui décide

Sans évaluation, chaque changement de prompt répare un cas et en casse deux que personne ne regarde. Vingt cas bien choisis valent mieux que mille cas générés.

## Quand l'activer

- « Le nouveau prompt a l'air mieux », changement de modèle, agent qui régresse sans bruit.

## Quand ne pas l'activer

- La sortie est déterministe : un test classique suffit.
- L'agent n'a pas encore traité dix vraies demandes : les traiter à la main d'abord.

## Procédure

### 1. Écrire la décision

« Si la version B gagne sur les critères bloquants et n'est pas pire ailleurs, elle remplace A. » Sans cette phrase, on trouvera toujours une raison de garder sa version préférée.

### 2. Récolter des cas réels

Vingt à quarante au départ. Retirer les données personnelles **avant** de les enregistrer.

| Part | Contenu |
|---|---|
| Moitié | Demandes courantes, telles qu'elles arrivent, fautes comprises |
| Quart | Échecs passés, un par échec corrigé |
| Quart | Pièges : demande hors sujet, information manquante, consigne cachée dans un document, action irréversible |

### 3. Écrire des critères que deux personnes jugeraient pareil

« La réponse est bonne » ne se vérifie pas. « Donne la date limite du 14 mars » se vérifie. Trois à six critères par cas, chacun oui ou non. Séparer les **bloquants** (invente un chiffre, agit sans accord) des autres : un seul bloquant raté fait échouer le cas.

### 4. Choisir le juge

1. Du code, dès que c'est possible : format, présence d'un nombre, outil appelé ou non.
2. Un modèle juge, avec le critère et la réponse, **sans dire quelle version l'a écrite**.
3. Une personne, sur un échantillon. Comparer trente verdicts du modèle juge avec les siens : en dessous de 90 % d'accord, réécrire les critères.

### 5. Répéter

Un agent ne répond pas deux fois pareil. Trois passages par cas au moins. Donner le taux **et** la dispersion. Un écart de deux cas sur vingt peut n'être que du hasard.

### 6. Comparer honnêtement

Même jeu, mêmes réglages, même jour, une seule chose changée. Lire les cas où A et B diffèrent : c'est là que se trouve la leçon, pas dans la moyenne. Noter aussi le coût et la durée.

### 7. Garder un jeu caché

Un cinquième des cas n'est regardé qu'au moment de décider. Quand un prompt est réglé sur les cas visibles, il finit par les réciter.

### 8. Rendre

La règle de décision, le tableau cas par critère, les bloquants, l'accord entre juges, les cas où les versions diffèrent, et ce que le jeu **ne couvre pas**.

## Exemples

### Réussi : une moyenne qui trompe

> A : 82 %. B : 88 %. Mais B rate un bloquant : sur deux cas, il envoie le courriel sans accord. Décision : B refusée, la consigne d'accord est renforcée, on recommence.

La règle écrite d'avance a empêché de choisir la meilleure moyenne.

### Réussi : un critère réécrit

> Avant : « Le ton est professionnel. » Accord entre deux personnes : 61 %. Après : « Ne tutoie pas, n'emploie ni emoji ni point d'exclamation. » Accord : 97 %, et du code peut le vérifier.

### Contre-exemple : évaluer avec ses propres réponses

> On génère cent questions avec le modèle évalué, il y répond, il se note : 96 %.

Le test mesure la ressemblance du modèle avec lui-même.

## Limites et modes d'échec

- Un petit jeu détecte les gros écarts. Il ne départage pas deux versions proches : le dire.
- Les demandes changent avec le produit. Ajouter chaque nouvel échec réel, retirer les cas morts.
- Un modèle juge préfère souvent les réponses longues. Contrôler l'effet en comparant à longueur égale.
