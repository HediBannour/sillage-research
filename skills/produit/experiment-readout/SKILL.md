---
name: experiment-readout
description: Lit un test A/B dans le bon ordre (validité, puis écart et incertitude, puis utilité, puis décision) avec un script qui contrôle la répartition et donne l'intervalle. Empêche de confondre « non significatif » et « aucun effet ». Utiliser quand un test est terminé, qu'on demande s'il est significatif, quel variant garder, ou combien de temps tester. Ne pas utiliser sans tirage au sort (avant/après, zones choisies), pour plus de deux groupes sans correction, ni pour un revenu moyen très dispersé.
metadata:
  domain: produit
  version: "1.0"
---

# Lire une expérience

La question « est-ce significatif ? » arrive trop tôt. D'abord : **le test est-il valide ?** Ensuite : de combien, avec quelle incertitude ? Enfin : est-ce que cela vaut la peine ? Un résultat non significatif ne dit pas « pas d'effet », il dit souvent « on n'a pas assez regardé ».

## Quand l'activer

- Résultats d'un test à lire, décision à prendre.
- « On arrête ? C'est à 94 %. »
- Avant un test : durée, effectif.

## Quand ne pas l'activer

- Pas de tirage au sort : comparaison avant/après, autres biais, autre méthode.
- Trois variants ou plus, dix indicateurs : le script ne corrige pas les comparaisons multiples.
- Revenu par visiteur : quelques gros achats dominent, il faut un rééchantillonnage.

## Procédure

### 1. Retrouver le plan

Écrit **avant** : hypothèse, un seul indicateur principal, garde-fous, plus petit écart utile, durée. S'il n'existe pas, le dire en tête ; le résultat devient une piste.

Plus petit écart utile : *à partir de quel gain paierait-on le coût de garder ce changement ?*

**Le test n'a pas commencé** : calculer l'effectif avant de promettre une durée.

```bash
node scripts/readout.mjs --plan 0.034 --min 0.005 --per-week 12000
```

Ici, 22 100 personnes par groupe, soit quatre semaines. Diviser l'écart utile par deux multiplie l'effectif par quatre. Au-delà de huit semaines, renoncer au test : changement plus fort, étape plus fréquente de l'entonnoir, ou observation de personnes.

### 2. Vérifier la validité

1. **Répartition** : le script compare les effectifs au partage prévu. Une anomalie annule tout, même si le résultat plaît. Causes fréquentes : redirection plus lente, robots, exclusion après affectation.
2. **Unité** : on tire au sort et on compte la même chose, une personne et non une visite.
3. **Durée** : semaines entières, au moins une, plutôt deux.
4. **Arrêt** : décidé d'avance ? S'arrêter dès que c'est « vert » multiplie les faux gagnants.

### 3. Calculer

```bash
node scripts/readout.mjs --a 410/12000 --b 470/12000 --min 0.005
```

`réussites/effectif` pour chaque groupe, `--split` si le partage n'est pas moitié-moitié, `--min` en points absolus.

### 4. Lire l'intervalle, pas la valeur p

| Verdict | Ce que l'on peut dire | Décision habituelle |
|---|---|---|
| Invalide | Rien | Chercher la cause, relancer |
| Mieux | Gain entre *x* et *y* | Garder |
| Mieux, taille incertaine | Gain probable, peut-être trop petit | Garder si c'est gratuit à maintenir |
| Incertain | Gain ou perte, on ne sait pas | Prolonger **si prévu**, sinon choisir le plus simple |
| Pas d'effet utile | S'il y a un effet, il est négligeable | Retirer, passer à autre chose |
| Moins bien | Perte | Retirer, comprendre |

Toujours écrire l'écart en points **et** en nombre par mois, avec le trafic d'un mois et non celui du test : « +0,5 point, soit 250 commandes pour 50 000 personnes par mois ».

### 5. Contrôler les garde-fous

Remboursements, erreurs, désabonnements, vitesse. Un gain qui déplace le problème un mois plus loin n'en est pas un.

### 6. Résister aux segments

« Ça marche sur mobile ! » Dix segments au seuil de 5 % donnent quatre fois sur dix au moins un écart « significatif » dû au hasard. Un segment non prévu devient **l'hypothèse du test suivant**, jamais une conclusion.

### 7. Rendre

Une ligne de décision. Puis : validité, écart et intervalle, équivalent mensuel, garde-fous, ce que le test ne pouvait pas voir, ce qui ferait changer d'avis.

## Exemples

### Réussi : gagner sans crier

> **Garder B.** Répartition conforme, 14 jours pleins, arrêt prévu.
> Commandes : 3,42 % → 3,92 %, soit +0,50 point, **entre +0,02 et +0,98**. Pour 50 000 personnes par mois : de 10 à 490 commandes de plus, 250 au milieu.
> Le minimum utile était de 0,5 point : non garanti. Gardé parce que B ne coûte rien à maintenir. Remboursements stables.

La fourchette est montrée jusque dans les commandes, et la raison de garder est dite.

### Réussi : refuser un beau résultat

> B gagne 0,79 point avec p < 0,001. **Non lu** : 50 121 personnes contre 48 012 pour un partage égal : le hasard ne fait pas cela une fois sur un million. La page B, plus lente, perd des visiteurs avant le comptage ; ceux qui restent sont les plus motivés. Compter côté serveur, puis relancer.

Le meilleur chiffre du mois est écarté pour une bonne raison.

### Contre-exemple : le presque significatif

> « B atteint 4,5 % contre 4,0 %, soit **+12,5 %** ! La significativité est de 42 %, donc encore un peu juste, mais la tendance est très encourageante. Sur mobile, c'est +31 %. Je recommande de déployer B. »

45 conversions contre 40 : l'intervalle va de −1,3 à +2,3 points. Le pourcentage relatif gonfle cinq commandes, et le segment a été trouvé après coup.

## Limites et modes d'échec

- L'intervalle suppose des personnes indépendantes. Un tirage par école, équipe ou ville exige une autre analyse.
- Regarder chaque jour et s'arrêter au premier résultat favorable invalide l'intervalle. Utiliser une méthode séquentielle si l'on doit surveiller.
- Un effet de nouveauté s'use : revérifier après un mois pour un changement très visible.
- Un test répond à la question posée. Il ne dit pas si l'indicateur choisi est le bon.
