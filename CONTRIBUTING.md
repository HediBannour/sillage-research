# Contributing

[Français](CONTRIBUTING.fr.md)

A good contribution solves one precise problem, and doesn't look like what an AI produces when nobody guides it. Before a large piece of work, open a discussion: two sentences are enough.

## Getting started

```bash
pnpm install
pnpm dev:en     # the site, with every piece running (pnpm dev for the French one)
pnpm check      # every check that needs no browser
```

The family `README`s, `registry/`, `llms.txt`, `llms-full.txt`, `THIRD_PARTY_LICENSES.md`, `docs/SAAS_100_PLAN.md`, `packages/ui/index.ts`, and the scripts and sample files in `en/skills/` are **generated** by `pnpm catalog`. Don't edit them by hand.

The source is in French, comments included. The code, the props, the file names and the ids used in examples are in English. You only speak one of the two languages? Send yours and say so: someone will write the other.

## Add a component or an effect

1. `packages/ui/<category>/<name>.tsx`: one exported function, one `<Name>Props` interface with a comment on every prop. No import other than React, `../lib` and `../hooks`. A displayed value goes in a `<bdi>` tag, so that it still reads correctly from right to left.
2. `packages/ui/<category>/<name>.meta.json`: when to use it, when to avoid it, the detail that matters, accessibility, keyboard, tags.
3. `apps/showcase/src/demos/<name>.demo.tsx`: the Studio controls, the presets, and `usage`, which writes the example people copy.
4. The catalog card plays, on its own, what the piece does: see [just below](#the-card-plays-by-itself). Its framing is the `mini` field of the sheet: `width`, `zoom`, or `fill` for a scene that takes all the space. A `zoom` above 1 needs a `width`.
5. `pnpm catalog`, then `pnpm check:copies <name>`: what people copy has to work on its own.
6. The situations that break components have their own bench: a scene in `apps/showcase/cases/`, what is expected of it in `scripts/cases/`. `pnpm check:cases` replays them all. The sheet shows how many checks operate the component: zero is not accepted.
7. `pnpm weigh` weighs the component. Its weight is shown on its sheet, and a check refuses to let it grow by more than 10% without being weighed again.
8. Does it use something missing from Chrome 123, Firefox 128 or Safari 17.5? Declare it in `scripts/lib-needs.mjs`, with what people see without it.
9. `pnpm english` lists the texts still waiting for their English: see [below](#english).
10. Once the site is built and open, `node scripts/make-share.mjs <name>` photographs the image shown when someone shares its page.

### The card plays by itself

Nobody should have to click to find out what a piece is for. As soon as a card is on screen, a drawn hand uses it the way a person would: it presses, types, drags, chooses. Under reduced motion, the card stays on its most telling state.

| The piece | What to write |
|---|---|
| moves on its own | nothing |
| waits for a gesture | `act`, in the demo: the list of gestures. What the hand can do is in [`hand.tsx`](apps/showcase/src/vignettes/hand.tsx) |
| follows the pointer endlessly | `act: endless(…)` |
| draws itself on arrival | `draws: true`: it waits until someone looks |
| unfolds on its own before being used | a scene of its own, with `useRise` |
| lights up through `:hover` | `useHover`: a drawn hand doesn't hover as far as the browser is concerned |
| can't be understood from its demo | a scene in `apps/showcase/src/vignettes/` |

- A target is named by its role and its rank, never by its text: the gesture serves both languages.
- A card is inert, and several play at once. A piece that listens to `document` or `window` ignores what comes from elsewhere with `concerns`, and opens its windows with `openDialog`: both are in `packages/ui/lib`.
- `pnpm check:alive <family>` watches every card play while someone types in the page. A card takes neither their focus, nor their place, nor their clipboard.

### What every component respects

| Subject | Rule |
|---|---|
| Root | It accepts every attribute of its tag, plus `ref`, `style` and `className`. A starting position or size is written `[:where(&)]:w-80`: the `className` of the person using it always wins. |
| Texts | A single `LABELS` constant and a `labels` prop. No displayed word anywhere else in the code. Their English goes in `packages/ui/labels.en.ts`, in the same order: without it, `pnpm catalog` stops. Numbers and dates follow `locale`. |
| Colors | What the person chooses, holds or starts, and its progress: `mark` and `on-mark`. That is where a brand color goes. Content and data: `ink`. Never any text in `text-mark`: only a 3:1 contrast is guaranteed for it. The backdrop of a window is `veil`. |
| Names | `open` and `onOpenChange`, `value` and `onChange`, `defaultValue`. A chart takes `data` and `series`. |
| Fields | `id`, `name`, `required` and `disabled` go to the real field: the component works inside a form. |
| Heights | What sits in the flow of the page is measured in `svh`, what floats above it in `dvh`. On a phone, the browser bar folds away while someone reads: `dvh` changes then, and the rest of the page would jump. An `@media (max-height)` threshold crossed at that moment would change the page the same way: `30rem` for a phone held sideways, a formula in `svh` for the rest. |
| Windows | Focus goes back where it came from, and `Esc` only closes the window on top. `contained` keeps the piece inside its parent, for a demonstration. |
| Promises | An action refused by the server gives back what was written, and says so. |
| Server rendering | `"use client"` on the first line. No time and no randomness read during render. The site writes every page ahead of time, without a browser: a piece that can't do it stops `pnpm build`. |

An animated effect goes through `packages/ui/lib/canvas-surface.ts`. It stops when off screen, caps the density at 2, releases its context, and keeps a still image under reduced motion.

## Add a CSS transition

A `craft/transitions/<name>/` folder with three files:

- `transition.css`: variables on `:root`, prefixed with the name of the transition; every `--sr-*` has its fallback; one `prefers-reduced-motion` block.
- `markup.html`: the smallest structure it expects.
- `fiche.md`: the question the transition answers, and when not to use it.

Then a demo in `apps/showcase/src/demos/transitions/`.

## Add a skill

A `skills/<domain>/<name>/` folder:

- `SKILL.md`: when to use it, when not to use it, the procedure, two good examples, one counter-example, the limits.
- `eval.json`: five realistic requests with criteria that can be verified, including one where the skill **must not** apply. A request never reuses the example of the skill, and gives today's date when a deadline depends on it.
- `en/skills/<name>/SKILL.md`: the same method in English. Its scripts are copied there automatically.

No figure without a source. `pnpm check:skills` checks the format, not the substance. The first case is the one that gets measured: the rules are in [`bench/`](bench/README.en.md).

## Add a site, a page, a demo, a kit or an engine

- A SaaS site: `packages/saas-sites/<name>/` with `page.tsx` and `site.json` (field, opening, three principles, prompt). It starts from a real site in its field, which it names, and takes no code, no text, no logo and no image from it. Its name, customers and prices are invented, and the page says so. Its colors, fonts and corners all sit in `LOOK`, at the top of the file; the shared bricks are in `packages/saas-sites/kit/`. No other opening and no other sequence of sections may look like it: a test compares the hundred. Its idea can be touched in the `demo` section. With the site built and running, `node scripts/check-sites.mjs --only=<name>` goes through it, and `--lecture` reads every screen again.
- A page: `packages/pages/<name>/` with `page.tsx` and `page.json` (niche, art direction, palette, what to keep and what to replace). It has an identity of its own: no variable from the repository, and an idea no other page has. Its shared tools are in `packages/pages/lib/`, its fonts are declared in `fonts.json` with their license. The scene is composed on `100svh` and keeps drawing down to `100lvh`: the browser bar folds away without moving anything. Its root carries `text-balance`: `text-pretty` sometimes adds a line in Safari, and the bottom of a tightly composed screen falls out of the frame. Shapes, lights and sounds are computed; real data cites its source, the rest says it is invented. With the site built and running, `node scripts/check-futures.mjs --only=<name>` goes through it.
- A demo: `packages/demos/<number>-<name>.json`. It shows an existing component and explains the gesture: where the idea comes from, why it works, when to avoid it.
- A kit: `packages/saas-kits/<name>/` with `kit.json` and `src/`. It is built with the components of the repository, and no other package. It has a single door to the server: one prop, described by a type. Without it, `sample.ts` answers in its place, and gets deleted once the door is written. `node scripts/check-kits.mjs` opens each of its situations.
- An engine: `packages/motion-hub/<name>/`, with its sheet and its recipes. The guide is in [`packages/motion-hub`](packages/motion-hub/README.en.md). Read its license and those of its dependencies before anything else: `pnpm catalog` stops if a GPL or LGPL package comes in.

The card of a site, a page, a kit or an engine plays a film of a few seconds, silent and looping. Its tour is written in `scripts/films.mjs`: scroll, press, pull a slider, bring the camera closer. With the site built and running, `GPU=1 node scripts/make-films.mjs <name>` photographs the poster and shoots the film in both languages; it needs `ffmpeg`. Do it again whenever the piece changes its look.

## English

The site, the sheets, the kits and the skills exist in both languages. Nothing is translated on the fly: each French text has its English, written once.

| What you write | Where its English goes |
|---|---|
| An interface text of a component | `packages/ui/labels.en.ts` |
| Everything else in the code, the sheets and the kits, comments included | a dictionary in `en/`, one per subject: the key is the French text, to the letter |
| The method of a skill and its references | `en/skills/<name>/`, written by hand |
| A document | the same name, ending in `.en.md`, next to it; the ones the site shows are in `en/`. At the root it is the other way around: the English has the short name, the French ends in `.fr.md` |

- `pnpm english` lists what is missing, with the dictionary and the line concerned. `pnpm check:english` verifies that nothing is left, and that the translated code still compiles.
- A document and a skill carry the fingerprint of the French they translate. If the French changes, the check says so: reread the English, then write the new fingerprint in it.
- A French official paper keeps its name in italics between parentheses, next to the English words: `certificate of employment (*certificat de travail*)`.
- A short word sometimes has two meanings: “Entrée” is `Enter` on a key, and `Input` on a synthesizer. The second translation goes in `only`, at the bottom of the dictionary, under the folder where it applies.
- Write the English, don't trace it. A sentence translated word for word is spotted at once.

## Before you send it

**What gets a proposal turned down**

- [ ] A gradient, a glow or a color that says nothing. The interface is black, gray and white; color comes from the effect, the data or a state.
- [ ] An animation that runs while nothing is working.
- [ ] A rise-on-scroll entrance, a card that lifts without being clickable.
- [ ] `transition: all`, or a hard-coded color, duration or curve.
- [ ] “Lorem ipsum”, “Item 1”, “John Doe”, an invented figure presented as true.
- [ ] Code, text or an image taken from elsewhere without a compatible license or a credit.

**What it has to show**

- [ ] It can be used entirely with the keyboard, with a visible focus.
- [ ] It has its empty, pending and error states whenever they exist.
- [ ] It fits in 320 px and reads from right to left.
- [ ] It works on a black background and on a light one.
- [ ] Under reduced motion, the information still gets through.
- [ ] I removed at least one ornament, and the screen is just as clear.

The full list is in [`craft/anti-slop.md`](en/anti-slop.md), the rules of motion in [`craft/motion.md`](en/motion.md).

## Checks

| Command | What it verifies |
|---|---|
| `pnpm typecheck`, `pnpm lint`, `pnpm test` | strict types, rules, pure functions |
| `pnpm check:tokens` | contrasts computed in both modes, unknown variables, hard-coded colors |
| `pnpm check:skills` | the format of the skills and of their cases |
| `pnpm check:english` | nothing is missing in English, nothing is left over, and the translated code compiles |
| `pnpm check:typo` | the typography of the French texts on screen: apostrophes, spaces before punctuation |
| `pnpm check:pages` | every built page, without a browser: titles, links, share images, language, weight |
| `pnpm check:copies` | every file copied from the site, in a brand new project |
| `pnpm check:alive` | every card plays, on its own, what its piece does, takes nothing from the visitor, and keeps still under reduced motion |
| `pnpm check:cases` | the edge cases: foreign keyboard, refused promise, empty list, two fingers, imposed position and size. With `--lent`, React redraws late, as on a busy machine |
| `pnpm check` | all of the above, except the edge cases and the display of the copies |
| `pnpm check:all` | the same, then the built site in a real browser: journeys, pages, gestures, edge cases, reading direction, kits, futuristic pages, recipes, effects, English site (Chrome or Chromium required) |
| `GPU=1 pnpm check:all` | the same, with the graphics card: three times faster, and the smoothness of the pages measured at the end |
| `pnpm check:all --serie=kits` | the built site, then that series alone. An unknown name gives the list. Continuous integration hands one to each machine |
| `node scripts/check-engines.mjs` | the pages and the main gestures in Firefox and WebKit, if Playwright has installed them |
| `node scripts/check-futures.mjs --safari` | the futuristic pages at phone and tablet sizes, in WebKit, if Playwright has installed it |
| `pnpm --filter @sillage/telemetry check` | the counter, with forty fake browsers, on your machine |

Contributions are published under the project's MIT license.

<!-- fr: ab00ef80de6a -->
