---
name: slow-page-diagnosis
description: Finds why a page feels slow by separating network, server, script and rendering, from field measurements and then a trace, and fixes the first cause before measuring again. Use when a page is slow, when LCP, INP or CLS are poor, or when a score drops after a release. Do not use for a service without an interface, or to optimize code nobody has measured.
metadata:
  domain: dev
  version: "1.0"
  translated-from: "fr-f2cd773c9ce3"
---

# Why this page is slow

“The page is slow” hides four different problems, with four remedies. Compressing the images of a page whose server answers in two seconds changes nothing.

## When to use it

- Complaint about slowness, bad score, drop after a release.

## When not to use it

- A background query is slow and no screen is waiting for it.
- The page is already under the thresholds for real people: do not optimize for fun.

## Procedure

### 1. Ask for whom and when

Which device, which network, which page, first visit or return? Take the **field measurements** at the 75th percentile, separated between mobile and desktop. A lab score does not say what people experience.

| Measurement | Good | To fix | What the person feels |
|---|---|---|---|
| LCP | 2.5 s at most | more than 4 s | “Is it loading?” |
| INP | 200 ms at most | more than 500 ms | “Is it responding?” |
| CLS | 0.1 at most | more than 0.25 | “It's jumping!” |

### 2. Reproduce as they do

Average phone, or processor slowed four times and slow 4G network. Empty cache. Three runs, keep the median.

### 3. Split the LCP

1. **Server response**: more than 800 ms, look there first.
2. **Discovery**: is the main resource mentioned in the HTML, or found after a script?
3. **Download**: too heavy, or competing with ten others?
4. **Display**: blocked by a style, a font or a script?

Only one of these four times almost always dominates. **Work on that one.**

### 4. Treat INP with the trace

Record the slow gesture. Look for the task longer than 50 ms: which file, which function? Remedies, in order: do less, do it later, cut it into pieces, take it off the main thread.

### 5. Treat CLS by reserving space

Dimensions on images and frames, room kept for what arrives late, fallback font with the same proportions. Never insert above what is being read.

### 6. Fix one thing, measure

One change, three runs, before and after. No gain: **remove** the change. An optimization without effect is complexity given away.

### 7. Prevent its return

A budget in continuous integration: weight of the script, size of the main image. A threshold that fails, not a warning nobody reads.

### 8. Deliver

The starting measurement with its conditions, the dominant time and its proof, the fix, the final measurement in the same conditions, the budget set.

## Examples

### Good: it was not the image

> Mobile LCP at 4.8 s. Split: server 0.3 s, discovery **3.1 s**, download 0.9 s, display 0.5 s. The image was inserted by a script. Placed in the HTML with a high priority: 2.0 s.

Compressing the image would have gained three tenths.

### Good: slow typing

> INP of 640 ms in a search field. Trace: filtering 8,000 rows at every letter. Display limited to the visible rows: 90 ms. No change of framework.

### Counterexample: the magic list

> “Turn on compression, minify, add a CDN, move to server rendering, put everything in `lazy`.”

No measurement. Lazy loading the main image even slowed it down.

## Limits and failure modes

- Field data often covers 28 days: yesterday's fix is not in it yet.
- An extension or an antivirus distorts a local measurement: use a blank profile.
- The thresholds come from the public Core Web Vitals documentation and may change.
