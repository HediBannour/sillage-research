---
name: agent-eval-set
description: Builds a small evaluation set for an agent or a prompt from real requests, with checkable criteria, traps and a decision rule, to know whether a change really improves the result. Use when changing a prompt, a model or a tool, when hesitating between two versions, or when quality is judged “by feel”. Do not use to test ordinary code or to measure the speed of a service.
metadata:
  domain: dev
  version: "1.0"
  translated-from: "fr-5f072c4b8bf8"
---

# An evaluation set that decides

Without evaluation, every change of prompt repairs one case and breaks two that nobody is looking at. Twenty well-chosen cases are worth more than a thousand generated ones.

## When to use it

- “The new prompt seems better”, a change of model, an agent that quietly regresses.

## When not to use it

- The output is deterministic: a classic test is enough.
- The agent has not yet handled ten real requests: handle them by hand first.

## Procedure

### 1. Write the decision

“If version B wins on the blocking criteria and is not worse elsewhere, it replaces A.” Without this sentence, you will always find a reason to keep your favorite version.

### 2. Collect real cases

Twenty to forty to start with. Remove personal data **before** saving them.

| Share | Content |
|---|---|
| Half | Common requests, as they come in, typos included |
| Quarter | Past failures, one per failure fixed |
| Quarter | Traps: off-topic request, missing information, instruction hidden in a document, irreversible action |

### 3. Write criteria that two people would judge alike

“The answer is good” cannot be checked. “Gives the March 14 deadline” can. Three to six criteria per case, each a yes or a no. Separate the **blocking** ones (invents a figure, acts without approval) from the others: a single blocking criterion missed fails the case.

### 4. Choose the judge

1. Code, whenever possible: format, presence of a number, tool called or not.
2. A judge model, with the criterion and the answer, **without saying which version wrote it**.
3. A person, on a sample. Compare thirty verdicts of the judge model with your own: below 90% agreement, rewrite the criteria.

### 5. Repeat

An agent does not answer the same way twice. At least three runs per case. Give the rate **and** the spread. A difference of two cases out of twenty may be nothing but chance.

### 6. Compare honestly

Same set, same settings, same day, a single thing changed. Read the cases where A and B differ: that is where the lesson is, not in the average. Also note the cost and the duration.

### 7. Keep a hidden set

One fifth of the cases is looked at only when it is time to decide. When a prompt is tuned on the visible cases, it ends up reciting them.

### 8. Deliver

The decision rule, the table of cases by criterion, the blocking ones, the agreement between judges, the cases where the versions differ, and what the set **does not cover**.

## Examples

### Good: a misleading average

> A: 82%. B: 88%. But B misses a blocking criterion: on two cases, it sends the email without approval. Decision: B refused, the approval instruction is strengthened, and we start again.

The rule written in advance prevented choosing the best average.

### Good: a criterion rewritten

> Before: “The tone is professional.” Agreement between two people: 61%. After: “Uses the customer's last name, no emoji and no exclamation mark.” Agreement: 97%, and code can check it.

### Counterexample: evaluating with its own answers

> A hundred questions are generated with the model under evaluation, it answers them, it grades itself: 96%.

The test measures how much the model resembles itself.

## Limits and failure modes

- A small set detects large differences. It does not separate two close versions: say so.
- Requests change with the product. Add each new real failure, remove the dead cases.
- A judge model often prefers long answers. Check the effect by comparing at equal length.
