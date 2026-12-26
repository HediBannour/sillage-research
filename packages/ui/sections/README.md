<!-- Généré par `pnpm catalog` : modifier les fiches, pas ce fichier. -->

# Web Sections

[English](README.en.md)

Des morceaux de page entiers, qui répondent au défilement, au survol et au doigt. Et de quoi montrer des projets.

## Au défilement

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`ChapterStack`](./chapter-stack.tsx) | Des feuilles qui se posent l'une sur l'autre au défilement. La tranche de chacune reste visible, comme dans un dossier. | Défilement, Liste |
| [`CurtainReveal`](./curtain-reveal.tsx) | La fin d'une page se lève comme un rideau, et découvre ce qui attendait dessous. | Défilement |
| [`ExplodedView`](./exploded-view.tsx) | Un objet qui se démonte au défilement : ses couches s'écartent, et chacune se nomme quand vient son tour. | Défilement, 3D, CSS seul |
| [`ReadingLight`](./reading-light.tsx) | Une phrase qui s'éclaire mot à mot au rythme du défilement. Éteinte, elle se lit déjà. | Défilement, Texte |
| [`SidewaysTrack`](./sideways-track.tsx) | Défiler vers le bas fait avancer une rangée de côté, au même pas que le doigt. | Défilement, Clavier, Liste |
| [`ZoomThrough`](./zoom-through.tsx) | Une petite fenêtre s'ouvre entre les deux moitiés d'un titre, jusqu'à prendre tout l'écran. | Défilement, Image, Texte |

## Au survol et au doigt

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`DepthHero`](./depth-hero.tsx) | Un premier écran en plusieurs plans. Le titre passe derrière le premier, et tout s'écarte un peu quand on bouge. | Pointeur, Défilement, Image |
| [`ExpandingPanels`](./expanding-panels.tsx) | Des panneaux côte à côte. Celui que l'on approche prend la place, les autres gardent leur titre debout. | Pointeur, Clavier, Image |
| [`ProjectDeck`](./project-deck.tsx) | Un paquet de cartes. On écarte la première d'un geste, elle repasse dessous, et la suivante attendait. | Geste, Clavier, Image |
| [`XrayLens`](./xray-lens.tsx) | Une lentille qui suit la main et montre l'intérieur de ce qu'elle survole. Un bouton ouvre tout. | Pointeur, Image, Clavier |

## Showreels et projets

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`ProjectIndex`](./project-index.tsx) | Une liste de noms. L'image du projet suit la main, et glisse au suivant comme une pellicule. | Pointeur, Clavier, Image, Liste |
| [`ReelPlayer`](./reel-player.tsx) | Un showreel en chapitres. Le temps se voit, on saute d'un travail à l'autre, et une touche arrête tout. | Image, Clavier, Attente |
| [`ReelWall`](./reel-wall.tsx) | Un mur de travaux, vu de biais, qui défile lentement. Celui que l'on approche se détache, et tout s'arrête pour lui. | 3D, Image, Pointeur, Clavier |
| [`ScreenShowcase`](./screen-showcase.tsx) | Un écran couché se redresse au défilement, puis la page qu'il montre défile à son tour. | Défilement, 3D, Image |

Chaque composant a sa fiche dans `<nom>.meta.json` : quand l'employer, quand l'éviter, accessibilité, clavier.
