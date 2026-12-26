---
name: token-rescue
description: Puts scattered colors, sizes and spacings back in order, by measuring real use, merging what the eye cannot tell apart and migrating in small batches checked by image. Use when a project has dozens of grays, before a dark theme, or when every screen has its own values. Do not use to choose a starting palette, or to change the identity of the brand.
metadata:
  domain: design
  version: "1.0"
  translated-from: "fr-c1bad06c7191"
---

# Rescue style variables

A three-year-old project often contains forty grays. Nobody decided on them. Renaming them is pointless; some have to **go**, without the screen changing visibly.

## When to use it

- “We want a dark theme” when the colors are hard-coded.
- Two identical buttons do not have the same height.

## When not to use it

- The project has no palette yet: `constrained-palette`.
- The brand is changing: that is a redesign, not a rescue.

## Procedure

### 1. Measure before judging

```bash
# Hard-coded values
grep -rhoiE '#[0-9a-f]{3,8}\b|(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\([^)]+\)' src | tr 'A-Z' 'a-z' | sort | uniq -c | sort -rn
# Tailwind classes that carry a color
grep -rhoE '\b(bg|text|border|ring|outline|fill|stroke|divide|shadow|from|via|to|accent|caret|decoration|placeholder)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3}(/[0-9]+)?' src | sort | uniq -c | sort -rn
```

Set aside by hand the anchors (`#face`) and the ticket numbers. Same survey for text sizes, radii, shadows and spacing. Keep the **count**: a color used 412 times and one used once are not treated the same way.

### 2. Group by role, not by hue

Ask each value: text, secondary text, background, surface, border, action, state? One hue can have two roles; it will have two names.

### 3. Merge what the eye does not see

Two colors with the same role less than 2 units apart (OKLab × 100) are one: keep the most used. Between 2 and 5: look at them side by side. Beyond that: an intention to recover, or a mistake to show.

**Check the contrast** after merging: 4.5 to 1 for text, 3 to 1 for a useful outline.

### 4. Name to decide

`--ink-2`, `--surface`, `--rule` say when to use the value. `--gray-450` only says what it looks like, and becomes false in a dark theme. Two levels are enough: the values, then the roles.

### 5. Migrate in verifiable batches

1. Add the variables without connecting anything.
2. Replace **one role** everywhere. One role per pull request.
3. Compare screenshots before and after, on five representative screens.
4. Move on to the next role.

Automation replaces the exact values; the ambiguous cases are read one by one.

### 6. Close the door

A lint rule refuses any hard-coded color outside the variables file. Without it, the forty grays are back within six months. The remaining exceptions are listed with their reason.

### 7. Deliver

The survey before and after, the old-to-new table, the compared screenshots, the rule, the exceptions.

## Examples

### Good: 43 grays, 6 roles

> 43 grays, 31 of them used fewer than five times. Nine are left: six roles and the three shades of a chart. 29 merges under the threshold of 2, five decided side by side. Four batches, no visible difference on five screens, one lint rule.

The number of uses said where to start.

### Good: a merge refused

> `#767676` and `#7c7c7c` are close, but the second drops to 4.2 to 1 on white. We keep the first and note that twelve texts were under the threshold.

The rescue fixes an accessibility defect along the way, and says so.

### Counterexample: rename everything

> `#888` becomes `--color-gray-1`, `#898989` becomes `--color-gray-2`, and so on up to 43.

The mess is intact; now it has names.

## Limits and failure modes

- Images, emails and charts often escape the survey. Look for them separately.
- A color composited with transparency depends on the background: compare the result, not the value.
- If two teams ship at the same time, freeze the styles during a batch, or accept conflicts.
