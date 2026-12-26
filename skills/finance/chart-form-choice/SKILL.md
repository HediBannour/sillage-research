---
name: chart-form-choice
description: Choisit la forme juste pour montrer un chiffre (nombre seul, phrase, tableau, barres, ligne, nuage) à partir de la question du lecteur, puis fixe échelle, tri, repère et titre pour ne pas tromper. Utiliser quand on demande un graphique, quand un graphique est illisible, ou avant une présentation chiffrée. Ne pas utiliser pour vérifier que la donnée est juste, ni pour décorer une page.
metadata:
  domain: finance
  version: "1.0"
---

# La forme d'un chiffre

Un graphique répond à une question. S'il n'y a pas de question, il n'y a pas de graphique. Souvent, la réponse est un nombre et une phrase.

## Quand l'activer

- « Fais un graphique de ces données », un camembert à onze parts, une présentation au comité.

## Quand ne pas l'activer

- Deux équipes n'ont pas le même total : `metric-contract`.
- Il faut vérifier une requête : `query-result-audit`.

## Procédure

### 1. Écrire la question du lecteur

« Le retard augmente-t-il ? » « Quelle agence dépasse son budget ? » Une question, un graphique. Le titre sera la **réponse** : « Le retard a doublé depuis août ».

### 2. Choisir la forme

| La question porte sur | Forme | Piège |
|---|---|---|
| Une valeur | Le nombre, sa cible, l'écart | Un cadran géant pour un chiffre |
| Le temps | Ligne | Des barres pour 90 jours |
| Une comparaison entre catégories | Barres horizontales triées | L'ordre alphabétique |
| Les parts d'un tout | Une barre empilée, ou deux à quatre parts | Un camembert à onze parts |
| Un lien entre deux mesures | Nuage de points | Affirmer une cause |
| La dispersion | Points, ou boîte | La moyenne seule |
| Des valeurs exactes à consulter | Tableau | Un graphique avec 40 étiquettes |

Moins de six nombres : essayer d'abord une phrase.

### 3. Régler l'échelle

- Barres : l'axe part de **zéro**, toujours. La longueur est le message.
- Ligne : l'axe peut être resserré, si c'est écrit.
- **Jamais deux axes verticaux** : on fait se croiser les courbes où l'on veut. Deux graphiques l'un sous l'autre, ou un indice 100 au départ.
- Un mois en cours n'est pas un mois : le marquer comme partiel, ou l'exclure.

### 4. Ajouter le repère

Une cible, l'année précédente, une capacité, un événement daté. Sans repère, personne ne sait si c'est bon.

### 5. Montrer l'incertitude

Petit effectif, donnée estimée, prévision : trait différent, fourchette et note. Donner l'effectif : « 3 sur 7 agences », pas « 43 % ».

### 6. Colorer par sens

Une couleur vive pour ce dont parle le titre, le reste en gris. La même série garde sa couleur partout. Rouge et vert seuls sont illisibles pour une partie des hommes : ajouter une forme ou un mot.

### 7. Retirer

Cadre, volume, ombre, grille épaisse, légende quand on peut écrire le nom au bout de la ligne. Vérifier en noir et blanc et à la taille réelle de projection.

### 8. Rendre

La question, la forme et la raison, le titre-réponse, le graphique ou sa description exacte, la source avec sa date et son périmètre, et ce que le graphique **ne dit pas**.

## Exemples

### Réussi : une phrase à la place

> Demande : un camembert des paiements par carte (92 %) et par virement (8 %). Réponse : « Neuf paiements sur dix se font par carte. »

### Réussi : deux axes devenus un indice

> Ventes (en milliers) et visites (en millions) sur deux axes « prouvaient » un lien. En indice 100 en janvier : les visites passent à 180, les ventes à 104. Titre : « Le trafic a presque doublé, pas les ventes. »

La forme honnête a renversé la conclusion.

### Contre-exemple : la barre tronquée

> Satisfaction : 4,1 puis 4,3 sur 5, axe de 4,0 à 4,4. La seconde barre est trois fois plus haute. Titre : « Forte progression ».

L'écart réel est de 5 %, sur 31 réponses.

## Limites et modes d'échec

- Un public habitué à un format peut lire plus vite un choix « imparfait ». Respecter l'habitude si elle ne trompe pas.
- Un seul graphique ne montre pas une cause.
- Une carte géographique montre surtout où habitent les gens : ramener à la population.
