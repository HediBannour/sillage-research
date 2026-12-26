---
name: feedback-synthesis
description: Turns a pile of customer feedback (tickets, reviews, calls, messages) into ranked problems, with traceable quotes, real weight and what the feedback does not say. Goes back from the requested feature to the problem lived and deals with the bias of each source. Use when asked to summarize feedback, prioritize requests, prepare a roadmap. Do not use to analyze a representative survey with figures, or to answer a given customer.
metadata:
  domain: product
  version: "1.0"
  translated-from: "fr-17166421c791"
---

# Feedback synthesis

A summary of feedback gives themes (“usability”, “performance”) that nobody does anything with. A synthesis gives **problems**: someone, in a situation, blocked by something, with a consequence. Each statement must be traceable back to a real sentence.

## When to use it

- Dozens of tickets, reviews, call notes to make usable.
- “Everyone is asking for a dark mode”: check who “everyone” is.

## When not to use it

- Fewer than five pieces of feedback: read them and quote them, without statistics.
- Representative survey with closed answers: numerical analysis.
- The problem is known and proven: move on to the decision.

## Procedure

### 1. Describe the source before the content

Where the feedback comes from, over what period, who **cannot** appear in it. Tickets come from those who stay long enough to complain; the ones who left are silent. Write this sentence at the top of what you deliver.

### 2. Split into units

One message can contain three problems. For each unit: message identifier, who (segment, plan, seniority), **exact** quotation, and type: breakdown, gap, misunderstanding, expectation, praise.

Remove personal data from the quotations. Keep the identifier.

### 3. Go back from the request to the problem

“Add an Excel export” is not a problem. Look in the text for what happens just before: *“… because my accountant doesn't have an account”*. The problem is the accountant's access.

If the text does not say, write **“problem unknown, to ask”**. Do not guess it.

### 4. Group by problem, not by word

Two pieces of feedback go together if **one and the same fix** solves them. “Slow” at startup and “slow” at export are two problems. Leave an “isolated” pile: it sometimes contains the most important one.

### 5. Weigh

| Criterion | Question |
|---|---|
| Extent | How many different **people or accounts**, not messages |
| Severity | Blocked, worked around, annoyed |
| Value | Which segments, what revenue, what moment (trial, renewal) |
| Confidence | Said once, said by several, **observed** in usage |

An account that writes fourteen times counts as one. Do not fabricate a single score: show the four columns and argue the order.

### 6. Look for what contradicts

For the first three problems: feedback that says the opposite, a segment that does not suffer from it, usage data that disproves it. If nothing was looked for, write so.

### 7. Deliver

On one page:

1. where it comes from and what it cannot say;
2. three to five problems: *who, situation, blockage, consequence*, the four columns, two quotations with an identifier;
3. the popular requests **not retained**, and why;
4. the next check for each: a question, a measurement, an observation.

Do not propose a solution in the same list: it closes the discussion too early.

## Examples

### Good: the request was hiding an access

> **Managers cannot pass their invoices on to their accountant without redoing everything.**
> 9 accounts out of 41, mostly with 1 to 5 employees. Worked around, about one hour a month. Said by 9, not observed.
> “I send her screenshots” (T-118) · “she asks me for everything again in Excel” (T-203)
> Original requests: Excel export (6), free account for the accountant (2), automatic sending (1).
> Contrary: accounts with more than 20 employees already have an access and do not mention it.

Three different requests, a single problem, identifiers.

### Good: a popular request ruled out

> “Dark mode”: 22 messages, **5 people**, one of whom 14 times. Annoyance, no departure associated. Not retained; to be reviewed if night-time usage exceeds 20%.

Counting people changes the ranking. The rejection has a condition for coming back.

### Counterexample: the cloud of themes

> “Main themes: usability (35%), performance (28%), features (22%). Users appreciate the simplicity but would like improvements. Recommendation: improve the user experience.”

No quotation, no problem, percentages of messages presented as users. The recommendation could be written without reading the feedback.

## Limits and failure modes

- Feedback says where it hurts, not what to build or how much it is worth.
- A model can fabricate a plausible quotation. **Check each quotation with an exact search** in the source before delivering.
- Beyond a few hundred messages, work in batches with the same rules, then reread a sample of at least thirty to check the classification.
- Large customers write better and more. Their weight is a commercial choice, to be owned in writing.
