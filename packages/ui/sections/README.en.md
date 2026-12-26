<!-- Généré par `pnpm catalog` : modifier les fiches, pas ce fichier. -->

# Web Sections

[Français](README.md)

Whole pieces of a page that answer to scroll, hover and touch. Plus ways to show projects.

## On scroll

| Component | What it does | Tags |
|---|---|---|
| [`ChapterStack`](./chapter-stack.tsx) | Sheets that land on top of each other as you scroll. The edge of each one stays visible, as in a folder. | Scroll, List |
| [`CurtainReveal`](./curtain-reveal.tsx) | The end of a page lifts like a curtain, and uncovers what was waiting beneath. | Scroll |
| [`ExplodedView`](./exploded-view.tsx) | An object that comes apart as you scroll: its layers spread out, and each one is named when its turn comes. | Scroll, 3D, CSS only |
| [`ReadingLight`](./reading-light.tsx) | A sentence that lights up word by word at the pace of the scroll. Unlit, it can already be read. | Scroll, Text |
| [`SidewaysTrack`](./sideways-track.tsx) | Scrolling down moves a row sideways, in step with the finger. | Scroll, Keyboard, List |
| [`ZoomThrough`](./zoom-through.tsx) | A small window opens between the two halves of a title, until it takes the whole screen. | Scroll, Image, Text |

## On hover and touch

| Component | What it does | Tags |
|---|---|---|
| [`DepthHero`](./depth-hero.tsx) | A first screen in several layers. The title passes behind the front one, and everything parts a little when you move. | Pointer, Scroll, Image |
| [`ExpandingPanels`](./expanding-panels.tsx) | Panels side by side. The one you approach takes the space, the others keep their title upright. | Pointer, Keyboard, Image |
| [`ProjectDeck`](./project-deck.tsx) | A deck of cards. Push the first one aside with a gesture, it goes back underneath, and the next was waiting. | Gesture, Keyboard, Image |
| [`XrayLens`](./xray-lens.tsx) | A lens that follows the hand and shows the inside of what it passes over. A button opens everything. | Pointer, Image, Keyboard |

## Showreels and projects

| Component | What it does | Tags |
|---|---|---|
| [`ProjectIndex`](./project-index.tsx) | A list of names. The project image follows the hand, and slides to the next one like a film strip. | Pointer, Keyboard, Image, List |
| [`ReelPlayer`](./reel-player.tsx) | A showreel in chapters. You can see the time, jump from one piece of work to another, and one key stops everything. | Image, Keyboard, Waiting |
| [`ReelWall`](./reel-wall.tsx) | A wall of work, seen at an angle, scrolling slowly. The piece you approach stands out, and everything stops for it. | 3D, Image, Pointer, Keyboard |
| [`ScreenShowcase`](./screen-showcase.tsx) | A tilted screen straightens up as you scroll, then the page it shows scrolls in turn. | Scroll, 3D, Image |

Each component has its sheet in `<name>.meta.json`: when to use it, when to avoid it, accessibility, keyboard.
