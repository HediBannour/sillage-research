# Licences des projets tiers

Le code de Sillage Research est sous licence MIT : voir [LICENSE](LICENSE). Ce fichier liste ce qui vient d'ailleurs, sous quelle licence, et où c'est employé.
Il est écrit par `pnpm catalog` d'après les paquets installés : ne le modifiez pas à la main.

## Ce qui ne demande rien

Les composants de `packages/ui`, les transitions de `craft/transitions` et les kits de `packages/saas-kits` ont été écrits pour ce dépôt. Copiés dans votre projet, ils n'amènent que React. Une exception : `ModelStage` demande à votre projet d'installer Three.js.

Les pages de `packages/pages` aussi ont été écrites pour ce dépôt : formes, matières, lumières et sons sont calculés, sans image ni modèle venus d'ailleurs. Copiées, elles demandent leurs polices, et Three.js quand leur scène est en volume.

Les sites de `packages/saas-sites` de même. Chacun cite le site dont il a étudié la composition, avec un lien. Il n'en reprend ni code, ni texte, ni image, ni logo : ses entreprises, ses chiffres et ses prix sont imaginaires, et il le dit. Copiés, ils ne demandent que leurs polices.

Les démonstrations citent parfois un produit dont le geste a été observé à l'usage. Aucun code, texte, image ni marque n'en est repris.

## Ce que le site emploie

Les paquets du site et des recettes, avec tout ce qu'ils amènent. Quelques-uns, comme ceux de Babel, ne servent qu'à fabriquer les autres et n'arrivent pas dans les pages.

