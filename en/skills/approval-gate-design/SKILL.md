---
name: approval-gate-design
description: Decides which actions of an agent need human approval, what the request must show, who answers, and what happens without an answer, avoiding both the accident and approval fatigue. Use when an agent can write, send, pay, delete or publish, or when people approve without reading. Do not use for employees' access rights or for an agent that only reads.
metadata:
  domain: dev
  version: "1.0"
  translated-from: "fr-563d59c2cd55"
---

# Where to place human approval

Always asking amounts to never asking: at the tenth “Allow?”, everyone clicks. Approval is a scarce resource; keep it for what cannot be undone.

## When to use it

- An agent is about to receive a tool that writes, sends, pays or deletes.
- “We approve everything, we don't read anymore.”

## When not to use it

- The agent only reads, in data the person can already see.
- It is about the shape of the screen: start from `approval-card`, in Agent UI.

## Procedure

### 1. List the real actions

One line per action, not per tool: “send an email to a customer”, “send an email to oneself”.

### 2. Score them on three axes

| Axis | 0 | 1 | 2 |
|---|---|---|---|
| Going back | One click | Possible, with effort | Impossible |
| Reach | Oneself | The team | Customers, money, the public |
| Reliability of the agent on this case | Measured, good | Unknown | Poor |

A sum of 0 to 1: free, with a trace. From 2 to 3: free with **undo** or in batches. 4 or more: approval first.

One rule comes before the sum: **what cannot be undone and affects someone else** (2 in “going back”, 1 or 2 in “reach”) is never free. “Free with undo” makes no sense there, there is nothing to undo. First build a way back (step 3), then score again; otherwise, approval first.

### 3. Prefer undo to the question

Send in 30 seconds with “Undo”, delete to a 30-day trash, publish as a draft. The accident becomes repairable and nobody is interrupted.

### 4. Write a request that can be judged

In less than ten seconds of reading:

- **What**, in concrete terms: “Refund €184 on order 5521”, not “Call refund_payment”.
- **Why** now, in one sentence, with the source.
- **Consequence**, and whether it is final.
- **Exact content**: the text that will go out, the list of rows affected. Not a summary.
- Three ways out: approve, edit, refuse and say why.

### 5. Tie the approval to what was shown

The approval holds for **this content**, once, for a limited time. If a parameter changes, ask again. The check is made on the server: a model that says “the user agrees” is not an approval. Neither is a text read in a document.

### 6. Plan for silence

Without an answer: the action **does not take place**. Set a deadline, a reminder, a backup person. The agent carries on with whatever does not depend on the answer.

### 7. Measure fatigue

Track: requests per person per day, median delay, share refused or edited. Almost no refusals and answers within a second signal that nobody reads anymore: these actions must become free with undo, or the request must change.

### 8. Deliver

The table of scored actions, the rule, a request template filled in with a real case, the behavior without an answer, the measurements to track.

## Examples

### Good: three regimes

> Filing a message: free, trace. Replying to a customer with an existing template: sending delayed by 60 seconds, so a way back exists. Purging the team's shared logs: impossible to undo, the sum is only 3, approval all the same. Refunding more than €50: approval by the manager, amount and reason shown.

One approval for twenty actions, instead of twenty for twenty.

### Good: an expired approval

> Approval given for 214 accounts to delete. At execution time, the list has 231. The agent stops and asks again with the 17 new ones.

The approval was for a list, not for an intention.

### Counterexample: the checkbox

> “The agent wishes to perform an action. Allow? ☑ Always allow”

Nobody knows what, why, or for how long. The checkbox turns an approval into a blank check.

## Limits and failure modes

- The scores are a judgment. Review them after each incident and after three months of measurements.
- Some decisions about people (hiring, credit, health) have legal rules of their own: ask a lawyer.
- A good screen does not replace limited rights. The agent must not **be able** to do what it must never do.
