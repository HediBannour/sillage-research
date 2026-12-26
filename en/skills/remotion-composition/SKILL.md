---
name: remotion-composition
description: Writes or fixes a Remotion composition that renders the same video every time, with data passed as props, a calculated duration, fonts and media loaded in time, and the license question settled first. Use when creating a video in React with Remotion, when a render flickers, jumps or differs from the preview, or when you want one video per customer. Do not use for an animation in a web page, or for Motion Canvas or Manim.
metadata:
  domain: video-motion
  version: "1.0"
  translated-from: "fr-c4ac2bd5c398"
---

# Remotion composition

Remotion renders each frame **separately**, in several tabs, out of order. Anything that depends on passing time, on chance or on a late load will produce a wrong film. Almost all failures come from there.

## When to use it

- A video written in React, a template fed with data.
- “The preview is fine, the rendered file flickers.”

## When not to use it

- An interface animation: `motion-tool-choice`.
- The plan does not exist yet: start with `video-scene-plan`.

## Procedure

### 1. Settle the license before the code

Remotion is free for a person on their own, a nonprofit or a company of **three employees at most**. Beyond that, a company license is required. Ask, write it in the answer, and read the repository's `LICENSE.md` again, because the terms change from one major version to the next.

### 2. Derive everything from the frame number

```tsx
const frame = useCurrentFrame();
const { fps } = useVideoConfig();
const opacity = interpolate(frame, [0, 0.4 * fps], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
```

- Write durations in **seconds multiplied by `fps`**, never in bare frames.
- Always bound with `clamp`, otherwise the value goes on after the end.
- A `<Sequence from={…}>` resets the counter to zero for what it contains.

| Forbidden | Why | Instead |
|---|---|---|
| `transition`, `@keyframes`, `animate-*` | Each frame is rendered alone | `interpolate` or `spring` |
| `Math.random()`, `Date.now()` | Changes from one tab to another | `random("seed")`, a date in the props |
| `setTimeout`, an animating `useEffect` | Real time does not exist | The frame number |
| Bare `<img>` and `<video>` tags | The frame leaves before they load | `<Img>`, `<Video>` from `@remotion/media` |

### 3. Load before rendering

Font, data and images hold back the capture with `delayRender()` then `continueRender()`, or load in `calculateMetadata`. Local files go through `staticFile("…")`.

### 4. Separate the template from the data

Everything that changes between two videos is a prop, serializable to JSON. `calculateMetadata` calculates the duration from these props: a list of three rows does not last as long as a list of nine.

### 5. Test the awkward data

Before the series, render a still frame for: the longest name, a null value, zero rows, the maximum number of rows, a negative number.

```bash
npx remotion still <entry> <Composition> test.png --frame=90 --props=./long-case.json
npx remotion render <entry> <Composition> output.mp4 --props=./customer.json
```

### 6. Look at the file, not the preview

Render, then open three frames: the first, the middle of a transition, the last. The first often serves as the thumbnail: it must not be empty.

### 7. Deliver

The code, the commands, the list of cases tried, what was not rendered, and the license situation.

## Examples

### Good: a list of unknown length

> `calculateMetadata`: 1.5 s of opening, 0.8 s per row, 1.5 s of ending. Beyond seven rows, “and 4 more” is displayed. Tried with 0, 1, 7 and 11 rows. Case 0 has a sentence of its own.

The template survives real data.

### Good: finding the flicker

> Symptom: dots jump at every frame. Cause: `Math.random()` in the render, so a new position per frame. Fix: ``random(`dot-${i}`)``. Check: two renderings of frame 40 are identical byte for byte.

The proof is a comparison, not an impression.

### Counterexample: a web page in disguise

> A component with `className="animate-fade-in"`, a `useEffect` that counts with `setInterval`, and a Google font loaded in the CSS.

The preview looks fine because it plays in real time. The final file shows frozen text in a fallback font.

## Limits and failure modes

- Rendering opens a browser: on a small machine, lower `--concurrency` before blaming the code.
- A long video with many blurs or shadows can take minutes. Render at half size first with `--scale=0.5`.
- The API evolves quickly. Check the component names in the documentation of the installed version.
