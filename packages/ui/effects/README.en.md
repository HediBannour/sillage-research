<!-- Généré par `pnpm catalog` : modifier les fiches, pas ce fichier. -->

# Effects & 3D Shaders

[Français](README.md)

Light, matter and depth, computed on screen. Every effect pauses when it is out of view.

## Light and matter

| Component | What it does | Tags |
|---|---|---|
| [`AuroraRibbonShader`](./aurora-ribbon-shader.tsx) | A ribbon of light that folds slowly, at very low intensity, behind a title or a figure. | Shader |
| [`BorderBeam`](./border-beam.tsx) | A thin line that follows the border of its parent: it runs around during work, or measures progress. | Canvas, Waiting |
| [`BrushedMetal`](./brushed-metal.tsx) | A brushed metal whose reflection turns with the pointer, across the scratches, like on a real machined part. | Shader, Pointer |
| [`DitherImage`](./dither-image.tsx) | An image printed with the ink of the page: newspaper dots, grain, engraved lines or characters. A lens gives it its colors back. | Shader, Image, Pointer |
| [`HoloCardTilt`](./holo-card-tilt.tsx) | A card that tilts under the pointer, with the reflection running across an engraved metal. | Shader, 3D, Pointer |
| [`LiquidChromeSphere`](./liquid-chrome-sphere.tsx) | A ball of liquid metal lit as in a studio: its reflections turn and its surface rises toward the pointer. | Shader, 3D, Pointer |
| [`LiquidGooey`](./liquid-gooey.tsx) | A mass of liquid whose drops merge and tear apart. The pointer carries one away, a press pushes the others back. | Shader, Pointer |
| [`ModelStage`](./model-stage.tsx) | A glTF model straight out of Blender, on a turntable: you spin it, it keeps its momentum. | 3D, Gesture, Keyboard |
| [`OpticalGlassPrism`](./optical-glass-prism.tsx) | A turning block of glass: it bends the threads stretched behind it, and barely separates their colors. | Shader, 3D, Pointer |

## Grain and gradients

| Component | What it does | Tags |
|---|---|---|
| [`DitherGradient`](./dither-gradient.tsx) | A gradient that ripples, rendered in dots as on a two-color screen. | Shader, Pointer |
| [`FlutedGlass`](./fluted-glass.tsx) | Two slow lights seen through fluted glass. The pointer carries a third. | Shader, Pointer |
| [`GrainVeil`](./grain-veil.tsx) | Film grain laid over whatever you want, in CSS alone. It breaks the bands of a gradient and gives texture to a flat color. | CSS only, Image |
| [`MeshGradient`](./mesh-gradient.tsx) | Three lights that blend over a background and drift slowly, with the grain of photo paper. | Shader, Pointer |
| [`SilkFolds`](./silk-folds.tsx) | Draped fabric with a breath passing under it. The hand presses on it, the folds part. | Shader, Pointer |
| [`WindowLight`](./window-light.tsx) | The light of a window on a wall, with the shadow of a branch. The hour changes its slope and its tint. | Shader |

## Backgrounds and fields

| Component | What it does | Tags |
|---|---|---|
| [`ContourField`](./contour-field.tsx) | The contour lines of a terrain that breathes. The pointer raises a hill in it. | Shader, Pointer |
| [`KineticDotMatrix`](./kinetic-dot-matrix.tsx) | A sheet of dots in perspective. The pointer leaves a wake in it, whose height follows its speed. | 3D, Pointer, Canvas |
| [`MagneticFieldLines`](./magnetic-field-lines.tsx) | The field lines between poles you can move. A light runs along them, from plus to minus. | Shader, Pointer, Keyboard |
| [`ReliefGlobe`](./relief-globe.tsx) | A globe in relief that you spin, and whose every point opens. | Shader, Pointer, Navigation |
| [`SignalGrid`](./signal-grid.tsx) | A background made of measurements: each mark tilts according to a value, the pointer attracts them. | Shader, Measure, Pointer |

## Agents and voice

| Component | What it does | Tags |
|---|---|---|
| [`BotAvatars`](./bot-avatars.tsx) | Agent faces born from their name. Their eyes follow the pointer, they blink, and their look changes with their state. | SVG, Pointer, Waiting |
| [`OrbitalRings`](./orbital-rings.tsx) | One graduated ring per task, turning in space. The lit part is the actual progress. | 3D, Status, Canvas |
| [`ThinkingOrb`](./thinking-orb.tsx) | The state of an agent in a relief: it heats up when the agent works, its contours come in when it listens and go out when it answers. | Shader, Waiting |
| [`VoiceGlow`](./voice-glow.tsx) | A filament that the voice heats up: each zone of the spectrum lights its own segment, and the light spreads around it. | Shader, Microphone |
| [`VoiceSonar`](./voice-sonar.tsx) | Who is speaking, and how loudly: the waves come in when the agent listens, go out when it answers. | Shader, Microphone |

## Images and reveals

| Component | What it does | Tags |
|---|---|---|
| [`MosaicReveal`](./mosaic-reveal.tsx) | One image replaces another through tiles that keep splitting until it is sharp. | Shader, Image |
| [`PixelNoiseDissolve`](./pixel-noise-dissolve.tsx) | One content dissolves into the next, grain by grain: text, image or a whole interface. | CSS only, Image |
| [`WaveTransition`](./wave-transition.tsx) | One view covers another like a tide, from the spot of the click. | Canvas, Navigation |

## Text and numbers

| Component | What it does | Tags |
|---|---|---|
| [`ParticleText`](./particle-text.tsx) | A word made of dots. The pointer pushes them away, they come back; the word changes, they go and draw the next one. | Canvas, Pointer, Text |
| [`RollingNumber`](./rolling-number.tsx) | A number whose digits roll in the direction of the change, units first. The rest slides to make room. | CSS only, Text, Measure |
| [`WeightWave`](./weight-wave.tsx) | The weight of the letters follows the pointer. Each one keeps its exact width: the line does not move by a single pixel. | CSS only, Text, Pointer |
| [`WordMorph`](./word-morph.tsx) | One word becomes another. The letters they share slide to their new place, the others fade out or appear. | CSS only, Text, Status |

Each component has its sheet in `<name>.meta.json`: when to use it, when to avoid it, accessibility, keyboard.
