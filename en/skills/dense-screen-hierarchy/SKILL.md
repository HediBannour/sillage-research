---
name: dense-screen-hierarchy
description: Restores hierarchy in a crowded screen (dashboard, customer record, settings) by starting from the decisions made in front of it, then ranking, grouping and removing, with a five-second reading test. Use when a screen is found confusing, when everything has the same size, or when a tenth card is being added. Do not use for a sales page or to choose the indicators themselves.
metadata:
  domain: design
  version: "1.0"
  translated-from: "fr-c22d47ed2bda"
---

# A dense screen that can be read

Dense is not confusing. A departures board shows a hundred pieces of information, and everyone finds their train on it in three seconds. The confusing screen is the one where everything speaks equally loud.

## When to use it

- “It's too busy”, “we can't see what matters”, twelve identical cards.

## When not to use it

- Nobody knows what the figures mean: `metric-contract`.
- Home page or sales page: `landing-proof-page`.

## Procedure

### 1. Find the decisions

Who opens this screen, when, and **what do they do next**? Three decisions at most. Write each one down: “In the morning, know which site to call.” An element that serves none of them moves down or out.

### 2. Sort into three ranks

| Rank | How many | Treatment |
|---|---|---|
| 1. What decides | 1 to 3 | Large, top left, strong contrast |
| 2. What explains | 4 to 8 | Normal size, close to what it explains |
| 3. What gets looked up | The rest | Folded, on another page, or small |

If everything is at rank 1, ask: “If only one could stay?”

### 3. Group by proximity

A **distance** separates better than a frame. Space within a group: one unit. Between two groups: three. Then remove the frames that have become useless. Identical cards announce contents of equal importance: is that true?

### 4. Contrast by one means at a time

Size, then weight, then color. Three text sizes are enough. Bright color is kept for **what calls for an action**; a healthy screen is almost gray.

### 5. Align to compare

- Numbers on the right, same number of decimals, fixed-width digits.
- Short labels, a single unit per column, written in the header.
- Always a reference: 412 says nothing, “412, against 380 last month” can be read.

### 6. Keep the useful density

Experts often prefer **more** rows on screen. Reduce ornaments and inner margins before reducing information. Offer a compact view if the use is daily.

### 7. Test in five seconds

Show the screen for five seconds to two people who did not design it. “What needs your attention?” If the answer is not rank 1, start again at step 2.

### 8. Deliver

The decisions, the ranking with what moves down or out, a sketch of the screen, and the result of the test or the fact that it remains to be done.

## Examples

### Good: twelve cards, one question

> A workshop manager's screen. Decision of the morning: which machine to stop. Rank 1: the list of the three machines out of tolerance, with the deviation. Rank 2: the day's production against the plan. The nine other cards move to “History”.

The screen answers the question asked in front of it.

### Good: keep the 40 rows

> Accountants, using it all day. The frames, the icons and half the colors go, the 40 rows stay. The reconciliation error is the only thing in orange.

Less noise, as much information.

### Counterexample: adding air without choosing

> The margins are doubled and the titles enlarged. Now you have to scroll three times to see the same twelve cards of the same size.

Space has replaced the decision.

## Limits and failure modes

- A screen shared by three trades has three hierarchies. Three views are better than a compromise.
- Moving a daily landmark is costly for regular users: warn them, and keep the old view for a few weeks.
- The five-second test measures attention, not the accuracy of the figures.
