# The grammar of motion

A movement answers a question the person is asking: *where does this panel come from? did my click count? what just changed?* If it answers no question, it goes.

## 1. Five roles, not one more

| Role | Question it answers | Duration | Curve | Distance |
|---|---|---|---|---|
| **Response** (press, hover) | Was my gesture received? | `--sr-dur-tap` to `--sr-dur-quick` | `--sr-ease-enter` | `--sr-press` scale, never more than 3% |
| **Entrance** (menu, message, row) | Where does it come from? | `--sr-dur-base` | `--sr-ease-enter` | `--sr-shift-1` or `--sr-shift-2`, from the trigger |
| **Exit** | Where did it go? | `--sr-dur-quick` | `--sr-ease-exit` | half of the entrance |
| **Move** (indicator, sorting, reordering) | Is it the same object? | `--sr-dur-base` | `--sr-ease-move` or `--sr-ease-settle` | the real distance between the two positions |
| **Scene** (reveal, change of view) | What just changed state? | `--sr-dur-scene` | `--sr-ease-move` | only one per screen |

## 2. Rules

1. **The exit is shorter than the entrance** (about 65%) and it starts right away. The decision to leave is already made: a curve that starts slowly (`ease-in`) delays the very moment people are watching.
2. **The origin is exact.** A menu opens from its button (`transform-origin`), a panel from its edge. Never from the center of the screen by default.
3. **Only `transform`, `opacity`, `clip-path`, `filter`** are animated and, for a height, `grid-template-rows`. Never `top`, `left`, `width`, `height`, `margin`, and never `transition: all`.
4. **Everything can be interrupted.** A CSS transition starts again from its current position; a keyframe animation does not. Keyframes are only for what plays once and never reverses (an error shake) or what loops (activity).
5. **No decorative entrance on scroll.** A heading is there when you arrive; it does not “rise.”
6. **No cascade on content meant to be read.** A delay between elements is allowed if it shows a real order (the steps of an agent), capped at 5 elements and 40 ms each.
7. **A loop means work in progress.** Nothing spins when nothing is working. Rest is still.
8. **From the keyboard, instant.** A command palette opened by a shortcut does not wait for its animation before accepting keystrokes.

## 3. Inertia

`--sr-ease-settle` is an underdamped spring (ζ = 0.78) sampled with `linear()`, with a 2% overshoot. It is reserved for objects the person has **pushed** (a drag, a segmented control). A menu, an error message or a text does not bounce.

For an indicator that moves, the leading edge leaves before the trailing edge: the element stretches, then gathers itself. That is what avoids the “sliding rectangle” look. See `transitions/indicator-stretch` and the `MorphingTabs` component.

## 4. Reduced motion

The preference is handled **in the tokens**, not component by component:

- `--sr-travel` goes from `1` to `0`: every `--sr-shift-*` distance and the `--sr-press` scale cancel out.
- Fades stay, between 80 and 120 ms: a change of state must remain noticeable.
- Springs become linear.
- Loops stop on a still image that carries the same information (a partial ring, an “In progress” label).

To force the state for a test: `data-motion="reduce"` on any container. In JavaScript, `useReducedMotion()` reads the system preference **and** this attribute.

## 5. Canvas and shaders

The contract applied by `packages/ui/lib/canvas-surface.ts`, not negotiable:

- `devicePixelRatio` **capped at 2**. Beyond that, you pay four times the pixels for nothing.
- **Paused outside the viewport** (`IntersectionObserver`) and when the tab is hidden (`visibilitychange`).
- **Rendered on demand**: a scene at rest uses no frame. It asks for one when it needs it; it does not loop by default.
- **Fully torn down**: loop canceled, observers disconnected, listeners removed, program, buffer and textures deleted, context given back to the browser.
- **Resolution that adapts**: when slowness lasts more than a second, the resolution drops, down to half.
- **Static fallback**: without WebGL2 or with reduced motion, a still image that says the same thing.
- The canvas is `aria-hidden`; the state is carried by text.

## 6. Test before delivery

- Slow down to 10% in the browser tools: are the origin, the overlap and the ending right?
- Click ten times very fast: nothing jumps, nothing gets stuck.
- Do the same action with the keyboard.
- Turn on reduced motion: does the information still come through?
- Remove the animation: if nobody notices, it was not needed.

<!-- fr: abd0039545e1 -->
