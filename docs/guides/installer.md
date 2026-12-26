# Installer une pièce

Un fichier à copier, ou une commande : les deux chemins mènent au même résultat, dans un projet React 19 avec Tailwind CSS v4.

## Choisir son chemin

| | Copier le fichier | Lancer la commande |
| --- | --- | --- |
| Il faut | React 19 et Tailwind CSS v4 | Les mêmes, et un `components.json` |
| Vous recevez | Un seul fichier, avec ses variables | Un dossier `components/sillage/`, ses outils, et les variables dans votre feuille de style |
| À prendre pour | Une ou deux pièces | Plusieurs pièces, un ensemble, un kit |

## Copier le fichier

1. Sur la page de la pièce, réglez-la, puis appuyez sur **Copy Code**.
2. Collez le tout dans un nouveau fichier, par exemple `components/border-beam.tsx`.
3. Importez-la. L'exemple, à vos réglages, est écrit au début du fichier.

## Lancer la commande

```bash
npx shadcn@latest init   # une seule fois, si le projet n'a pas de components.json
npx shadcn@latest add HediBannour/sillage-research/border-beam
```

La commande lit le dépôt sur GitHub : il faut Git, et rien d'autre. Pour figer une version, ajoutez-la à la fin : `border-beam#v0.1.0`.

| Vous ajoutez | Cela arrive dans |
| --- | --- |
| Un composant, un effet, un graphique | `components/sillage/<famille>/` |
| Ce que plusieurs pièces partagent | `lib/sillage/` et `hooks/sillage/` |
| Une transition | `sillage/transitions/<nom>.css`, à importer une fois |
| Un kit | `components/sillage/kits/<nom>/` |
| Un skill | `.claude/skills/<nom>/` |
| Les variables employées | Votre feuille de style, dans `@layer base` |

Les dossiers suivent les alias de votre `components.json`. Rien n'arrive hors d'un dossier `sillage`, sauf un skill : aucun de vos fichiers n'est remplacé.

## Vos couleurs

Dans un projet shadcn, une seule ligne suffit : les pièces prennent ses couleurs et son arrondi.

```bash
npx shadcn@latest add HediBannour/sillage-research/sillage-shadcn
```

Ailleurs, posez votre couleur dans votre feuille de style. Vos règles passent toujours devant celles des pièces, et une installation suivante n'y touche pas.

```css
:root {
  --sr-mark: #1f5f4a;      /* ce que la personne choisit, tient ou lance */
  --sr-on-mark: #ffffff;   /* ce qui s'écrit dessus */
}
.dark {
  --sr-mark: #7fd0b0;
  --sr-on-mark: #06120d;
}
```

Le panneau « Votre marque » du site calcule ces quatre valeurs à partir d'une couleur, et l'ajuste quand elle ne se lirait pas.

## Clair et sombre

Chez vous, une pièce est claire par défaut et sombre sous la classe `.dark`, comme shadcn. Pour une seule zone, `data-mode="dark"` ou `data-mode="light"` sur n'importe quel conteneur. Dans tous les cas, `color-scheme` suit : les champs et les barres de défilement du navigateur aussi.

## Taille, place et attributs

`className` va à la racine et l'emporte sur la taille d'origine : `className="w-full max-w-md"` suffit. `style`, `ref`, `id`, `data-*` et `aria-*` y vont aussi.

## Vos mots

Les textes d'interface sont en français. Pour l'anglais, installez `en/<nom>` à la place de `<nom>`, ou choisissez « Anglais » au-dessus du code avant de copier. Un skill suit la même règle : sous `en/<nom>`, sa méthode est en anglais, dans le même dossier. Pour toute autre langue, la prop `labels` remplace les textes un par un, et `locale` règle les nombres et les dates.

## Avec Next.js

Chaque fichier commence par `"use client"` : une page serveur peut l'afficher directement. Une fonction, comme `onChange`, doit venir d'un composant client : Next.js ne sait pas l'envoyer depuis le serveur.

## Mettre à jour

Une pièce copiée ne change pas toute seule. Le journal des versions du dépôt dit lesquelles reprendre, et pourquoi.

```bash
npx shadcn@latest add HediBannour/sillage-research/border-beam --diff        # ce qui changerait
npx shadcn@latest add HediBannour/sillage-research/border-beam --overwrite   # le faire, vos retouches comprises
```

## Quand cela ne marche pas

| Vous voyez | Pourquoi | Quoi faire |
| --- | --- | --- |
| Une pièce sans mise en forme | Le projet est en Tailwind v3 | Passer à la v4 : les classes emploient sa syntaxe |
| « Module not found: @/components… » | L'alias `@` n'existe pas | Le déclarer dans `tsconfig.json` et dans l'outil de construction |
| Un effet invisible | Son parent n'a ni hauteur ni position | `relative` et une hauteur sur le parent |
| Rien ne bouge | Le système demande moins de mouvement | C'est voulu : l'information reste, l'animation s'arrête |
| La commande ne connaît pas l'adresse | Une vieille CLI, ou Git absent | Écrire `shadcn@latest`, installer Git |
| Un kit à l'étroit | Il est fait pour toute la page | L'afficher seul, sans l'enfermer dans une mise en page |

```prompt
Installe une pièce de Sillage Research dans ce projet, sans rien casser.

1. Lis package.json : il faut React 19 et Tailwind CSS v4. Sinon, arrête-toi et dis ce qui manque. Ne fais aucune montée de version sans mon accord.
2. S'il y a un components.json, installe avec la commande : npx shadcn@latest add HediBannour/sillage-research/<nom>. Sinon, demande-moi si je préfère copier le fichier.
3. Si le projet a déjà des couleurs shadcn, ajoute aussi sillage-shadcn. Sinon, propose de reposer --sr-mark et --sr-on-mark sur :root, dans ma feuille de style. Ne modifie pas les fichiers installés pour cela.
4. Place la pièce là où je te le demande, avec mes vraies données. N'invente ni nom, ni chiffre, ni témoignage.
5. Vérifie dans un vrai navigateur : clair, sombre, 320 px de large, clavier seul. Dis ce que tu n'as pas pu vérifier.
```
