---
name: constrained-palette
description: Builds a short interface palette where each color has a job, then proves it by calculation (WCAG contrast on every background, separation of series for color-blind people, day and night). Use when you have to choose or reduce colors, create a dark mode, fix contrasts, color charts. Do not use for photo grading, spot-color printing, or choosing a brand color on its own.
metadata:
  domain: design
  version: "1.0"
  translated-from: "fr-f6b928ebe9f9"
---

# A palette under constraint

A palette is not a list of beautiful colors, it is a list of **jobs**. Color comes last, and a script checks it: nobody can see by eye that a text is at 4.3:1 or that two curves look the same to one man in twelve.

## When to use it

- Starting a color system, or cutting down one that has grown.
- Adding a dark mode to an existing interface.
- Coloring the series of a chart.
- “We can't read it”, “everything looks alike”, “there are too many colors”.

## When not to use it

- Choosing the color of a brand: that is an identity decision. The method then takes it in as a constraint.
- Print, photo, video: other spaces, other checks.

## Procedure

### 1. Count the jobs before the colors

| Job | Number | Rule |
|---|---|---|
| Background | 2 or 3 | Page, panel, well. A difference in lightness visible without a border |
| Ink | 2 or 3 | Main, secondary, and at most one tertiary that can still be read |
| Line | 2 | Decorative; and the edge of a field, which must reach 3:1 |
| Accent | 1 | **A single function, named**: acting, or marking the selection |
| State | 3 | Good, to watch, bad. Never alone: a word or a shape doubles them |
| Series | 3 to 5 | Fixed order. Beyond that, group them or split into small charts |

A color without a job leaves the palette. Two colors for the same job: keep one.

### 2. Start from the hardest constraints

1. The secondary ink on the darkest background of light mode: that is where texts fail.
2. The accent, used as a button background **and** as link text: it must pass both ways.
3. The series, which must stand apart from each other and from the background.

Settle these three points, then derive the rest.

### 3. Work in OKLCH

Set the lightness from the contrast you want, then the hue, then the chroma. Keep the same hue for backgrounds and inks, with low chroma (0.005 to 0.03): perfectly neutral grays next to a colored accent look dirty.

### 4. Choose the dark mode, do not invert it

- The dark background is not pure black: keep the hue of light mode, lightness 0.16 to 0.24.
- A panel is **lighter** than the page: shadows no longer show.
- Lower the chroma of the accents and raise their lightness.
- Redo every calculation. A contrast in light mode says nothing about dark mode.

### 5. Prove it

Write the palette in a file, one object per mode, then:

```bash
node scripts/check-palette.mjs palette.json
```

```json
{ "light": {
  "surfaces": { "page": "#eef1f2", "panel": "#fbfcfc" },
  "text": { "ink": "#12262b", "ink-2": "#45595f" },
  "marks": { "field-edge": "#75868b" },
  "series": { "A": "#0c6b74", "B": "#b04a00", "C": "#7a52ab" } } }
```

Text: 4.5:1 on every background. Marks: 3:1. Series: 3:1 with every background, and a difference of at least 8 between them (OKLab × 100) in normal vision and for three kinds of color blindness.

**If a pair fails:** change the lightness first, then the hue. If three attempts fail on the last series, drop the series. Between 6 and 8, accept only if each series carries its name or a shape.

### 6. Deliver

The table of jobs, the values, the output of the script, and what was refused with its reason. Show the palette on a real screen, not as swatches.

## Examples

### Good: reduction

> 41 colors found in the code, 11 jobs. 23 grays brought down to 5. Blue was used for links, for titles and for an “in progress” state: it keeps only the action. The “in progress” state moves to ink with a label.
> Script: 44 pairs checked, 0 failures. Tightest pair: ink-2 on well, 4.6:1.

Count the jobs, settle the duplicates, quote the real output.

### Good: fourth series refused

> Three attempts at a green for series D. Difference from A in deuteranopia: 1.4, then 3.9, then 5.1. **Series D dropped**, grouped under “Other”, in hatched gray.

The constraint wins over the wish. The refusal comes with figures.

### Counterexample: the mood palette

> “A modern palette: electric blue #3B82F6, violet #8B5CF6, pink #EC4899, green #10B981. For dark mode, we invert the colors.”

No jobs, so no way to know which one to use. No contrast calculated: the green on white is at 2.5:1, unreadable as text. And inverting is not designing a dark mode.

## Limits and failure modes

- WCAG 2 overestimates the contrast of dark colors on a black background. In dark mode, aim for 5.5:1 for body text and look at the screen.
- The color blindness simulation is a model of full deficiency. It rules out the bad pairs, it does not replace a trial with a person concerned.
- The script ignores transparency: give it the color actually composited.
- A palette that passes everything can be dull. The calculation eliminates, it does not choose.
