# Motion and rendering engines

[Français](README.md)

Fourteen open source engines, and two or three recipes for each. No engine is copied here: the ones that run in a page come from npm, the others are installed from their own site.

| File | Role |
| --- | --- |
| `<engine>/fiche.json` | License, strengths, limits, needs it covers, list of recipes |
| `<engine>/<recipe>.ts` | The code the site shows, runs and lets people copy |
| `weights.json` | Weights measured by `node scripts/measure-engines.mjs --write` |

## Write a recipe

A page recipe exports `mount(host, { still })` and returns a function that removes everything it added: elements, listeners, loops. It loads its engine with `import()`. A React recipe exports a default component.

`still` is true when the person asks for less motion. The recipe then shows its final state, with no loop.

`node scripts/check-recipes.mjs` runs each recipe in a browser, removes it, verifies that its loop has stopped, then starts again under reduced motion.

## Films

On the engines page, every card plays its first recipe, filmed by `node scripts/make-films.mjs`: the engine itself only loads on its own page.

`motion-canvas/`, `remotion/` and `manim/` don't run in a page. Their packages are not installed by this repository. The render command is on each sheet, and the resulting film is in `apps/showcase/public/renders/`.

A film shows text: it exists in French in that folder, and in English in `renders/en/`, under the same name. Changing a sentence in a recipe therefore means making both again, in 960 × 540, with their poster in WebP. The English code is the one shown on the English page of the engine.

Remotion has its own license: free for a single person or a company of up to three employees, paid beyond that.

<!-- fr: 293ed9fb1c43 -->
