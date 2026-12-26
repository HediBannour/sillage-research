---
name: chart-form-choice
description: Chooses the right form to show a figure (a single number, a sentence, a table, bars, a line, a scatter) from the reader's question, then sets scale, sorting, reference and title so as not to mislead. Use when asked for a chart, when a chart cannot be read, or before a presentation with figures. Do not use to check that the data is right, or to decorate a page.
metadata:
  domain: finance
  version: "1.0"
  translated-from: "fr-f8b616ae9fde"
---

# The shape of a figure

A chart answers a question. If there is no question, there is no chart. Often, the answer is a number and a sentence.

## When to use it

- “Make a chart of this data”, a pie with eleven slices, a presentation to the committee.

## When not to use it

- Two teams do not have the same total: `metric-contract`.
- A query has to be checked: `query-result-audit`.

## Procedure

### 1. Write the reader's question

“Is the delay growing?” “Which branch is over its budget?” One question, one chart. The title will be the **answer**: “The delay has doubled since August”.

### 2. Choose the form

| The question is about | Form | Trap |
|---|---|---|
| One value | The number, its target, the gap | A giant dial for one figure |
| Time | Line | Bars for 90 days |
| A comparison between categories | Sorted horizontal bars | Alphabetical order |
| The parts of a whole | One stacked bar, or two to four slices | A pie with eleven slices |
| A link between two measures | Scatter plot | Asserting a cause |
| Dispersion | Dots, or a box plot | The average alone |
| Exact values to look up | Table | A chart with 40 labels |

Fewer than six numbers: try a sentence first.

### 3. Set the scale

- Bars: the axis starts at **zero**, always. The length is the message.
- Line: the axis can be tightened, if it is written.
- **Never two vertical axes**: the curves can be made to cross wherever you like. Two charts one above the other, or an index of 100 at the start.
- A month in progress is not a month: mark it as partial, or exclude it.

### 4. Add the reference

A target, the previous year, a capacity, a dated event. Without a reference, nobody knows whether it is good.

### 5. Show the uncertainty

Small sample, estimated data, forecast: different stroke, range and note. Give the count: “3 of 7 branches”, not “43%”.

### 6. Color by meaning

One bright color for what the title is about, the rest in gray. The same series keeps its color everywhere. Red and green alone are unreadable for some men: add a shape or a word.

### 7. Remove

Frame, volume, shadow, thick grid, legend when the name can be written at the end of the line. Check in black and white and at the real projection size.

### 8. Deliver

The question, the form and the reason, the answer as a title, the chart or its exact description, the source with its date and its scope, and what the chart **does not say**.

## Examples

### Good: a sentence instead

> Request: a pie of payments by card (92%) and by transfer (8%). Answer: “Nine payments out of ten are made by card.”

### Good: two axes turned into an index

> Sales (in thousands) and visits (in millions) on two axes “proved” a link. As an index of 100 in January: visits rise to 180, sales to 104. Title: “Traffic has almost doubled, sales have not.”

The honest form reversed the conclusion.

### Counterexample: the truncated bar

> Satisfaction: 4.1 then 4.3 out of 5, axis from 4.0 to 4.4. The second bar is three times as tall. Title: “Strong growth”.

The real gap is 5%, over 31 answers.

## Limits and failure modes

- An audience used to a format may read an “imperfect” choice faster. Respect the habit if it does not mislead.
- A single chart does not show a cause.
- A geographic map mostly shows where people live: relate it to the population.
