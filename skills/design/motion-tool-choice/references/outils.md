# Outils d'animation, relevé du 21 décembre 2026

Poids : entrée minimale réaliste, empaquetée et réduite avec esbuild, puis `gzip -9`, React exclu. Activité et licence : lues sur GitHub et dans le paquet installé.

| Outil | Version | Poids | Licence | Dernier envoi | À savoir |
|---|---|---|---|---|---|
| CSS, Web Animations | navigateur | 0 | — | — | `linear()` sait décrire un ressort, pas son interruption |
| [ola](https://github.com/franciscop/ola) | 1.2.2 | 0,9 ko | MIT | oct. 2026 | Interpole des nombres. Pas de DOM, pas de chronologie |
| [Motion](https://github.com/motiondivision/motion), entrée réduite | 15.0.3 | 3,3 ko | MIT | déc. 2026 | `motion/mini` : s'appuie sur Web Animations |
| Motion, `animate` complet | 15.0.3 | 31 ko | MIT | déc. 2026 | Ressorts, valeurs, séquences |
| Motion pour React | 15.0.3 | 57 ko | MIT | déc. 2026 | Justifié par `layout` et la sortie d'éléments |
| [anime.js](https://github.com/juliangarnier/anime) | 5.1.0 | 15 ko | MIT | déc. 2026 | Mesuré avec `animate` seul |
| [lottie-web](https://github.com/airbnb/lottie-web) | 5.13.0 | 79 ko, 49 en version légère | MIT | sept. 2025 | La version légère ignore les expressions After Effects |
| [Konva](https://github.com/konvajs/konva) | 10.14.0 | 61 ko | MIT | déc. 2026 | Le contenu d'un canvas est invisible aux lecteurs d'écran |
| [Two.js](https://github.com/jonobr1/two.js) | 0.8.26 | 54 ko | MIT | déc. 2026 | Dessin seul : l'animation reste à écrire |
| [gifenc](https://github.com/mattdesl/gifenc) | 1.0.3 | 4,2 ko | MIT | sept. 2024 | Encode, ne dessine pas. 256 couleurs par image |
| [Lume](https://github.com/lume/lume) | 0.3.0-alpha.46 | non mesuré | MIT | déc. 2026 | 3D en balises HTML. **Version alpha** : pas en production |
| [TweenJS](https://github.com/CreateJS/TweenJS) | — | non mesuré | MIT | déc. 2023 | Plus de développement : à garder si présent, pas à adopter |
| [Remotion](https://github.com/remotion-dev/remotion) | — | outil de rendu | propre à Remotion | déc. 2026 | Payant pour une entreprise de plus de 3 salariés. Skills officiels : [remotion-dev/skills](https://github.com/remotion-dev/skills) (aucune licence déclarée) |
| [Motion Canvas](https://github.com/motion-canvas/motion-canvas) | — | outil de rendu | MIT | juil. 2026 | Éditeur calé sur une piste audio |
| [Manim](https://github.com/ManimCommunity/manim) | — | outil de rendu | MIT | déc. 2026 | Python. L'édition communautaire diffère de celle de 3Blue1Brown |

Pour les composants d'agents eux-mêmes (arbres, appels d'outils, traces), voir aussi [affectui](https://github.com/flohoeller/affectui), MIT.

## Refaire la mesure

```bash
npm i motion esbuild
echo 'import { animate } from "motion/mini"; animate("#a", { opacity: 1 });' > entree.mjs
npx esbuild entree.mjs --bundle --minify --format=esm | gzip -9 | wc -c
```
