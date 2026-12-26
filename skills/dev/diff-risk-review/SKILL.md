---
name: diff-risk-review
description: Relit un diff dans l'ordre du risque et non des fichiers. Repère ce que le changement peut casser hors du diff, cherche les lignes absentes, et rend peu de remarques, chacune avec un scénario d'échec concret. Utiliser quand on demande une revue de code, l'avis sur une branche ou une pull request, ou si « on peut fusionner ». Ne pas utiliser pour la sécurité d'une fonction entière (voir security-boundary-review), une revue d'architecture sans diff, ou du style qu'un linter sait vérifier.
metadata:
  domain: dev
  version: "1.0"
---

# Revue par le risque

Une revue sert à répondre à une question : *qu'est-ce qui casse si on fusionne, et pour qui ?* Vingt remarques de style cachent la réponse. Trois remarques prouvées la donnent.

## Quand l'activer

- « Tu peux relire ? », « on fusionne ? », diff collé ou branche nommée.
- Avant sa propre fusion, à froid.

## Quand ne pas l'activer

- Savoir qui peut lire ou faire quoi dans toute une fonction : `security-boundary-review`. Conformité : autre métier.
- Le diff n'existe pas encore : discuter de la conception.
- Formatage, ordre des imports : l'outil le fait, ne pas le commenter.

## Procédure

### 1. Comprendre l'intention

Une phrase : ce que l'utilisateur pourra faire après. Si le diff fait **deux choses**, le dire en premier et proposer de séparer : une réorganisation mêlée à un changement de comportement ne se relit pas.

### 2. Classer les fichiers par rayon d'impact

Lire dans cet ordre, et s'arrêter plus longtemps en haut.

1. **Irréversible** : migrations, suppression de données, argent, messages envoyés.
2. **Frontière** : autorisations, entrées utilisateur, API publique, format enregistré.
3. **Partagé** : fonction appelée d'ailleurs, valeur par défaut, configuration, dépendance.
4. **Local** : écran, texte, test.

Un diff de 900 lignes a souvent 40 lignes de rang 1 ou 2. Y passer la moitié du temps.

### 3. Sortir du diff

Pour chaque signature, valeur par défaut ou format modifié, **chercher les appelants**. C'est là que se trouvent les régressions : le diff montre ce qui a changé, pas ce qui comptait dessus.

Sans accès au dépôt, écrire « non vérifié : appelants de `X` » au lieu de supposer.

### 4. Chercher les lignes absentes

| Le diff contient | Chercher ce qui manque |
|---|---|
| Une nouvelle route | Le contrôle que l'objet appartient bien à **cet** utilisateur |
| Un nouvel état ou une valeur d'énumération | Les endroits qui énumèrent les anciens |
| Une écriture | Ce qui se passe à la deuxième exécution |
| Deux écritures | Ce qui reste si la seconde échoue |
| Un appel réseau | Délai maximal, erreur, réponse vide |
| Une lecture puis une écriture | Deux requêtes en même temps |
| Une correction de bug | Un test qui échoue **sans** la correction |

### 5. Prouver chaque remarque

Écrire le scénario : *entrée ou état précis → résultat faux*. Si on n'y arrive pas, il y a trois issues :

- le vérifier (lire l'appelant, exécuter) ;
- le poser comme **question**, sans le faire passer pour un défaut ;
- le jeter.

### 6. Trier

- **Bloquant** : perte ou fuite de données, montant faux, accès indu, panne, régression certaine.
- **À corriger** : défaut réel, contournable, suivi par un ticket daté si l'on fusionne.
- **Question** : l'intention n'est pas claire.

Au-delà de sept remarques, garder les plus graves et dire qu'il y en a d'autres du même genre. Les préférences personnelles ne sont pas des remarques.

### 7. Rendre

Le verdict d'abord : *fusionner*, *fusionner après correction de…*, ou *ne pas fusionner*. Puis les remarques : `fichier:ligne`, scénario, correction la plus petite. Puis **ce qui n'a pas été vérifié**. Si rien n'est trouvé, le dire en une ligne ; ne pas inventer une remarque pour paraître utile.

## Exemples

### Réussi : la ligne absente

> **Ne pas fusionner.** `routes/invoices.ts:41` — la facture est lue par son `id`, sans filtrer sur l'entreprise. Un utilisateur connecté de l'entreprise A qui ouvre `/invoices/8123` voit la facture de B. Correction : ajouter `companyId` au `where`, renvoyer 404. Les deux autres routes du fichier le font déjà.
> Non vérifié : l'export CSV, absent du diff.

Un scénario, une ligne, une correction, et la limite de la revue.

### Réussi : rien à dire

> **Fusionner.** Changement de libellés, 6 fichiers. Vérifié : aucune clé de traduction renommée, aucun test ne cherche les anciens textes.

Une revue courte et étayée vaut mieux que cinq suggestions.

### Contre-exemple : la revue décorative

> « Excellent travail ! Quelques suggestions : ajouter des commentaires, renommer `data` en `responseData`, envisager plus de tests, gérer les erreurs, penser aux performances. »

Aucun fichier, aucun scénario, aucun verdict. « Gérer les erreurs » ne dit pas laquelle ni ce qui casse. La revue peut être collée sous n'importe quel diff.

## Limites et modes d'échec

- Lire n'est pas exécuter. Un comportement de concurrence ou de performance se constate, il ne se déduit pas toujours.
- Un diff au-delà de 600 lignes utiles ne se relit pas bien d'un trait : demander un découpage, ou annoncer ce qui a été survolé.
- Les faux positifs coûtent cher : après trois fausses alertes, l'équipe ne lit plus. En cas de doute, une question.
- Risque de complaisance sur son propre code : relire à partir du scénario utilisateur, pas de ses souvenirs.
