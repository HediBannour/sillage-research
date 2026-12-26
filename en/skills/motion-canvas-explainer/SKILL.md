---
name: motion-canvas-explainer
description: Builds an explanatory film with Motion Canvas (code that changes, the path of a request, architecture) where each movement matches an idea and is tied to the voice by named events, not by guessed seconds. Use when explaining code, a protocol or a system on video with a voice. Do not use for a curve or a calculated threshold (see manim-system-diagram), videos in series from data (see remotion-composition), or to animate a page.
metadata:
  domain: video-motion
  version: "1.0"
  translated-from: "fr-8f2375210e9a"
---

# A filmed explanation with Motion Canvas

A Motion Canvas scene is a function that moves forward. `yield*` means “play this, then go on”. Well written, it reads like the explanation itself.

## When to use it

- “Explain this fix”, “show how our cache works”, an article that needs two minutes of film.

## When not to use it

- One video per customer or per version: `remotion-composition`.
- A curve or a mathematical demonstration: `manim-system-diagram`.
- A still diagram is enough: if nothing changes in the explanation, animate nothing.

## Procedure

### 1. Write the explanation first

The text of the voice, out loud, then mark each place where **the picture has to change** for the sentence to be true. These places become the events. Fewer than eight per minute.

### 2. Name the events

```tsx
yield* waitUntil("request leaves");
yield* chain(packet().position(cache, 0.6), hit().opacity(1, 0.2));
yield* waitUntil("cache answers");
```

`waitUntil("name")` appears in the editor, where you drag the moment along the audio track. No guessed `waitFor(3.14)`. If the voice is recorded again, you move the markers, not the code.

### 3. Give each object an identity

An object keeps its place, its color and its name from beginning to end. It **moves**; it does not disappear to reappear elsewhere. Only one bright color, reserved for what the current sentence is about.

### 4. Move for a reason

| What the sentence says | Movement |
|---|---|
| “sends”, “goes through” | A dot follows a link |
| “becomes” | The same shape changes |
| “contains” | A box opens around it |
| “replaces” | The old one goes dark, the new one takes its exact place |

Entrances and exits between 0.2 and 0.6 s. `all()` for what is a single idea, `chain()` for a cause then its effect.

### 5. Show code without drowning people

- Eight to twelve lines on screen, a font of at least 28 pixels in 1080p.
- Change with `insert`, `remove`, `replace`: the unchanged lines stay in place.
- One line in question, the others at 30% opacity, **not** the other way round.

### 6. Test three times

Without sound: is the order understood? On a phone: can the code be read? At 1.5 speed: is a step skipped?

### 7. Deliver

The scene, the list of events facing the text of the voice, the chosen exporter (video with FFmpeg, or image sequence), and the total duration.

## Examples

### Good: a failure in three events

> “The request leaves”: a dot leaves the browser. “The cache does not know”: the dot stops, the box stays empty. “It asks the database, then remembers”: the dot goes on, and a copy stays in the box.

The second half replays the same scene with the box full: the dot stops on the way. The saving can be seen.

### Good: a two-line fix

> Nine lines displayed. `replace` changes the condition, the eight others do not move. The event “the limit is included” lights up the value 100 in the example on the right.

People read a difference, not two files.

### Counterexample: everything moves

> The boxes bounce in, the arrows blink, every word of the voice appears on screen, the camera rotates.

Nothing points to what should be looked at. The movement has replaced the explanation.

## Limits and failure modes

- Rendering starts from the editor. For a pipeline with nobody in front of the screen, another tool suits better.
- The releases are becoming rare: the latest one published at the time of writing is 3.17.2, from December 2024. Pin the version and write it in the project.
- The final file only contains the audio if the track is declared in the project and the option is turned on at export.
