---
name: constrained-palette
description: Construit une palette d'interface courte où chaque couleur a un emploi, puis la prouve par le calcul (contraste WCAG sur chaque fond, séparation des séries pour les daltoniens, jour et nuit). Utiliser quand il faut choisir ou réduire des couleurs, créer un mode nuit, corriger des contrastes, colorer des graphiques. Ne pas utiliser pour l'étalonnage photo, l'impression en tons directs, ou choisir une couleur de marque seule.
metadata:
  domain: design
  version: "1.0"
---

# Palette sous contrainte

Une palette n'est pas une liste de belles couleurs, c'est une liste d'**emplois**. La couleur vient en dernier, et un script la vérifie : personne ne voit à l'œil qu'un texte est à 4,3:1 ou que deux courbes se confondent pour un homme sur douze.

## Quand l'activer

- Démarrer un système de couleurs, ou en réduire un qui a grossi.
- Ajouter le mode nuit à une interface existante.
- Colorer les séries d'un graphique.
- « On n'arrive pas à lire », « tout se ressemble », « il y a trop de couleurs ».

## Quand ne pas l'activer

- Choisir la couleur d'une marque : c'est une décision d'identité. La méthode l'accueille ensuite comme contrainte.
- Impression, photo, vidéo : autres espaces, autres contrôles.

## Procédure

### 1. Compter les emplois avant les couleurs

| Emploi | Nombre | Règle |
|---|---|---|
| Fond | 2 ou 3 | Page, panneau, creux. Écart de clarté visible sans bordure |
| Encre | 2 ou 3 | Principale, secondaire, et au plus une tertiaire encore lisible |
| Trait | 2 | Décoratif ; et limite d'un champ, qui doit atteindre 3:1 |
| Accent | 1 | **Une seule fonction, nommée** : agir, ou signaler la sélection |
| État | 3 | Bon, à surveiller, mauvais. Jamais seuls : un mot ou une forme les double |
| Série | 3 à 5 | Ordre fixe. Au-delà, regrouper ou séparer en petits graphiques |

Une couleur sans emploi sort de la palette. Deux couleurs pour le même emploi : en garder une.

### 2. Partir des contraintes les plus dures

1. L'encre secondaire sur le fond le plus sombre du mode jour : c'est là que les textes échouent.
2. L'accent, qui sert de fond de bouton **et** de texte de lien : il doit passer dans les deux sens.
3. Les séries, qui doivent se distinguer entre elles et du fond.

Régler ces trois points, puis déduire le reste.

### 3. Travailler en OKLCH

Fixer la clarté selon le contraste voulu, puis la teinte, puis la saturation. Garder la même teinte pour les fonds et les encres, avec une saturation faible (0,005 à 0,03) : des gris parfaitement neutres à côté d'un accent coloré paraissent sales.

### 4. Choisir le mode nuit, ne pas l'inverser

- Le fond de nuit n'est pas du noir pur : garder la teinte du jour, clarté 0,16 à 0,24.
- Un panneau est **plus clair** que la page : l'ombre ne se voit plus.
- Baisser la saturation des accents et monter leur clarté.
- Refaire tous les calculs. Un contraste de jour ne dit rien de la nuit.

### 5. Prouver

Écrire la palette dans un fichier, un objet par mode, puis :

```bash
node scripts/check-palette.mjs palette.json
```

```json
{ "jour": {
  "surfaces": { "page": "#eef1f2", "panneau": "#fbfcfc" },
  "text": { "encre": "#12262b", "encre-2": "#45595f" },
  "marks": { "bord-champ": "#75868b" },
  "series": { "A": "#0c6b74", "B": "#b04a00", "C": "#7a52ab" } } }
```

Texte : 4,5:1 sur chaque fond. Marques : 3:1. Séries : 3:1 avec chaque fond, et un écart d'au moins 8 entre elles (OKLab × 100) en vision normale et pour trois daltonismes.

**Si un couple échoue :** changer d'abord la clarté, ensuite la teinte. Si trois essais échouent sur la dernière série, supprimer la série. Entre 6 et 8, accepter seulement si chaque série porte son nom ou une forme.

### 6. Rendre

Le tableau des emplois, les valeurs, la sortie du script, et ce qui a été refusé avec sa raison. Montrer la palette sur un vrai écran, pas en pastilles.

## Exemples

### Réussi : réduction

> 41 couleurs trouvées dans le code, 11 emplois. 23 gris ramenés à 5. Le bleu servait aux liens, aux titres et à un état « en cours » : il ne garde que l'action. L'état « en cours » passe en encre avec un libellé.
> Script : 44 couples vérifiés, 0 échec. Couple le plus serré : encre-2 sur creux, 4,6:1.

On compte les emplois, on tranche les doubles, on cite la sortie réelle.

### Réussi : quatrième série refusée

> Trois essais de vert pour la série D. Écart avec A en deutéranopie : 1,4, puis 3,9, puis 5,1. **Série D supprimée**, regroupée dans « Autres », en gris hachuré.

La contrainte gagne sur l'envie. Le refus est chiffré.

### Contre-exemple : la palette d'ambiance

> « Une palette moderne : bleu électrique #3B82F6, violet #8B5CF6, rose #EC4899, vert #10B981. Pour le mode sombre, on inverse les couleurs. »

Aucun emploi, donc aucun moyen de savoir laquelle employer. Aucun contraste calculé : le vert sur blanc est à 2,5:1, illisible en texte. Et inverser n'est pas concevoir un mode nuit.

## Limites et modes d'échec

- WCAG 2 surestime le contraste des couleurs sombres sur fond noir. En mode nuit, viser 5,5:1 pour le texte courant et regarder à l'écran.
- La simulation du daltonisme est un modèle à déficience complète. Elle écarte les mauvais couples, elle ne remplace pas un essai avec une personne concernée.
- Le script ignore la transparence : lui donner la couleur réellement composée.
- Une palette qui passe tout peut être terne. Le calcul élimine, il ne choisit pas.
