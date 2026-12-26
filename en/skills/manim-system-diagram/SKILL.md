---
name: manim-system-diagram
description: Writes a Manim scene (Python) to animate a curve, a queue, a threshold or a line of reasoning with figures, with values calculated in the script, a named font and a render checked frame by frame. Use when you want to show an outage, a rise in load, a threshold or a comparison on video. Do not use to show code that changes or the path of a request with a voice (see motion-canvas-explainer), for an interactive diagram or a brand video.
metadata:
  domain: video-motion
  version: "1.0"
  translated-from: "fr-9dfdc83ebfb7"
---

# An animated diagram with Manim

Manim was born for mathematics. Its strength also serves a product: what is on screen is **calculated**, therefore right, and is redone with one command when the figure changes.

## When to use it

- “Show what happens when a service goes down”, “from what point do we saturate?”.
- Reasoning with figures to present in less than a minute.

## When not to use it

- Nothing is calculated: code that changes, linked boxes, a voice to follow. See `motion-canvas-explainer`.
- The reader has to handle the diagram: a web page suits better.
- Python, Cairo and Pango cannot be installed on the rendering machine.

## Procedure

### 1. Write the claim and its calculation

“Demand exceeds capacity in June.” Then the function or the data that proves it. The script **calculates** the crossing point; it does not place it by eye. If the data is missing, write “example” in the picture.

### 2. Check the installation before the scene

```bash
manim checkhealth
manim -ql --format=png -s scene.py SceneName   # last frame only
```

On Linux, `pycairo` and `manimpango` are compiled: allow for the Cairo and Pango system packages.

### 3. Build with functions, not copies

A `service(name)` function returns a box and its name. Place by relation (`next_to`, `arrange`, `align_to`), not by coordinates. The diagram survives the addition of a fifth service.

### 4. Set the look once

```python
config.background_color = "#050505"
Text.set_default(font="Noto Sans")
INK, QUIET, SIGNAL = "#F5F5F7", "#8E8E93", "#FFB14A"
```

Name the font: otherwise, the rendering changes from one machine to another. One signal color, for one thing only.

### 5. Animate the reasoning

| Idea | Gesture |
|---|---|
| One state becomes another | `ReplacementTransform(a, b)` |
| A value is followed | `ValueTracker` and `always_redraw` |
| Something travels | A dot with `MoveAlongPath` |
| Something goes down | Reduced opacity, then a cross. No explosion |

`run_time` from 0.4 to 1.2 s. End each idea with `self.wait(0.8)`: that is where people understand.

### 6. Look at the frames

Render with `-ql`, extract one frame per second, read them **all**. Look for: cut text, overlapping labels, formula in a fallback font, arrow crossing a box. Then `-qh`.

### 7. Deliver

The script, the exact command, the duration, the source of the figures, what was checked on the frames.

## Examples

### Good: a failure and its detour

> Four boxes: shop, payment A, payment B, bank. A dot follows A. A goes dark and receives a cross. The dot sets off again through B. Caption: “A no longer responds: B takes over.”

Only one thing changes at a time, and the alternative path was visible from the start.

### Good: a calculated threshold

> `demand(month)` is a function of the script. The crossing with 640 is found by search, then marked. The caption takes up the calculated month.

Changing 640 to 800 moves the point and the sentence together.

### Counterexample: a handmade diagram

> Twenty objects placed by coordinates, the default font, a crossing placed “about there”, and the claim “+300%” without data.

The first change breaks everything, and the picture states what nobody calculated.

## Limits and failure modes

- The first rendering is long, the following ones reuse a cache. A strange result after a change: run again with `--disable_caching`.
- `MathTex` requires a LaTeX installation. For one or two symbols, `Text` is enough.
- Two projects bear this name. The scripts here target the Community edition; those of `3b1b/manim` are not compatible.
