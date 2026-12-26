---
name: shader-in-product
description: Puts a shader or a canvas scene into production in an interface without slowing it down or emptying it of meaning. Checks that the effect carries information, sets a GPU budget, requires pausing, a static fallback, reduced motion and complete unmounting. Use when adding WebGL, WebGPU, an animated canvas, a generative background, or when such an effect heats up, leaks or stutters. Do not use for a game, a 3D data visualization or a video.
metadata:
  domain: design
  version: "1.0"
  translated-from: "fr-e88f5b703ec6"
---

# A shader in a product

A shader in an interface is a guest. It shares the graphics card with someone's scrolling, typing and battery. It stays if it says something, and if it knows how to be quiet.

## When to use it

- Adding an animated background, an activity indicator, an image reveal, a glowing border.
- “The fan kicks in”, “scrolling stutters”, “the screen goes black after a few navigations”.
- Reviewing a component that calls `getContext` or `requestAnimationFrame`.

## When not to use it

- A game, a 3D editor, a visualization where the scene **is** the product: the budget and the priorities are the opposite.
- The effect can be done in CSS (`mask`, `conic-gradient()`, `backdrop-filter: blur()`): do it in CSS.

## Procedure

### 1. Write down what the effect says

Complete: “When ___ changes, the effect shows ___.” For an agent: “when it goes from waiting to acting, the shape tightens”.

- The sentence cannot be completed: it is decoration. **Only one per product**, motionless at rest; otherwise drop it.
- A text says the same thing in less space: keep the text **and** the effect. The effect alone is never accessible.

### 2. Choose the cheapest tool

| Need | Tool |
|---|---|
| Line, halo, mask, rotating gradient | CSS |
| Fewer than 2,000 elements, text, sharp shapes | Canvas 2D |
| Calculation per pixel: noise, distortion, field | WebGL 2, one full-screen triangle |
| Simulation, general computing, and a known set of devices | WebGPU, with a fallback |

A 3D library for a single full-screen plane costs more than 100 KB to replace 60 lines.

### 3. Set the budget before writing

- **2 ms per frame** on the weakest machine targeted, not on your own.
- Pixel density capped at 2; 1.5 beyond 800,000 displayed pixels.
- Noise: four octaves at most. Loops bounded by a constant.
- `highp` only for coordinates and time; bring time back within a period, otherwise the pattern degrades after a few minutes on mobile.

### 4. Apply the life cycle contract

1. No frame requested if nothing moves. An effect at rest costs zero.
2. `IntersectionObserver`: stop when off screen. `visibilitychange`: stop in a hidden tab.
3. On return, resume without catching up on the elapsed time.
4. `ResizeObserver` for the size; never read the layout inside the loop.
5. `webglcontextlost`: `preventDefault`, static fallback, rebuild on `webglcontextrestored`.
6. On unmount: cancel the frame, disconnect the observers, delete the program and the buffers, then `WEBGL_lose_context`. A browser keeps about 16 contexts; beyond that, it destroys the oldest one, elsewhere in the page.

### 5. Plan three fallbacks

- **Reduced motion:** a composed still image, not the first frame of the animation.
- **WebGL missing or shader refused:** a CSS background in the same tones. Read `COMPILE_STATUS`.
- **Server-side rendering:** the same background, to avoid a hole on display.

### 6. Prove it

- Mount and unmount 20 times: 0 living contexts, listeners back to the starting number.
- Off screen and at rest: 0 frames requested in one second.
- Average phone, 5 minutes: stable frame rate, lukewarm device.
- Text laid over the effect: contrast measured on **the least favorable frame**.

Without a real device, write “GPU performance not measured”. A headless browser renders on the processor: its figures are worth nothing here.

### 7. Deliver

The sentence from step 1, the tool and its reason, the budget, the fallbacks, the measurements made **and** those that are missing.

## Examples

### Good: agent indicator

> “When the agent goes from listening to acting, the contour lines tighten.” WebGL 2, one triangle, 48 px displayed, density 2: 9,216 pixels. The state is written next to it as text. Reduced motion: one fixed shape per state, still distinct.
> 20 mounts, 0 contexts left. Mobile GPU: not measured.

The effect carries a state, costs little because it is small, and what is missing is admitted.

### Good: effect refused

> Request: particles behind the billing table. The sentence cannot be completed, and the contrast of the text drops from 7:1 to 3.1:1 when a light particle passes behind it. **Refused.** Suggested instead: the paid row fades in 200 ms.

Say no with a measurement, and suggest what meets the need.

### Counterexample: the living background

> A `ShaderMaterial` in a full 3D scene, full screen, `setPixelRatio(window.devicePixelRatio)`, permanent loop, no unmounting. “To bring the home page to life.”

On a screen of density 3, nine times more pixels than at density 1. The loop runs behind a hidden tab, each navigation leaves a context behind, and “bring to life” does not complete the sentence.

## Limits and failure modes

- The budgets are starting points. A page that scrolls at 120 Hz has only 8 ms per frame for everything.
- `WEBGL_lose_context` frees quickly but makes the canvas unusable: create a new one on each mount, especially with React's double mounting in development.
- Some drivers accept a shader and render it wrong (precision, loops). Keep a fallback that can be forced remotely.
- Risk of excess: refusing every effect. One strong, sober scene can be the signature of the product.