| Paquet | Version | Licence | Mention |
| --- | --- | --- | --- |
| [@babel/helper-module-imports](https://github.com/babel/babel) | 7.18.6 | MIT | Copyright (c) 2014-present Sebastian McKenzie and other contributors |
| [@babel/helper-plugin-utils](https://github.com/babel/babel) | 7.29.17 | MIT | Copyright (c) 2014-present Sebastian McKenzie and other contributors |
| [@babel/helper-string-parser](https://github.com/babel/babel) | 7.29.20 | MIT | Copyright (c) 2014-present Sebastian McKenzie and other contributors |
| [@babel/helper-validator-identifier](https://github.com/babel/babel) | 7.29.20 | MIT | Copyright (c) 2014-present Sebastian McKenzie and other contributors |
| [@babel/plugin-syntax-jsx](https://github.com/babel/babel) | 7.29.17 | MIT | Copyright (c) 2014-present Sebastian McKenzie and other contributors |
| [@babel/types](https://github.com/babel/babel) | 7.29.20 | MIT | Copyright (c) 2014-present Sebastian McKenzie and other contributors |
| [@fontsource-variable/sofia-sans](https://github.com/fontsource/font-files) | 5.3.1 | OFL-1.1 | Copyright 2019 The Sofia Sans Project Authors |
| [@fontsource/commit-mono](https://github.com/fontsource/font-files) | 5.3.1 | OFL-1.1 | Copyright Eigil Nikolajsen |
| [@lume/autolayout](https://github.com/lume/autolayout) | 0.10.2 | MIT | Copyright (c) 2015 IjzerenHein ; Copyright (c) 2021 Joseph Orbegoso Pea ; Copyright (c) 2021 Lume |
| [@lume/custom-attributes](https://github.com/matthewp/custom-attributes) | 0.2.4 | BSD-2-Clause | Copyright Matthew Phillips |
| [@lume/element](https://github.com/lume/element) | 0.16.2 | MIT | Copyright (c) 2018 Joseph Orbegoso Pea (joe@trusktr.io) |
| [@lume/eventful](https://github.com/lume/eventful) | 0.3.3 | MIT | Copyright (c) 2018 Joseph Orbegoso Pea (joe@trusktr.io) |
| [@lume/kiwi](https://github.com/lume/kiwi) | 0.4.4 | BSD-3-Clause | Copyright (c) 2013, Nucleic Development Team ; Copyright (c) 2021, Joseph Orbegoso Pea ; Copyright (c) 2021, LUME ; Copyright (c) 2013, Nucleic Development Team & H. Rutjes |
| [@lume/three-projected-material](https://github.com/lume/three-projected-material) | 0.3.1 | MIT | Copyright Marco Fugaro |
| [animejs](https://github.com/juliangarnier/anime) | 5.1.0 | MIT | Copyright (c) 2025 Julian Garnier |
| [babel-plugin-jsx-dom-expressions](https://github.com/ryansolid/dom-expressions/blob/main/packages/babel-plugin-jsx-dom-expressions) | 0.40.14 | MIT | Copyright (c) 2018-2019 Ryan Carniato |
| [babel-preset-solid](https://github.com/solidjs/solid/blob/main/packages/babel-preset-solid) | 1.9.19 | MIT | Copyright (c) 2016-2025 Ryan Carniato |
| [classy-solid](https://github.com/lume/classy-solid) | 0.4.3 | MIT | Copyright (c) 2018 Joseph Orbegoso Pea (joe@trusktr.io) |
| [csstype](https://github.com/frenic/csstype) | 3.2.4 | MIT | Copyright (c) 2017-2018 Fredrik Nicol |
| [element-behaviors](https://github.com/trusktr/element-behaviors) | 5.0.5 | LGPL-3.0 | Copyright Joe Pea |
| [entities](https://github.com/fb55/entities) | 9.0.0 | BSD-2-Clause | Copyright (c) Felix Böhm |
| [framer-motion](https://github.com/motiondivision/motion/) | 15.0.3 | MIT | Copyright (c) 2018 Framer B.V |
| [gifenc](https://github.com/mattdesl/gifenc) | 1.0.3 | MIT | Copyright (c) 2017 Matt DesLauriers |
| [html-entities](https://github.com/mdevils/html-entities) | 2.3.3 | MIT | Copyright (c) 2021 Dulin Marat |
| [james-bond](https://github.com/trusktr/james-bond) | 0.7.4 | MIT | Copyright 2014 Joseph Orbegoso Pea (joe@trusktr.io) |
| [konva](https://github.com/konvajs/konva) | 10.14.0 | MIT | Copyright Anton Lavrenov |
| [lottie-web](https://github.com/airbnb/lottie-web) | 5.13.0 | MIT | Copyright (c) 2015 Bodymovin |
| [lowclass](https://github.com/trusktr/lowclass) | 8.0.2 | MIT | Copyright (c) 2018 Joseph Orbegoso Pea (joe@trusktr.io) |
| [lume](https://github.com/lume/lume) | 0.3.0-alpha.46 | MIT | Copyright (c) 2015 LUME authors |
| [motion](https://github.com/motiondivision/motion) | 15.0.3 | MIT | Copyright (c) 2024 [Motion](https://motion.dev) B.V |
| [motion-dom](https://github.com/motiondivision/motion) | 15.0.3 | MIT | Copyright (c) 2024 [Motion](https://motion.dev) B.V |
| [motion-utils](https://github.com/motiondivision/motion) | 15.0.0 | MIT | Copyright (c) 2024 [Motion](https://motion.dev) B.V |
| [ola](https://github.com/franciscop/ola) | 1.2.2 | MIT | Copyright (c) 2019 Francisco Presencia |
| [parse5](https://github.com/inikulin/parse5) | 8.1.1 | MIT | Copyright (c) 2013-2019 Ivan Nikulin (ifaaan@gmail.com, https://github.com/inikulin) |
| [react](https://github.com/react/react) | 19.3.1 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates |
| [react-dom](https://github.com/react/react) | 19.3.1 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates |
| [regexparam](https://github.com/lukeed/regexparam) | 3.0.0 | MIT | Copyright (c) Luke Edwards <luke.edwards05@gmail.com> (lukeed.com) |
| [regexr](https://github.com/trusktr/regexr) | 2.0.4 | MIT | Copyright (c) 2015 Joseph Orbegoso Pea (joe@trusktr.io) |
| [scheduler](https://github.com/react/react) | 0.28.0 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates |
| [seroval](https://github.com/lxsmnsyc/seroval) | 1.6.12 | MIT | Copyright Alexis Munsayac |
| [seroval-plugins](https://github.com/lxsmnsyc/seroval) | 1.6.12 | MIT | Copyright Alexis Munsayac |
| [shifty](https://github.com/jeremyckahn/shifty) | 3.0.9 | MIT | Copyright Jeremy Kahn |
| [solid-js](https://github.com/solidjs/solid) | 1.9.21 | MIT | Copyright (c) 2016-2025 Ryan Carniato |
| [three](https://github.com/mrdoob/three.js) | 0.188.0 | MIT | Copyright © 2010-2026 three.js authors |
| [tweenjs](https://github.com/CreateJS/TweenJS) | 1.0.2 | MIT | Copyright (c) 2014 gskinner.com, inc |
| [two.js](https://github.com/jonobr1/two.js) | 0.8.26 | MIT | Copyright (c) 2012 - 2025 @jonobr1 / http://jono.fyi |
| [use-sync-external-store](https://github.com/react/react) | 1.7.0 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates |
| [wouter](https://github.com/molefrog/wouter) | 3.13.0 | Unlicense | Copyright Alexey Taktarov |

Three.js apporte aussi le décodeur [Draco](https://github.com/google/draco) (Copyright Google, licence Apache 2.0), servi tel quel pour lire les modèles 3D.

**`element-behaviors` est sous licence LGPL 3.0.** C'est le seul paquet de cette liste dont la licence est plus exigeante que MIT. Il vient avec Lume, et n'est chargé que par les deux recettes de ce moteur. Il est employé sans modification. Le code source complet du site est public et se reconstruit avec `pnpm build` : chacun peut donc le remplacer par une autre version, comme la licence le demande. Si vous adoptez Lume dans un produit fermé, lisez ce point avant.

## Polices des pages et des sites

Fichiers des paquets [Fontsource](https://github.com/fontsource/font-files), repris tels quels dans `apps/showcase/public/fonts`, jeu latin seul. Commit Mono, que le site emploie déjà pour son code, vient avec lui. Toutes sont sous licence SIL Open Font License 1.1, dont le texte est plus bas.

| Police | Version | Pages | Sites | Mention |
| --- | --- | --- | --- | --- |
| [Albert Sans](https://www.npmjs.com/package/@fontsource-variable/albert-sans) | 5.3.1 | Optical AR Headset, Digital Fashion House | Margelle, Oriel, Herbier, Timbre, Volute, Aparté, Trousseau, Estran, Manège, Casier, Palabre, Pas perdus, Devanture, Essaim | Copyright 2021 The Albert Sans Project Authors (https://github.com/usted/Albert-Sans) |
| [Anybody](https://www.npmjs.com/package/@fontsource-variable/anybody) | 5.3.1 | Titanium Drone Launch | Enseigne | Copyright 2020 The Anybody Project Authors (https://github.com/Etcetera-Type-Co/Anybody) |
| [Archivo](https://www.npmjs.com/package/@fontsource-variable/archivo) | 5.3.1 | Autonomous Agent OS, 3D Motion Studio | Citerne, Fourneau, Parpaing, Estrade, Quantième, Cordon, Tamis, Pinson, Cabine, Vide-grenier | Copyright 2020 The Archivo Project Authors (https://github.com/Omnibus-Type/Archivo) |
| [Atkinson Hyperlegible Next](https://www.npmjs.com/package/@fontsource-variable/atkinson-hyperlegible-next) | 5.3.1 | Biotech Precision Lab | Rhizome, Trêve, Souche, Greffier | Copyright 2020-2024 The Atkinson Hyperlegible Next Project Authors (https://github.com/googlefonts/atkinson-hyperlegible-next) |
| [B612](https://www.npmjs.com/package/@fontsource/b612) | 5.3.1 | Orbital Aerospace Mission | Gousset, Chaînon, Capharnaüm | Copyright 2012 The B612 Project Authors (https://github.com/polarsys/b612) |
| [B612 Mono](https://www.npmjs.com/package/@fontsource/b612-mono) | 5.3.1 | Orbital Aerospace Mission | Gousset | Copyright 2012 The B612 Project Authors (https://github.com/polarsys/b612) |
| [Barlow Semi Condensed](https://www.npmjs.com/package/@fontsource/barlow-semi-condensed) | 5.3.1 | Scroll-Scrubbed Product Teardown | Travelling, Estafette, Octroi, Comptoir, Servante | Copyright 2017 The Barlow Project Authors (https://github.com/jpt/barlow) |
| [Big Shoulders](https://www.npmjs.com/package/@fontsource-variable/big-shoulders) | 5.3.1 | Autonomous Agent OS | Travelling, Octroi, Devanture | Copyright 2019 The Big Shoulders Project Authors (https://github.com/xotypeco/big_shoulders) |
| [Bodoni Moda](https://www.npmjs.com/package/@fontsource-variable/bodoni-moda) | 5.3.1 | Mechanical Watch Atelier | Marbre, Estrade | Copyright 2020 The Bodoni Moda Project Authors (https://github.com/indestructible-type/Bodoni) |
| [Bricolage Grotesque](https://www.npmjs.com/package/@fontsource-variable/bricolage-grotesque) | 5.3.2 | Next-Gen Design Tool | Embarcadère, Enseigne, Estrade, Dépliant, Bouture, Ritournelle, Pointage, Crayonne | Copyright 2022 The Bricolage Grotesque Project Authors (https://github.com/ateliertriay/bricolage) |
| [Chivo Mono](https://www.npmjs.com/package/@fontsource-variable/chivo-mono) | 5.3.1 | Interactive Shader Playground | Moraine, Fourneau, Grand livre, Raffinerie, Reprise, Obole | Copyright 2018 The Chivo Project Authors (https://github.com/Omnibus-Type/Chivo) |
| [Commit Mono](https://www.npmjs.com/package/@fontsource/commit-mono) | 5.3.1 |  | Estacade, Rabot, Citerne, Margelle, Guichet, Pli, Rature, Calque, Parpaing, Volute, Pantin, Cordon, Capharnaüm, Servante, Pinson, Greffier, Accroc, Épissure, Façade, Cabine, Obole, Gazette | Copyright Eigil Nikolajsen |
| [Dela Gothic One](https://www.npmjs.com/package/@fontsource/dela-gothic-one) | 5.3.1 | 3D Motion Studio | Pantin, Capharnaüm, Chahut, Vide-grenier | Copyright 2020 The Dela Gothic Project Authors (https://github.com/syakuzen/DelaGothic) |
| [EB Garamond](https://www.npmjs.com/package/@fontsource-variable/eb-garamond) | 5.3.1 | Night Exhibition | Scrupule, Vélin, Florilège | Copyright 2017 The EB Garamond Project Authors (https://github.com/octaviopardo/EBGaramond12) |
| [Familjen Grotesk](https://www.npmjs.com/package/@fontsource-variable/familjen-grotesk) | 5.3.1 | Modular Synth Instrument | Rabot, Rature, Pantin, Économat, Perron, Accroc, Façade, Reprise, Esquisse, Tandem | Copyright 2021 The Familjen Grotesk Project Authors (https://github.com/Familjen-Sthlm/Familjen-Grotesk) |
| [Gabarito](https://www.npmjs.com/package/@fontsource-variable/gabarito) | 5.3.1 | Spatial Marketplace | Calque, Semainier, Glaise, Ricochet, Chahut, Fresque, Franc-port | Copyright 2023 The Gabarito Project Authors (https://github.com/naipefoundry/gabarito) |
| [Instrument Sans](https://www.npmjs.com/package/@fontsource-variable/instrument-sans) | 5.3.1 | AI Lab Frontier, Electric Hypercar Configurator | Estacade, Scrupule, Ébauche, Enseigne, Loupe, Belvédère, Serein, Comptoir, Entregent, Créneau, Raffinerie, Veilleuse, Ciseaux, Obole, Feuillet, Mécénat, Perchoir | Copyright 2022 The Instrument Sans Project Authors (https://github.com/Instrument/instrument-sans) |
| [Jost](https://www.npmjs.com/package/@fontsource-variable/jost) | 5.3.1 | Monograph Architecture Firm | Pli, Estrade, Escarcelle, Loupiote, Névé, Tête-à-tête, Sourdine | Copyright 2020 The Jost Project Authors (https://github.com/indestructible-type/Jost) |
| [Libre Caslon Condensed](https://www.npmjs.com/package/@fontsource-variable/libre-caslon-condensed) | 5.3.2 | Private Quant Fund | Herbier, Souche, Gazette | Copyright 2020 The Libre Caslon Condensed Project Authors (https://github.com/ertekinno/libre-caslon-condensed) |
| [Martian Mono](https://www.npmjs.com/package/@fontsource-variable/martian-mono) | 5.3.1 | Spatial IDE | Palimpseste, Greffier, Veilleuse, Pas perdus | Copyright 2020 The Martian Mono Project Authors (https://github.com/evilmartians/mono) |
| [Michroma](https://www.npmjs.com/package/@fontsource/michroma) | 5.3.1 | Electric Hypercar Configurator |  | Copyright 2011 The Michroma Project Authors (https://github.com/googlefonts/Michroma-font) |
| [Newsreader](https://www.npmjs.com/package/@fontsource-variable/newsreader) | 5.3.1 | Data Journalism Documentary | Moraine, Margelle, Affluent, Classeur, Sténo, Grand livre, Répit, Palimpseste, Fascicule, Ciseaux, Gazette, Feuillet | Copyright 2020 The Newsreader Project Authors (http://github.com/productiontype/Newsreader) |
| [Public Sans](https://www.npmjs.com/package/@fontsource-variable/public-sans) | 5.3.1 | Climate Telemetry Observatory | Guichet, Affluent, Péage, Ficelle, Vigie | Copyright 2015 The Public Sans Project Authors (https://github.com/uswds/public-sans) |
| [Saira](https://www.npmjs.com/package/@fontsource-variable/saira) | 5.3.1 | Developer Cloud Edge | Aiguillage, Palan, Épissure | Copyright 2020 The Saira Project Authors (https://github.com/Omnibus-Type/Saira) |
| [Six Caps](https://www.npmjs.com/package/@fontsource/six-caps) | 5.3.1 | Digital Fashion House |  | Copyright (c) 2010 by vernon adams (vern@newtypography.co.uk) with Reserved Font Names 'Six Caps'. All rights reserved. |
| [Syne](https://www.npmjs.com/package/@fontsource-variable/syne) | 5.3.1 | Editorial Music Label | Timbre, Belvédère, Cabine, Mécénat | Copyright 2019 The Syne Project Authors (https://gitlab.com/bonjour-monde/fonderie/syne-typeface) |
| [Unbounded](https://www.npmjs.com/package/@fontsource-variable/unbounded) | 5.3.1 | Neural Audio Engine | Volute, Estrade, Comptoir, Manège, Essaim | Copyright 2022 The Unbounded Project Authors (https://github.com/googlefonts/unbounded) |

## Données

| Source | Emploi | Conditions |
| --- | --- | --- |
| [Natural Earth](https://www.naturalearthdata.com), carte au 1:50 000 000 | Les terres de `LiveGlobe`, réduites à une grille de points dans `packages/ui/lib/land.ts` | Domaine public |
| [world-atlas](https://github.com/topojson/world-atlas) 2.0.2 | Le fichier lu par `scripts/build-land.mjs` pour fabriquer cette grille. Il n'est pas dans le dépôt | ISC, Copyright 2013-2019 Michael Bostock |

Le modèle `molette.glb` est fabriqué par `scripts/build-model.mjs` : il fait partie du dépôt.

## Marques

Les logos de GitHub, de Claude et de ChatGPT, dans `apps/showcase/src/ui/logos.tsx`, ont le tracé de [Simple Icons](https://github.com/simple-icons/simple-icons) (CC0 1.0). Ils restent les marques de GitHub, d'Anthropic et d'OpenAI. Le premier mène au dépôt, les deux autres disent avec quels agents le serveur MCP fonctionne. Sillage Research n'est lié à aucune de ces entreprises, et aucune ne le recommande.

Chacune fixe ses règles d'emploi : [GitHub](https://brand.github.com/foundations/logo), [Anthropic](https://www.anthropic.com/legal/trademark-guidelines), [OpenAI](https://openai.com/brand/). Dans `sillage.config.json`, `agentLogos` à `false` retire les logos de Claude et de ChatGPT de tout le site.

## Moteurs présentés, non inclus

Leur page explique comment les installer. Aucun de leurs fichiers n'est dans le dépôt : seules nos recettes y sont.

| Projet | Version essayée | Licence | Mention |
| --- | --- | --- | --- |
| [Motion Canvas](https://github.com/motion-canvas/motion-canvas) | 3.17.2 | MIT | Copyright (c) 2022 motion-canvas |
| [Remotion](https://github.com/remotion-dev/remotion) | 4.0.551 | Licence Remotion | Copyright © 2026 Remotion |
| [Manim](https://github.com/ManimCommunity/manim) | 0.22.1 | MIT | Copyright (c) 2018 3Blue1Brown LLC ; Copyright (c) 2024, the Manim Community Developers |
| [affectui](https://github.com/flohoeller/affectui) | sans version | MIT | Copyright (c) 2026 Florian Höller (adfects) |

**Remotion n'est pas un logiciel libre.** Gratuit pour une personne seule, une association ou une entreprise de trois salariés au plus. Payant au-delà. Le texte qui fait foi est [le sien](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md).

**affectui a deux offres.** Seules les pièces publiées dans son dépôt sont sous licence MIT. Nos deux recettes montrent la même idée avec nos propres composants.

## Serveur MCP

`packages/mcp` demande ces paquets à l'installation. Ils ne sont pas copiés dans le dépôt.

| Paquet | Version | Licence | Mention |
| --- | --- | --- | --- |
| [@modelcontextprotocol/core](https://github.com/modelcontextprotocol/typescript-sdk) | 2.6.0 | Apache-2.0 | Copyright (c) 2024-2025 Model Context Protocol a Series of LF Projects, LLC |
| [@modelcontextprotocol/server](https://github.com/modelcontextprotocol/typescript-sdk) | 2.6.0 | Apache-2.0 | Copyright (c) 2024-2025 Model Context Protocol a Series of LF Projects, LLC |
| [@opentelemetry/api](https://github.com/open-telemetry/opentelemetry-js) | 1.9.1 | Apache-2.0 | Copyright OpenTelemetry Authors |
| [zod](https://github.com/colinhacks/zod) | 4.6.7 | MIT | Copyright (c) 2025 Colin McDonnell |

## Outils de développement

Ils construisent et vérifient le dépôt, et ne partent pas avec le site : [@cloudflare/workers-types](https://github.com/cloudflare/workerd) (MIT OR Apache-2.0), [@eslint/js](https://github.com/eslint/eslint) (MIT), [@gltf-transform/core](https://github.com/donmccurdy/glTF-Transform) (MIT), [@gltf-transform/extensions](https://github.com/donmccurdy/glTF-Transform) (MIT), [@gltf-transform/functions](https://github.com/donmccurdy/glTF-Transform) (MIT), [@tailwindcss/vite](https://github.com/tailwindlabs/tailwindcss) (MIT), [@types/node](https://github.com/DefinitelyTyped/DefinitelyTyped) (MIT), [@types/react](https://github.com/DefinitelyTyped/DefinitelyTyped) (MIT), [@types/react-dom](https://github.com/DefinitelyTyped/DefinitelyTyped) (MIT), [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react) (MIT), [draco3dgltf](https://github.com/google/draco) (Apache-2.0), [eslint](https://github.com/eslint/eslint) (MIT), [eslint-plugin-react-hooks](https://github.com/facebook/react) (MIT), [globals](https://github.com/sindresorhus/globals) (MIT), [marked](https://github.com/markedjs/marked) (MIT), [playwright-core](https://github.com/microsoft/playwright) (Apache-2.0), [sharp](https://github.com/lovell/sharp) (Apache-2.0), [shiki](https://github.com/shikijs/shiki) (MIT), [tailwindcss](https://github.com/tailwindlabs/tailwindcss) (MIT), [typescript](https://github.com/microsoft/TypeScript) (Apache-2.0), [typescript-eslint](https://github.com/typescript-eslint/typescript-eslint) (MIT), [vite](https://github.com/vitejs/vite) (MIT). [Wrangler](https://github.com/cloudflare/workers-sdk) (MIT OR Apache-2.0) est lancé à la demande pour la télémétrie.

## Textes des licences

### MIT

La mention de chaque projet figure dans les tableaux ci-dessus. Le texte est le même pour tous :

```text
Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### BSD-2-Clause (@lume/custom-attributes)

Copyright Matthew Phillips

```text
Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

### BSD-3-Clause (@lume/kiwi)

Copyright (c) 2013, Nucleic Development Team ; Copyright (c) 2021, Joseph Orbegoso Pea ; Copyright (c) 2021, LUME ; Copyright (c) 2013, Nucleic Development Team & H. Rutjes

```text
=========================
 The Kiwi licensing terms
=========================
Kiwi is licensed under the terms of the Modified BSD License (also known as
New or Revised BSD), as follows:

Copyright (c) 2013, Nucleic Development Team
Copyright (c) 2021, Joseph Orbegoso Pea
Copyright (c) 2021, LUME

All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

Redistributions of source code must retain the above copyright notice, this
list of conditions and the following disclaimer.

Redistributions in binary form must reproduce the above copyright notice, this
list of conditions and the following disclaimer in the documentation and/or
other materials provided with the distribution.

Neither the name of the Nucleic Development Team nor the names of its
contributors may be used to endorse or promote products derived from this
software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED.  IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

About Kiwi
----------
Chris Colbert began the Kiwi project in December 2013 in an effort to
create a blisteringly fast UI constraint solver. Chris is still the
project lead.

The Nucleic Development Team is the set of all contributors to the Nucleic
project and its subprojects.

The core team that coordinates development on GitHub can be found here:
http://github.com/nucleic. The current team consists of:

* Chris Colbert

Our Copyright Policy
--------------------
Nucleic uses a shared copyright model. Each contributor maintains copyright
over their contributions to Nucleic. But, it is important to note that these
contributions are typically only changes to the repositories. Thus, the Nucleic
source code, in its entirety is not the copyright of any single person or
institution. Instead, it is the collective copyright of the entire Nucleic
Development Team. If individual contributors want to maintain a record of what
changes/contributions they have specific copyright on, they should indicate
their copyright in the commit message of the change, when they commit the
change to one of the Nucleic repositories.

With this in mind, the following banner should be used in any source code file
to indicate the copyright and license terms:

#------------------------------------------------------------------------------
# Copyright (c) 2013, Nucleic Development Team & H. Rutjes.
#
# Distributed under the terms of the Modified BSD License.
#
# The full license is in the file COPYING.txt, distributed with this software.
#------------------------------------------------------------------------------
```

### LGPL-3.0 (element-behaviors)

Copyright Joe Pea

```text
GNU LESSER GENERAL PUBLIC LICENSE
                       Version 3, 29 June 2007

 Copyright (C) 2007 Free Software Foundation, Inc. <https://fsf.org/>
 Everyone is permitted to copy and distribute verbatim copies
 of this license document, but changing it is not allowed.


  This version of the GNU Lesser General Public License incorporates
the terms and conditions of version 3 of the GNU General Public
License, supplemented by the additional permissions listed below.

  0. Additional Definitions.

  As used herein, "this License" refers to version 3 of the GNU Lesser
General Public License, and the "GNU GPL" refers to version 3 of the GNU
General Public License.

  "The Library" refers to a covered work governed by this License,
other than an Application or a Combined Work as defined below.

  An "Application" is any work that makes use of an interface provided
by the Library, but which is not otherwise based on the Library.
Defining a subclass of a class defined by the Library is deemed a mode
of using an interface provided by the Library.

  A "Combined Work" is a work produced by combining or linking an
Application with the Library.  The particular version of the Library
with which the Combined Work was made is also called the "Linked
Version".

  The "Minimal Corresponding Source" for a Combined Work means the
Corresponding Source for the Combined Work, excluding any source code
for portions of the Combined Work that, considered in isolation, are
based on the Application, and not on the Linked Version.

  The "Corresponding Application Code" for a Combined Work means the
object code and/or source code for the Application, including any data
and utility programs needed for reproducing the Combined Work from the
Application, but excluding the System Libraries of the Combined Work.

  1. Exception to Section 3 of the GNU GPL.

  You may convey a covered work under sections 3 and 4 of this License
without being bound by section 3 of the GNU GPL.

  2. Conveying Modified Versions.

  If you modify a copy of the Library, and, in your modifications, a
facility refers to a function or data to be supplied by an Application
that uses the facility (other than as an argument passed when the
facility is invoked), then you may convey a copy of the modified
version:

   a) under this License, provided that you make a good faith effort to
   ensure that, in the event an Application does not supply the
   function or data, the facility still operates, and performs
   whatever part of its purpose remains meaningful, or

   b) under the GNU GPL, with none of the additional permissions of
   this License applicable to that copy.

  3. Object Code Incorporating Material from Library Header Files.

  The object code form of an Application may incorporate material from
a header file that is part of the Library.  You may convey such object
code under terms of your choice, provided that, if the incorporated
material is not limited to numerical parameters, data structure
layouts and accessors, or small macros, inline functions and templates
(ten or fewer lines in length), you do both of the following:

   a) Give prominent notice with each copy of the object code that the
   Library is used in it and that the Library and its use are
   covered by this License.

   b) Accompany the object code with a copy of the GNU GPL and this license
   document.

  4. Combined Works.

  You may convey a Combined Work under terms of your choice that,
taken together, effectively do not restrict modification of the
portions of the Library contained in the Combined Work and reverse
engineering for debugging such modifications, if you also do each of
the following:

   a) Give prominent notice with each copy of the Combined Work that
   the Library is used in it and that the Library and its use are
   covered by this License.

   b) Accompany the Combined Work with a copy of the GNU GPL and this license
   document.

   c) For a Combined Work that displays copyright notices during
   execution, include the copyright notice for the Library among
   these notices, as well as a reference directing the user to the
   copies of the GNU GPL and this license document.

   d) Do one of the following:

       0) Convey the Minimal Corresponding Source under the terms of this
       License, and the Corresponding Application Code in a form
       suitable for, and under terms that permit, the user to
       recombine or relink the Application with a modified version of
       the Linked Version to produce a modified Combined Work, in the
       manner specified by section 6 of the GNU GPL for conveying
       Corresponding Source.

       1) Use a suitable shared library mechanism for linking with the
       Library.  A suitable mechanism is one that (a) uses at run time
       a copy of the Library already present on the user's computer
       system, and (b) will operate properly with a modified version
       of the Library that is interface-compatible with the Linked
       Version.

   e) Provide Installation Information, but only if you would otherwise
   be required to provide such information under section 6 of the
   GNU GPL, and only to the extent that such information is
   necessary to install and execute a modified version of the
   Combined Work produced by recombining or relinking the
   Application with a modified version of the Linked Version. (If
   you use option 4d0, the Installation Information must accompany
   the Minimal Corresponding Source and Corresponding Application
   Code. If you use option 4d1, you must provide the Installation
   Information in the manner specified by section 6 of the GNU GPL
   for conveying Corresponding Source.)

  5. Combined Libraries.

  You may place library facilities that are a work based on the
Library side by side in a single library together with other library
facilities that are not Applications and are not covered by this
License, and convey such a combined library under terms of your
choice, if you do both of the following:

   a) Accompany the combined library with a copy of the same work based
   on the Library, uncombined with any other library facilities,
   conveyed under the terms of this License.

   b) Give prominent notice with the combined library that part of it
   is a work based on the Library, and explaining where to find the
   accompanying uncombined form of the same work.

  6. Revised Versions of the GNU Lesser General Public License.

  The Free Software Foundation may publish revised and/or new versions
of the GNU Lesser General Public License from time to time. Such new
versions will be similar in spirit to the present version, but may
differ in detail to address new problems or concerns.

  Each version is given a distinguishing version number. If the
Library as you received it specifies that a certain numbered version
of the GNU Lesser General Public License "or any later version"
applies to it, you have the option of following the terms and
conditions either of that published version or of any later version
published by the Free Software Foundation. If the Library as you
received it does not specify a version number of the GNU Lesser
General Public License, you may choose any version of the GNU Lesser
General Public License ever published by the Free Software Foundation.

  If the Library as you received it specifies that a proxy can decide
whether future versions of the GNU Lesser General Public License shall
apply, that proxy's public statement of acceptance of any version is
permanent authorization for you to choose that version for the
Library.
```

### BSD-2-Clause (entities)

Copyright (c) Felix Böhm

```text
Copyright (c) Felix Böhm
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

THIS IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS,
EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

La LGPL complète la GPL 3.0, dont le texte est dans [licenses/GPL-3.0.txt](licenses/GPL-3.0.txt).

### SIL Open Font License 1.1 (Sofia Sans, Commit Mono et les polices des pages et des sites)

```text
Copyright 2019 The Sofia Sans Project Authors (https://github.com/lettersoup/Sofia-Sans) SofiaSans-Italic[wght].ttf: Copyright 2019 The Sofia Sans Project Authors (https://github.com/lettersoup/Sofia-Sans)

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
```

### Apache 2.0 (Draco)

```text
Apache License

Version 2.0, January 2004

http://www.apache.org/licenses/ 

TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

1. Definitions.

"License" shall mean the terms and conditions for use, reproduction, and distribution as defined by Sections 1 through 9 of this document.

"Licensor" shall mean the copyright owner or entity authorized by the copyright owner that is granting the License.

"Legal Entity" shall mean the union of the acting entity and all other entities that control, are controlled by, or are under common control with that entity. For the purposes of this definition, "control" means (i) the power, direct or indirect, to cause the direction or management of such entity, whether by contract or otherwise, or (ii) ownership of fifty percent (50%) or more of the outstanding shares, or (iii) beneficial ownership of such entity.

"You" (or "Your") shall mean an individual or Legal Entity exercising permissions granted by this License.

"Source" form shall mean the preferred form for making modifications, including but not limited to software source code, documentation source, and configuration files.

"Object" form shall mean any form resulting from mechanical transformation or translation of a Source form, including but not limited to compiled object code, generated documentation, and conversions to other media types.

"Work" shall mean the work of authorship, whether in Source or Object form, made available under the License, as indicated by a copyright notice that is included in or attached to the work (an example is provided in the Appendix below).

"Derivative Works" shall mean any work, whether in Source or Object form, that is based on (or derived from) the Work and for which the editorial revisions, annotations, elaborations, or other modifications represent, as a whole, an original work of authorship. For the purposes of this License, Derivative Works shall not include works that remain separable from, or merely link (or bind by name) to the interfaces of, the Work and Derivative Works thereof.

"Contribution" shall mean any work of authorship, including the original version of the Work and any modifications or additions to that Work or Derivative Works thereof, that is intentionally submitted to Licensor for inclusion in the Work by the copyright owner or by an individual or Legal Entity authorized to submit on behalf of the copyright owner. For the purposes of this definition, "submitted" means any form of electronic, verbal, or written communication sent to the Licensor or its representatives, including but not limited to communication on electronic mailing lists, source code control systems, and issue tracking systems that are managed by, or on behalf of, the Licensor for the purpose of discussing and improving the Work, but excluding communication that is conspicuously marked or otherwise designated in writing by the copyright owner as "Not a Contribution."

"Contributor" shall mean Licensor and any individual or Legal Entity on behalf of whom a Contribution has been received by Licensor and subsequently incorporated within the Work.

2. Grant of Copyright License. Subject to the terms and conditions of this License, each Contributor hereby grants to You a perpetual, worldwide, non-exclusive, no-charge, royalty-free, irrevocable copyright license to reproduce, prepare Derivative Works of, publicly display, publicly perform, sublicense, and distribute the Work and such Derivative Works in Source or Object form.

3. Grant of Patent License. Subject to the terms and conditions of this License, each Contributor hereby grants to You a perpetual, worldwide, non-exclusive, no-charge, royalty-free, irrevocable (except as stated in this section) patent license to make, have made, use, offer to sell, sell, import, and otherwise transfer the Work, where such license applies only to those patent claims licensable by such Contributor that are necessarily infringed by their Contribution(s) alone or by combination of their Contribution(s) with the Work to which such Contribution(s) was submitted. If You institute patent litigation against any entity (including a cross-claim or counterclaim in a lawsuit) alleging that the Work or a Contribution incorporated within the Work constitutes direct or contributory patent infringement, then any patent licenses granted to You under this License for that Work shall terminate as of the date such litigation is filed.

4. Redistribution. You may reproduce and distribute copies of the Work or Derivative Works thereof in any medium, with or without modifications, and in Source or Object form, provided that You meet the following conditions:

You must give any other recipients of the Work or Derivative Works a copy of this License; and

You must cause any modified files to carry prominent notices stating that You changed the files; and

You must retain, in the Source form of any Derivative Works that You distribute, all copyright, patent, trademark, and attribution notices from the Source form of the Work, excluding those notices that do not pertain to any part of the Derivative Works; and

If the Work includes a "NOTICE" text file as part of its distribution, then any Derivative Works that You distribute must include a readable copy of the attribution notices contained within such NOTICE file, excluding those notices that do not pertain to any part of the Derivative Works, in at least one of the following places: within a NOTICE text file distributed as part of the Derivative Works; within the Source form or documentation, if provided along with the Derivative Works; or, within a display generated by the Derivative Works, if and wherever such third-party notices normally appear. The contents of the NOTICE file are for informational purposes only and do not modify the License. You may add Your own attribution notices within Derivative Works that You distribute, alongside or as an addendum to the NOTICE text from the Work, provided that such additional attribution notices cannot be construed as modifying the License. You may add Your own copyright statement to Your modifications and may provide additional or different license terms and conditions for use, reproduction, or distribution of Your modifications, or for any such Derivative Works as a whole, provided Your use, reproduction, and distribution of the Work otherwise complies with the conditions stated in this License.

5. Submission of Contributions. Unless You explicitly state otherwise, any Contribution intentionally submitted for inclusion in the Work by You to the Licensor shall be under the terms and conditions of this License, without any additional terms or conditions. Notwithstanding the above, nothing herein shall supersede or modify the terms of any separate license agreement you may have executed with Licensor regarding such Contributions.

6. Trademarks. This License does not grant permission to use the trade names, trademarks, service marks, or product names of the Licensor, except as required for reasonable and customary use in describing the origin of the Work and reproducing the content of the NOTICE file.

7. Disclaimer of Warranty. Unless required by applicable law or agreed to in writing, Licensor provides the Work (and each Contributor provides its Contributions) on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied, including, without limitation, any warranties or conditions of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A PARTICULAR PURPOSE. You are solely responsible for determining the appropriateness of using or redistributing the Work and assume any risks associated with Your exercise of permissions under this License.

8. Limitation of Liability. In no event and under no legal theory, whether in tort (including negligence), contract, or otherwise, unless required by applicable law (such as deliberate and grossly negligent acts) or agreed to in writing, shall any Contributor be liable to You for damages, including any direct, indirect, special, incidental, or consequential damages of any character arising as a result of this License or out of the use or inability to use the Work (including but not limited to damages for loss of goodwill, work stoppage, computer failure or malfunction, or any and all other commercial damages or losses), even if such Contributor has been advised of the possibility of such damages.

9. Accepting Warranty or Additional Liability. While redistributing the Work or Derivative Works thereof, You may choose to offer, and charge a fee for, acceptance of support, warranty, indemnity, or other liability obligations and/or rights consistent with this License. However, in accepting such obligations, You may act only on Your own behalf and on Your sole responsibility, not on behalf of any other Contributor, and only if You agree to indemnify, defend, and hold each Contributor harmless for any liability incurred by, or claims asserted against, such Contributor by reason of your accepting any such warranty or additional liability.

END OF TERMS AND CONDITIONS
```
