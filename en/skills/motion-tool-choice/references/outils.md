# Animation tools, survey of December 21, 2026

Weight: a realistic minimal entry, bundled and minified with esbuild, then `gzip -9`, React excluded. Activity and license: read on GitHub and in the installed package.

| Tool | Version | Weight | License | Last push | Good to know |
|---|---|---|---|---|---|
| CSS, Web Animations | browser | 0 | — | — | `linear()` can describe a spring, not its interruption |
| [ola](https://github.com/franciscop/ola) | 1.2.2 | 0.9 KB | MIT | Oct. 2026 | Interpolates numbers. No DOM, no timeline |
| [Motion](https://github.com/motiondivision/motion), reduced entry | 15.0.3 | 3.3 KB | MIT | Dec. 2026 | `motion/mini`: relies on Web Animations |
| Motion, full `animate` | 15.0.3 | 31 KB | MIT | Dec. 2026 | Springs, values, sequences |
| Motion for React | 15.0.3 | 57 KB | MIT | Dec. 2026 | Justified by `layout` and the exit of elements |
| [anime.js](https://github.com/juliangarnier/anime) | 5.1.0 | 15 KB | MIT | Dec. 2026 | Measured with `animate` alone |
| [lottie-web](https://github.com/airbnb/lottie-web) | 5.13.0 | 79 KB, 49 in the light version | MIT | Sept. 2025 | The light version ignores After Effects expressions |
| [Konva](https://github.com/konvajs/konva) | 10.14.0 | 61 KB | MIT | Dec. 2026 | The content of a canvas is invisible to screen readers |
| [Two.js](https://github.com/jonobr1/two.js) | 0.8.26 | 54 KB | MIT | Dec. 2026 | Drawing only: the animation is still to be written |
| [gifenc](https://github.com/mattdesl/gifenc) | 1.0.3 | 4.2 KB | MIT | Sept. 2024 | Encodes, does not draw. 256 colors per frame |
| [Lume](https://github.com/lume/lume) | 0.3.0-alpha.46 | not measured | MIT | Dec. 2026 | 3D in HTML tags. **Alpha version**: not in production |
| [TweenJS](https://github.com/CreateJS/TweenJS) | — | not measured | MIT | Dec. 2023 | No longer developed: keep it if present, do not adopt it |
| [Remotion](https://github.com/remotion-dev/remotion) | — | rendering tool | Remotion's own | Dec. 2026 | Paid for a company of more than 3 employees. Official skills: [remotion-dev/skills](https://github.com/remotion-dev/skills) (no license declared) |
| [Motion Canvas](https://github.com/motion-canvas/motion-canvas) | — | rendering tool | MIT | July 2026 | Editor synced with an audio track |
| [Manim](https://github.com/ManimCommunity/manim) | — | rendering tool | MIT | Dec. 2026 | Python. The community edition differs from 3Blue1Brown's |

For agent components themselves (trees, tool calls, traces), see also [affectui](https://github.com/flohoeller/affectui), MIT.

## Redo the measurement

```bash
npm i motion esbuild
echo 'import { animate } from "motion/mini"; animate("#a", { opacity: 1 });' > entry.mjs
npx esbuild entry.mjs --bundle --minify --format=esm | gzip -9 | wc -c
```

<!-- fr: b1a81fdce72a -->
