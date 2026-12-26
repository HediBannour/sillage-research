# Open-UI Workflow

Avant d'écrire une transition, le plus utile est de regarder comment une vraie application la résout. [Open UI](https://github.com/21ar/open-ui) est une collection d'enregistrements d'interfaces mobiles, classés par application et par geste, avec des fiches écrites pour les agents. Cette page explique comment s'en servir comme d'une référence, sans rien en copier.

## Ce que l'on en prend, et ce que l'on laisse

Le dépôt ne publie aucune licence à sa racine, et ses vidéos montrent des applications qui appartiennent à leurs éditeurs. La règle est donc simple.

| On prend | On laisse |
| --- | --- |
| L'observation : ce qui déclenche, ce qui bouge, ce qui reste | Les vidéos, les captures et les fichiers du dépôt |
| Des durées relevées, à vérifier dans votre projet | Les textes des fiches |
| L'idée d'un geste, réécrite avec vos composants | La marque, les icônes et les couleurs de l'application |

Sillage Research ne contient aucun fichier d'Open UI. Les démos de ce site citent une application comme point de départ, puis montrent un code écrit ici.

## Les deux portes d'entrée

- [`AI.md`](https://github.com/21ar/open-ui/blob/main/AI.md) dit à un agent comment chercher et quoi relever.
- [`guides/index.json`](https://github.com/21ar/open-ui/blob/main/guides/index.json) est le registre. Il fait correspondre un nom d'application, une entrée ou une image au chemin de sa fiche.

Inutile de cloner toute la collection. Un agent lit le registre, choisit deux fiches, et s'arrête là.

```python
import json
from urllib.request import urlopen

BASE = "https://raw.githubusercontent.com/21ar/open-ui/main/"

with urlopen(BASE + "guides/index.json") as page:
    index = json.load(page)

# Trois tables : « apps » par nom d'application, « entries » par enregistrement, « images » par image.
chemin = index["apps"]["Bevel"]
with urlopen(BASE + chemin) as page:
    print(page.read().decode())
```

## Trois questions devant un enregistrement

Regardez la séquence trois fois, avec une seule question à la fois.

1. **Qu'est-ce qui déclenche ?** Un appui, un glissement qui dépasse un seuil, un défilement, une réponse du serveur. Notez aussi ce qui annule : c'est souvent là que la qualité se joue.
2. **Qu'est-ce qui reste ancré ?** Une bonne transition garde au moins un élément immobile ou continu : une image, un titre, le bord d'une carte. C'est lui qui dit à l'œil que l'on n'a pas changé d'endroit.
3. **Comment cela se stabilise ?** La dernière partie du mouvement : un ressort qui dépasse un peu, une courbe qui freine, un fondu qui finit après le déplacement. Relevez la durée totale et le moment où l'interface accepte de nouveau un geste.

Écrivez les réponses avant d'ouvrir l'éditeur. Trois lignes suffisent, et elles deviennent le critère de réussite de votre code.

## Une seconde source : Mobbin

Un geste se comprend en vidéo. Un parcours se comprend en comparant des écrans : comment dix applications demandent une adresse, annoncent un prix, ou laissent partir quelqu'un. Pour cela, [Mobbin](https://mobbin.com) est une bibliothèque d'écrans et de parcours d'applications réelles, mobiles et web, où l'on cherche par produit ou par motif.

C'est un service indépendant, sans lien avec Sillage Research. Le compte gratuit ne montre qu'une partie du fonds, le reste demande un abonnement. Vérifiez sur place ses prix et ses conditions d'usage : ils changent.

La règle ne change pas. Ce site n'en reprend aucune capture ni aucun fichier, et votre code ne devrait pas en reprendre non plus. Ouvrez trois écrans qui résolvent le même problème, puis notez ce qu'ils ont en commun et le seul point où ils divergent. Le point commun est souvent une convention à garder ; la divergence, un choix à faire.

## De l'observation au composant

- Cherchez d'abord ici le composant le plus proche : la feuille à ressort, le carrousel de choix, la carte qui s'ouvre.
- Réglez-le dans son Studio jusqu'à retrouver l'ancrage et le rythme relevés.
- Copiez le prompt : il emporte les réglages exacts.
- Ajoutez ce que l'enregistrement ne montre pas : le clavier, le mouvement réduit, la réponse lente, le texte deux fois plus long.

```prompt
Je veux reproduire le principe d'une interaction vue dans une application réelle, sans rien en copier.

Référence : la collection https://github.com/21ar/open-ui, en lecture seule. Lis d'abord AI.md, puis guides/index.json pour trouver le chemin d'une fiche. Choisis deux exemples au plus : le plus proche de mon besoin, et un second qui résout une contrainte différente.

Mon besoin : [décris le geste et l'écran en une phrase]

1. Pour chaque exemple, réponds en trois lignes : ce qui déclenche et ce qui annule, ce qui reste ancré pendant le mouvement, comment le mouvement se stabilise et en combien de temps environ. Sépare ce que tu as vu de ce que tu supposes.
2. Propose une version pour ce projet, avec ses composants, ses couleurs et ses variables. Aucune image, vidéo, icône, marque ni texte de la collection ou de l'application.
3. Écris-la. Donne une alternative au clavier pour chaque geste, et une version calme pour prefers-reduced-motion.
4. Teste l'interruption au milieu du geste, la répétition rapide, un libellé deux fois plus long et une réponse lente.
5. Termine par les identifiants des fiches consultées, et par ce qui reste différent de la référence.
```
