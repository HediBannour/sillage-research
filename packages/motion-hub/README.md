# Moteurs d'animation et de rendu

[English](README.en.md)

Quatorze moteurs open source, et deux ou trois recettes pour chacun. Aucun moteur n'est copié ici : ceux qui tournent dans une page viennent de npm, les autres s'installent depuis leur site.

| Fichier | Rôle |
| --- | --- |
| `<moteur>/fiche.json` | Licence, forces, limites, besoins couverts, liste des recettes |
| `<moteur>/<recette>.ts` | Le code que le site affiche, lance et fait copier |
| `weights.json` | Poids mesurés par `node scripts/measure-engines.mjs --write` |

## Écrire une recette

Une recette de page exporte `mount(host, { still })` et rend une fonction qui retire tout ce qu'elle a ajouté : éléments, écouteurs, boucles. Elle charge son moteur avec `import()`. Une recette React exporte un composant par défaut.

`still` vaut vrai quand la personne demande moins de mouvement. La recette montre alors son état final, sans boucle.

`node scripts/check-recipes.mjs` lance chaque recette dans un navigateur, la retire, vérifie que sa boucle s'est arrêtée, puis recommence en mouvement réduit.

## Films

Dans la page des moteurs, chaque carte joue sa première recette, filmée par `node scripts/make-films.mjs` : le moteur lui-même ne se charge que sur sa page.

`motion-canvas/`, `remotion/` et `manim/` ne tournent pas dans une page. Leurs paquets ne sont pas installés par ce dépôt. La commande de rendu est dans chaque fiche, et le film obtenu est dans `apps/showcase/public/renders/`.

Un film montre du texte : il existe en français dans ce dossier, et en anglais dans `renders/en/`, sous le même nom. Changer une phrase d'une recette demande donc de refaire les deux, en 960 × 540, avec leur affiche en WebP. Le code anglais est celui que montre la page anglaise du moteur.

Remotion a sa propre licence : gratuite pour une personne seule ou une entreprise de trois salariés au plus, payante au-delà.
