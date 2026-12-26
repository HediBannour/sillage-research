<!-- Généré par `pnpm catalog` : modifier les fiches, pas ce fichier. -->

# CSS Transitions

[Français](README.md)

Pure CSS, one file per transition. Each one answers a question your screen raises.

## Entrances

| Transition | The question it answers | Lines |
|---|---|---|
| [`blur-focus`](./blur-focus/transition.css) | What should I do now? | 31 |
| [`clip-reveal`](./clip-reveal/transition.css) | Which image has just opened? | 39 |
| [`dialog-lift`](./dialog-lift/transition.css) | What do I have to decide before going on? | 61 |
| [`fade-rise`](./fade-rise/transition.css) | Where do I start in what has just arrived? | 38 |
| [`popover-origin`](./popover-origin/transition.css) | Where does this menu come from? | 45 |
| [`row-insert`](./row-insert/transition.css) | What has just appeared in this list? | 51 |
| [`skeleton-pulse`](./skeleton-pulse/transition.css) | Is it stuck? | 35 |
| [`text-stagger-line`](./text-stagger-line/transition.css) | Which sentence should be read first? | 34 |

## Exits

| Transition | The question it answers | Lines |
|---|---|---|
| [`curtain-slide`](./curtain-slide/transition.css) | Have I really changed place? | 73 |
| [`grain-fade`](./grain-fade/transition.css) | Is it the same series, one image further? | 57 |
| [`sheet-recede`](./sheet-recede/transition.css) | Have I left the page, or am I still on it? | 74 |
| [`skeleton-resolve`](./skeleton-resolve/transition.css) | Is it loading, or is it empty? | 54 |
| [`toast-glide`](./toast-glide/transition.css) | Did it work? | 66 |

## State changes

| Transition | The question it answers | Lines |
|---|---|---|
| [`accordion-unfold`](./accordion-unfold/transition.css) | Where is the rest of this question? | 73 |
| [`digit-roll`](./digit-roll/transition.css) | By how much has this number changed? | 38 |
| [`icon-morph`](./icon-morph/transition.css) | Does this button still do the same thing? | 65 |
| [`icon-swap`](./icon-swap/transition.css) | Was my click taken into account? | 41 |
| [`indicator-stretch`](./indicator-stretch/transition.css) | Is it the same selection that has moved? | 51 |
| [`label-swap`](./label-swap/transition.css) | Where is the action I just started? | 44 |
| [`mask-wipe`](./mask-wipe/transition.css) | What changed between these two versions? | 49 |
| [`reorder-flip`](./reorder-flip/transition.css) | Where did my row go? | 37 |

## Hover

| Transition | The question it answers | Lines |
|---|---|---|
| [`avatar-spread`](./avatar-spread/transition.css) | Who exactly is here? | 48 |
| [`button-shimmer`](./button-shimmer/transition.css) | Which of these buttons is the right one? | 45 |
| [`image-zoom-in`](./image-zoom-in/transition.css) | Does this image open? | 47 |
| [`magnetic-hover`](./magnetic-hover/transition.css) | Am I close enough to click? | 66 |
| [`underline-glide`](./underline-glide/transition.css) | Do these words lead anywhere? | 31 |

## Scroll

| Transition | The question it answers | Lines |
|---|---|---|
| [`parallax-depth`](./parallax-depth/transition.css) | What is in front? | 37 |
| [`scroll-progress`](./scroll-progress/transition.css) | How much do I have left to read? | 68 |
| [`sticky-reveal`](./sticky-reveal/transition.css) | Which page am I reading? | 51 |

## Gestures

| Transition | The question it answers | Lines |
|---|---|---|
| [`badge-pop`](./badge-pop/transition.css) | Is this new since a moment ago? | 36 |
| [`check-draw`](./check-draw/transition.css) | Is this task really finished? | 79 |
| [`error-nudge`](./error-nudge/transition.css) | Why did my form not go through? | 50 |
| [`scale-settle`](./scale-settle/transition.css) | Is my card properly in place? | 37 |

One folder per transition: `transition.css` (to copy), `markup.html` (the expected structure), `fiche.md` (when, when not, the detail that matters). The variables sit on `:root`, prefixed with the name of the transition; the `--sr-*` ones are optional and always followed by a fallback.
