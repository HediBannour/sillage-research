---
name: dense-screen-hierarchy
description: Remet de la hiérarchie dans un écran chargé (tableau de bord, fiche client, réglages) en partant des décisions prises devant lui, puis en classant, regroupant et retirant, avec un test de lecture en cinq secondes. Utiliser quand un écran est jugé confus, quand tout a la même taille, ou quand on ajoute une dixième carte. Ne pas utiliser pour une page de vente ni pour choisir les indicateurs eux-mêmes.
metadata:
  domain: design
  version: "1.0"
---

# Un écran dense qui se lit

Dense n'est pas confus. Un tableau de départs affiche cent informations, et chacun y trouve son train en trois secondes. L'écran confus est celui où tout parle aussi fort.

## Quand l'activer

- « C'est trop chargé », « on ne voit pas l'essentiel », douze cartes identiques.

## Quand ne pas l'activer

- Personne ne sait ce que les chiffres veulent dire : `metric-contract`.
- Page d'accueil ou de vente : `landing-proof-page`.

## Procédure

### 1. Trouver les décisions

Qui ouvre cet écran, quand, et **que fait-il ensuite** ? Trois décisions au plus. Écrire chacune : « Le matin, savoir quel chantier appeler. » Un élément qui n'en sert aucune descend ou sort.

### 2. Classer en trois rangs

| Rang | Combien | Traitement |
|---|---|---|
| 1. Ce qui décide | 1 à 3 | Grand, en haut à gauche, contraste fort |
| 2. Ce qui explique | 4 à 8 | Taille normale, proche de ce qu'il explique |
| 3. Ce qui se consulte | Le reste | Replié, sur une autre page, ou en petit |

Si tout est au rang 1, demander : « S'il n'en restait qu'un ? »

### 3. Regrouper par proximité

Une **distance** sépare mieux qu'un cadre. Espace dans un groupe : une unité. Entre deux groupes : trois. Retirer ensuite les cadres devenus inutiles. Des cartes identiques annoncent des contenus de même importance : est-ce vrai ?

### 4. Contraster par un seul moyen à la fois

Taille, puis graisse, puis couleur. Trois tailles de texte suffisent. La couleur vive est réservée à **ce qui demande un geste** ; un écran sain est presque gris.

### 5. Aligner pour comparer

- Nombres à droite, même nombre de décimales, chiffres de largeur fixe.
- Libellés courts, une seule unité par colonne, écrite dans l'en-tête.
- Toujours une référence : 412 ne dit rien, « 412, contre 380 le mois dernier » se lit.

### 6. Garder la densité utile

Les personnes expertes préfèrent souvent **plus** de lignes à l'écran. Réduire les ornements et les marges internes avant de réduire l'information. Offrir une vue compacte si l'usage est quotidien.

### 7. Tester en cinq secondes

Montrer l'écran cinq secondes à deux personnes qui ne l'ont pas dessiné. « Qu'est-ce qui demande votre attention ? » Si la réponse n'est pas le rang 1, recommencer à l'étape 2.

### 8. Rendre

Les décisions, le classement avec ce qui descend ou sort, un schéma de l'écran, et le résultat du test ou le fait qu'il reste à faire.

## Exemples

### Réussi : douze cartes, une question

> Écran d'un chef d'atelier. Décision du matin : quelle machine arrêter. Rang 1 : la liste des trois machines hors tolérance, avec l'écart. Rang 2 : production du jour face au prévu. Les neuf autres cartes passent dans « Historique ».

L'écran répond à la question posée devant lui.

### Réussi : garder les 40 lignes

> Comptables, usage toute la journée. On retire les cadres, les icônes et la moitié des couleurs, on garde les 40 lignes. L'erreur de rapprochement est la seule chose en orange.

Moins de bruit, autant d'information.

### Contre-exemple : aérer sans choisir

> On double les marges et on agrandit les titres. Il faut maintenant défiler trois fois pour voir les mêmes douze cartes de même taille.

L'espace a remplacé la décision.

## Limites et modes d'échec

- Un écran partagé par trois métiers a trois hiérarchies. Mieux vaut trois vues qu'un compromis.
- Déplacer un repère quotidien coûte cher aux habitués : prévenir, et garder l'ancienne vue quelques semaines.
- Le test de cinq secondes mesure l'attention, pas la justesse des chiffres.
