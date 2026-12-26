---
name: loop-export-weight
description: Chooses between CSS, SVG, WebM, MP4, animated WebP and GIF for a short loop, then tunes size, frame rate and compression until a measured weight budget is met. Use when an animation must go into a page, a README, an email or a messaging app, or when a GIF weighs several megabytes. Do not use for a long video with sound, or to choose the library that makes it (see motion-tool-choice).
metadata:
  domain: video-motion
  version: "1.0"
  translated-from: "fr-5597d62b59ce"
---

# The right format for a loop

A six-second GIF often weighs ten times as much as the same content in MP4. The format is chosen from **the place where it will be played**, not from habit.

## When to use it

- “My GIF weighs 14 MB”, a loop for a README, a page or an email.

## When not to use it

- The animation does not exist yet: `motion-tool-choice` chooses what to make it with.
- The animation can be done in CSS: a loader, a hover. No file will be lighter.
- Long video, or video with sound: an ordinary video player.

## Procedure

### 1. Ask where it will be played

| Place | First choice | Fallback |
|---|---|---|
| Web page | `<video autoplay muted loop playsinline>` in WebM or MP4 | Still image as `poster` |
| GitHub README | MP4 uploaded in the editor, or GIF | Image with a link |
| Email | Still image with a play button | GIF, complete first frame |
| Messaging app | MP4 | GIF |
| Simple shape, two colors | SVG or CSS | — |

Many email programs show only the **first frame** of a GIF: it has to be enough.

### 2. Set a budget

Web page: 500 KB, below the fold and loaded on demand. README: 3 MB. Email: 1 MB. If the loop is the main image of the page, measure its effect on display time.

### 3. Reduce in this order

Each step gains more than the next. Measure after each one.

1. **Duration**: cut the waiting. Three seconds are often enough.
2. **Dimensions**: the displayed size, at double at most. Dividing the width by two divides the pixels by four.
3. **Frame rate**: 30 for a video, 12 to 20 for a GIF.
4. **Colors** (GIF): 64, then 32. A plain background compresses well, a gradient very badly.
5. **Quality**: last.

### 4. Export

```bash
ffmpeg -i source.mov -an -vf "scale=1280:-2,fps=30" -c:v libx264 -crf 26 -pix_fmt yuv420p -movflags +faststart loop.mp4
ffmpeg -i source.mov -an -vf "scale=1280:-2,fps=30" -c:v libvpx-vp9 -crf 34 -b:v 0 loop.webm
ffmpeg -i source.mov -vf "fps=15,scale=640:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=bayer:bayer_scale=4" loop.gif
```

### 5. Close the loop

The last frame must lead to the first: same position, same speed. Otherwise, end with a one-second pause rather than with a jump.

### 6. Respect people

- Reduced motion requested: show the still image, do not start playback.
- More than five seconds of automatic movement: a pause button.
- Fewer than three flashes per second, always.
- Alternative text that says what is seen.

### 7. Deliver

A table: format, dimensions, frame rate, measured weight. The chosen format and the code to insert it.

## Examples

### Good: 14 MB turned into 280 KB

> Interface capture, 9 s, 1920 pixels, a 14 MB GIF on a page. Cut to 4 s, 1280 pixels, 30 frames per second, MP4: 280 KB. `poster` of 31 KB, playback only when on screen.

The gain comes first from the duration and the format.

### Good: keeping the GIF

> A README also read in a package registry that does not show videos. GIF of 640 pixels, 12 frames per second, 32 colors, 1.1 MB. A first frame that speaks for itself.

The place imposes the format, the budget settles the rest.

### Counterexample: lowering the quality first

> Same duration, same size, quality at its lowest: 9 MB, and the text has become unreadable.

The weakest lever was used first.

## Limits and failure modes

- The orders of magnitude depend on the content: a film of snow will never compress like an interface.
- Autoplay requires the absence of sound and can be blocked in energy saving mode. Provide the `poster`.
- A transparent file needs separate treatment depending on the browser: try it on the real ones.
