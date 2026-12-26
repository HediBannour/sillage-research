---
name: campaign-postmortem
description: Analyse une campagne terminée pour en tirer une décision, en séparant ce qu'elle a causé de ce qui serait arrivé sans elle. Reconstruit l'entonnoir, isole l'étape qui a cassé, teste les explications concurrentes, finit par garder, changer ou arrêter. Utiliser après une campagne, un lancement, un envoi, ou quand on demande « est-ce que ça a marché ». Ne pas utiliser pendant la campagne pour des réglages quotidiens, ni pour un test A/B contrôlé (voir experiment-readout).
metadata:
  domain: marketing
  version: "1.0"
---

# Bilan de campagne

Un bilan utile change une décision. Celui qui énumère des impressions pour finir par « résultats encourageants » n'en change aucune. La question n'est pas « combien ? » mais « **combien de plus que sans elle, et que fait-on maintenant ?** »

## Quand l'activer

- Campagne, lancement, salon, série de courriels terminés.
- « Est-ce que ça valait le coup ? », « on recommence ? »

## Quand ne pas l'activer

- La campagne tourne encore : attendre le délai normal d'achat, sinon on conclut sur les clients pressés.
- Test avec groupe témoin : lire l'expérience elle-même.

## Procédure

### 1. Retrouver ce qui était attendu

Objectif, chiffre et date **écrits avant** le lancement. S'il n'y en avait pas, l'écrire en tête du bilan, et ne pas en inventer un après coup : comparer à la période précédente et à l'usage suivant du même argent.

### 2. Reconstruire l'entonnoir

De la dépense à l'encaissement, sans sauter d'étape, avec nombre **et** taux :

`vus → cliqués → arrivés sur la page → commencés → payés → encore là à 30 jours`

Prendre les ventes dans la caisse ou la base, pas dans l'outil publicitaire, qui s'attribue volontiers celles des autres. Noter l'écart entre les deux.

### 3. Trouver la première étape anormale

Comparer chaque taux à la **propre** référence de l'entreprise. La première étape qui décroche est la seule à expliquer : tout ce qui suit en hérite.

Mêler nouveaux clients et clients existants masque presque toujours le problème. Séparer d'emblée.

### 4. Estimer ce qui serait arrivé sans elle

Du plus solide au plus fragile :

1. zone ou groupe non exposé, comparable ;
2. mêmes semaines l'an dernier, corrigées de la tendance ;
3. question posée à l'achat : « comment nous avez-vous connus ? » ;
4. attribution de la plateforme seule : **borne haute**, jamais un résultat.

Donner une fourchette. « Entre 12 et 31 clients en plus » est honnête ; « 43 conversions » ne l'est pas.

### 5. Mettre trois explications en concurrence

Pour l'étape anormale, écrire au moins trois causes de nature différente (public, message, page, prix, saison, panne, suivi). Pour chacune : ce qu'on **devrait voir** si elle était vraie, et ce qu'on voit. Barrer. Il peut en rester deux : le dire, et nommer le test qui trancherait.

### 6. Calculer sur la marge

`(clients supplémentaires × marge par client) − coût complet`

Coût complet : média, création, outils, **temps passé**. Le chiffre d'affaires n'est pas un gain.

### 7. Décider

- **Refaire** : rentable même au bas de la fourchette.
- **Changer une chose** : une étape cassée, cause probable. Recalculer ce que l'étape réparée aurait donné, puis **tester petit** avant de remettre le budget entier.
- **Arrêter** : perdant même au haut de la fourchette, et aucune étape cassée à réparer.

Une seule décision, un responsable, une date, et **ce qui ferait changer d'avis**.

### 8. Rendre

Une page : la décision en première ligne, l'entonnoir, la fourchette, la cause retenue et celles écartées, ce que le bilan ne sait pas.

## Exemples

### Réussi : la page avait cassé

> **Changer une chose : réparer le formulaire sur mobile, puis tester avec 600 €. Pas de relance entière avant.**
> 6 200 € dépensés, 41 clients selon la plateforme, **29 en caisse**, dont 11 déjà clients : 18 nouveaux, dont 10 sur mobile.
> Première étape anormale : arrivée → début, 9 % sur mobile contre 24 % d'habitude ; ordinateur normal.
> Écarté : message (clic normal), saison (ordinateur stable), prix (vu après). Retenu : clavier qui cachait le bouton depuis le 3 mars.
> Résultat : 9 à 18 clients de plus que sans elle, à 150 € de marge, soit une perte de 3 500 à 4 850 €. Il en fallait 42 pour couvrir.
> Avec un mobile en ordre, environ 35 : mieux, pas encore rentable. D'où le petit test. Changerait la décision : un mobile toujours sous 18 %, ou plus de 150 € dépensés par nouveau client.

Chiffres de caisse, cause isolée, et la réparation est chiffrée avant d'être promise.

### Réussi : on ne sait pas

> Salon professionnel, 14 000 €, 60 contacts, cycle de vente de 5 mois. **Trop tôt pour conclure.** Contrôle le 15 juin : il faut 3 signatures pour couvrir le coût. D'ici là, ne pas réserver l'an prochain ; l'option de réservation court jusqu'au 30 juin.

Savoir quand on saura, et ce qu'on ne fait pas en attendant.

### Contre-exemple : le bilan qui rassure

> « Belle visibilité avec 1,2 million d'impressions (+38 %) et un excellent engagement. ROAS de 4,2. Quelques pistes d'optimisation : affiner le ciblage, tester de nouvelles créations, améliorer la page. »

Aucune décision. Le ROAS vient de la plateforme et compte des clients existants. Les pistes sont vraies pour toute campagne passée et future.

## Limites et modes d'échec

- Petits nombres : à moins de 30 ventes, la fourchette est large. Ne pas la cacher derrière une décimale.
- Une campagne de notoriété agit lentement ; la juger aux ventes du mois la condamne, ne pas la juger la protège à tort. Fixer un indicateur avant.
- Une seule cause est rare. Garder la plus forte, citer la suivante.
- Le bilan écrit par ceux qui ont mené la campagne penche. Faire relire la fourchette par quelqu'un d'autre.
