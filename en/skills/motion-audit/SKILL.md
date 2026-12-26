---
name: motion-audit
description: Audits and fixes the animations of a web interface, from the code and then in the browser. Gives each movement a role, a duration and a curve, or removes it. Use when an interface feels slow, gimmicky or jerky, before going live, or when asked to review transitions, micro-interactions, prefers-reduced-motion. Do not use to create a brand animation, a video or a shader.
metadata:
  domain: design
  version: "1.0"
  translated-from: "fr-3d270dfe62f4"
---

# Motion audit

A movement is justified if it answers a question the user is asking. Your job is to find that question for each one, or to remove the movement. A successful audit removes more than it adds.

## When to use it

- “The interface feels cheap”, “it's slow”, “it jumps”, “too many animations”.
- Reviewing a branch that adds transitions, before merging.
- Bringing the interface into line with the reduced motion preference.

## When not to use it

- The application is slow to respond: measure the network and the rendering first. Shortening an animation does not make up for a two-second request.
- Film, title sequence, logo animation: another trade, other criteria.
- There is no interface yet: start with a grammar of motion, not with an audit.

## Procedure

### 1. Take stock

Run `scripts/audit-motion.mjs` on the source folder:

```bash
node scripts/audit-motion.mjs src/
```

It lists what can be seen in the code: `transition: all`, properties that trigger a layout, durations out of bounds, unconditional loops, no response to reduced motion. It sees neither relevance nor the animations driven by a JavaScript library: complete it with a search for `animate(`, `motion.`, `gsap`, `requestAnimationFrame`.

### 2. Sort each movement by role

| Role | The user's question | Starting duration |
|---|---|---|
| Response | Was my gesture received? | 80 to 150 ms |
| Entrance | Where does it come from? | 180 to 280 ms |
| Exit | Where did it go? | 65% of the entrance |
| Move | Is it the same object? | 200 to 350 ms |
| Scene | What just changed state? | 500 to 900 ms, one per screen |

**No role fits: remove it.** That is the case of almost every scroll reveal and of cards that lift on hover without being clickable.

### 3. Check the five most visible mistakes

1. **Wrong origin.** A menu that grows from its center when its button is at the top left. Fix `transform-origin`.
2. **Exit as long as the entrance.** The user has already decided to leave.
3. **Keyframes on a reversible state.** A quick click makes the element jump to its starting position. Replace them with a transition, which starts again from the current position.
4. **Animated layout property** (`height`, `top`, `margin`). Move to `transform` or `clip-path`. A block that opens by pushing what follows has no equivalent: `grid-template-rows` from `0fr` to `1fr` saves measuring the height, **not** recalculating the page on every frame. Accept it for a short block, never above a long list.
5. **Stagger on content to be read.** A list of twenty rows arriving one by one delays reading by a second.

### 4. Handle reduced motion

Reducing is not removing. Keep the short fades (80 to 120 ms) that signal a change, cancel distances, scales and loops. An activity loop must leave a still image that still says “in progress”.

Decision criterion: *without movement, does the user still know what happened?* If not, add a text or a mark, not an animation.

### 5. Check in the browser

- Slow down to 10% in the Animations panel: origin, overlap, end.
- Click ten times in two seconds: nothing jumps, nothing stays stuck.
- Do the action again with the keyboard.
- Turn on reduced motion in the rendering tools.

### 6. Deliver

A table: file and line, role, verdict (`keep`, `fix`, `remove`), current value, proposed value. Then the patch. End with the tally: how many movements before, how many after.

## Examples

### Good: context menu

> `menu.css:14` — entrance. `transition: all 400ms ease`, scale from 0.5, origin at the center.
> **Fix:** `opacity` and `scale` only, 220 ms, starting at 0.95, `transform-origin: top left`; exit in 140 ms.
> Reason: at 0.5 the menu crosses the screen before it can be read; `all` also animated the shadow and the border.

Each value changes for a named reason, and the origin is taken from the real button.

### Good: marketing page

> 23 scroll reveals, the same rising fade of 600 ms. **Remove all 23.** The content is there when you get to it.
> Keep one scene: the product demo, which plays when the user presses it.
> Tally: 31 movements before, 6 after.

The audit stands by a massive removal instead of suggesting 23 softer curves.

### Counterexample: the audit that adds

> “To make the experience smoother and more engaging, I suggest adding a bounce effect to the buttons, a 100 ms stagger on the cards and a parallax on the header.”

No existing movement is cited, none is given a role, and the answer to “too many animations” is to add more. “Smooth” and “engaging” are not findings.

## Limits and failure modes

- The script reads the text of the code, not the rendering. A generated utility class or a computed style escapes it: going through the browser remains mandatory.
- The durations in the table hold for a computer or phone screen. On a large wall display or a television, lengthen them by 30 to 50%.
- Risk of excess: removing everything. A brutal change of state is also a defect. If the user cannot say what changed, a movement is missing.
- A brand guide can impose an animated signature. Report it as a constraint, do not “fix” it.
