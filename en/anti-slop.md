# Auto-reject list

To run through at the end of each batch. A “yes” in part 1 blocks the delivery. The point is not to ban a style, but to refuse what was put there **without a choice**.

## 1. Immediate rejection

**Color**
- [ ] Purple, blue or pink gradient unrelated to the subject.
- [ ] Colored halo or glow around an element that emits nothing.
- [ ] Color in the interface itself. Buttons, selection and focus are black, gray and white; color comes from the effect, the data or a state.
- [ ] Light effect whose hue stands for nothing: here, it follows a temperature, from ember to ice.
- [ ] Status green, orange or red used to decorate, or to tell two series apart.
- [ ] Text tinted with the color of its data series.

**Structure**
- [ ] Three identical cards in a row: icon, title, two lines.
- [ ] Same radius and same shadow on everything, from button to panel.
- [ ] A card in a card in a card.
- [ ] Border **and** shadow **and** tinted background on the same element: one is enough.
- [ ] Colored bar on one side of a block, as a highlight.
- [ ] Giant number followed by a small label at the top of the page, when a sentence says the same thing.
- [ ] Section that exists only to fill space (logos, round numbers, invented testimonials).

**Text**
- [ ] Lorem ipsum, “Item 1”, “John Doe”, “Acme”.
- [ ] Eyebrow in capitals above every heading. Monospaced capitals are reserved for technical data: a tag, a column name, a shortcut.
- [ ] Single word in italics or in color inside a heading.
- [ ] Arrow added at the end of every link or button.
- [ ] Hollow words: *revolutionize, unleash, supercharge, elevate, seamless, powerful*.
- [ ] Number without a source, or sample data not marked as such.

**Motion**
- [ ] Content that rises into view on scroll.
- [ ] Card that lifts on hover without being clickable.
- [ ] Permanent loop while nothing is working.
- [ ] `transition: all`.
- [ ] Curve that starts slowly (`ease-in`) on a response or an exit.
- [ ] Animation on the first display of a selection nobody changed.
- [ ] Animated opening of a command called from the keyboard.

**Component**
- [ ] Missing empty, loading or error state.
- [ ] Keyboard focus invisible or removed.
- [ ] Information carried by color alone.
- [ ] Component that widens a 320 px page.
- [ ] Value reversed in a right-to-left page (`87+`, `18 / 5`): isolate numbers, durations and names in `<bdi>`.
- [ ] Path animated inside an SVG when the whole SVG can rotate: the page is recomputed on every frame.
- [ ] “Copy” button whose second confirmation is cut short by the first.
- [ ] Touch target under 24 px (44 px for the main action on mobile).

## 2. Density and contrast (measured)

| Measure | Threshold |
|---|---|
| Body and secondary text on its background | ≥ 4.5:1 |
| Text ≥ 24 px, control outline, icon that carries meaning | ≥ 3:1 |
| Focus ring on the neighboring background | ≥ 3:1 |
| Line length | 45 to 80 characters |
| Different text sizes in one panel | 3 at most |
| Different weights in one panel | 2 at most |
| Smallest text | 11.5 px, reserved for technical tags; 13 px elsewhere |

`node scripts/check-tokens.mjs` computes the contrasts, in light and dark.

## 3. Three tests of taste

1. **The swap.** Replace the product's name with a competitor's. If nothing rings false, the screen says nothing.
2. **The removal.** Take out an ornament. If the screen is just as clear, it does not come back. Do it at least once per batch.
3. **The three seconds.** Blur the screen: only one thing should still dominate, and it should be the right one.

## 4. Written record

Each batch leaves three lines in `docs/DECISIONS.md`:
- what still looks generic;
- what was removed;
- what was verified (contrast, keyboard, states).

<!-- fr: b02445c5c239 -->
