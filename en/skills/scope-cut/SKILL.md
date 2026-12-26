---
name: scope-cut
description: Reduces a project that is too big to a first version that can ship, by keeping one whole journey for a single person, replacing the rest with manual work, and writing what is refused and when it will be looked at again. Use when the date is close, when the list holds thirty features, or when a first version has been going on for six months. Do not use to remove a safety measure, a legal obligation or accessibility.
metadata:
  domain: product
  version: "1.0"
  translated-from: "fr-3625f0297d29"
---

# Cut a first version to size

Cutting goes wrong when you remove a little everywhere: six half-made features remain. It goes well when you keep **one complete, narrow path** that a real person can follow from beginning to end.

## When to use it

- “We will never have everything for March”, a V1 that grows every week.

## When not to use it

- Nobody knows which problem is being solved: `decision-spec`.
- The only thing to cut is an obligation: security, personal data, accessibility, correct billing. **These lines are not negotiable.**

## Procedure

### 1. Name the person and their result

“Karim, a plumber, sends his first quote from his phone, on the building site.” One person, one result, one place. If there are three, choose one.

### 2. Unroll the path

Write their gestures, from the first to the result, seven to twelve. Everything that is **not** on this path is a candidate for the cut.

### 3. Classify each item

| Question | Decision |
|---|---|
| Without it, Karim does not reach the result? | Keep |
| Can it be done by hand for the first 20 customers? | Do it by hand |
| Can a single value be fixed instead of a setting? | Fix it |
| Is it a rare case that can be detected and handled with a message? | Detect, warn |
| The rest | Not now |

### 4. Cut in width, never in quality

Fewer formats, fewer settings, fewer audiences. Not fewer error messages, not an entry that gets lost. What remains must be **better** finished than before, since there is less of it.

### 5. Lay the seams

For each “not now”, say what must remain possible without redoing everything. Often nothing. Sometimes one line: “Keep the currency with the amount, even if everything is in euros.”

### 6. Write the refusals

A dated list: what, why, **which fact would change our mind**. “Accounting export: when five customers have asked for it.” A written refusal stops coming back in meetings.

### 7. Check that it can be shipped

One journey, one to three weeks per batch, a first named user with a date. If the first version exceeds six weeks, start again at step 1 with a smaller result.

### 8. Deliver

The sentence of step 1, the path, the table keep / by hand / fix / later, the seams, the refusals, the first user and the date.

## Examples

### Good: 31 features, 9 gestures

> Result: a quote sent from a building site. Kept: customer, lines, total, sending. By hand: importing the catalog, done by us for the first twenty. Fixed: a single template, a single VAT rate per line, chosen from a list. Later: signature, reminders, statistics. Four weeks.

Karim gets to the end on the first day.

### Good: a 20-minute seam

> A single language to start with, but the texts are in a separate file. Cost: 20 minutes now, two weeks avoided.

### Counterexample: 60% of everything

> The 31 features are kept, each “in a simple version”. Six months later, you can start a quote, an invoice and a schedule. Nothing can be finished.

## Limits and failure modes

- “By hand” has a ceiling. Write the number of customers from which it breaks.
- A regulated market or a complete replacement can impose a wider minimum. Say so, with the list.
- A narrow version can disappoint an audience it was not meant for: do not show it everywhere.
