---
name: decision-spec
description: Writes a short specification that makes the difficult decisions instead of describing screens. States the problem and its proof, settles the edge cases, writes what will not be done and the figure that will lead to keeping or removing. Use when asked for a spec, a PRD, a scoping, or when a team starts coding without agreeing on the behavior. Do not use for an obvious fix, a technical architecture, or a call for tenders.
metadata:
  domain: product
  version: "1.0"
  translated-from: "fr-4f8b2a239f19"
---

# A specification of decisions

A specification has succeeded when the person coding **has no question left whose answer is expensive to change**. Screens can be guessed; what happens when two people edit the same object cannot.

## When to use it

- “Write the spec / the PRD for…”, an idea to turn into work.
- A team keeps coming back with “and what if…?”.

## When not to use it

- Fix or touch-up whose result is obvious: a three-line ticket.
- The problem is not established: research first (`switch-interview`, `feedback-synthesis`).
- Internal technical choice: architecture note.

## Procedure

### 1. Write the problem without the solution

Who, in what situation, what happens today, what it costs, **how do we know**. Forbidden: the name of the feature. “Users do not have a dashboard” is a solution in disguise.

No evidence: write “hypothesis”, and propose the cheapest check **before** going on.

### 2. Look for the decisions

Put the feature through these questions. Keep only those whose answer is not obvious.

- **What exists:** what happens to the data and the accounts already there?
- **Rights:** who sees, who edits, who loses access and when?
- **Two at once:** two people, two tabs, two clicks?
- **Empty, huge, wrong:** zero items, ten thousand, an unreadable file?
- **Going back:** what can be undone, until when?
- **Money:** what happens in the middle of the month, if a payment fails?
- **The outside:** a supplier is down, an email bounces?
- **Deletion:** what is kept, for how long, why?

### 3. Settle

For each decision: the option retained, **the reason**, the option rejected, and *reversible or not*.

- Reversible at low cost → decide now, without a meeting.
- Hard to undo (data, price, public promise) → name who decides and by when.

“To be defined” is not a decision. If one remains, it carries a name and a date.

### 4. Cut

First version = the smallest set that solves the problem for **one** segment, from beginning to end. Write what will not be done, with the reason: it is the section the team will reread.

Test: take out each item. If the problem remains solved, it goes.

### 5. Write the behavior through examples

Three to eight scenarios, with real values: *situation → gesture → visible result*. At least one failure. No “the system must handle errors”.

### 6. Say how we will know

An indicator of the **problem**, not of the use of the feature; its current level; the level and the date that make you keep it; what makes you **withdraw** it. A guardrail: what must not get worse.

### 7. Deliver

Two pages at most: problem and evidence, out of scope, decisions, scenarios, measurement, open questions with name and date. Then, in one line, the most fragile decision.

## Examples

### Good: the decision nobody was raising

> **Sharing a folder with an external accountant.**
> *Decision 3 — the employee who invited the accountant leaves the company.* The access remains, transferred to the administrator, who is informed. Rejected: cutting it off, because a closing under way would be blocked (3 cases out of 14 tickets). Reversible: yes.
> *Not in this version:* rights per document. None of the 14 asks for it.
> *Keep if* sending by screenshot goes from 9 accounts out of 41 to fewer than 3 by April 30. *Withdraw if* fewer than 5 invitations are accepted.

The painful decision is made, justified by cases, and the end is planned.

### Good: stopping before writing

> Request: spec for an internal messaging module. Problem as written: “the teams do not answer each other”. Evidence: one remark in a meeting. **Spec not written.** Proposed check: read 30 exchanges from last week and count the questions left unanswered.

One hour of reading before six weeks of code.

### Counterexample: the decorative PRD

> “Vision: become the reference for collaboration. Personas: Marie, 34, dynamic. Requirements: intuitive interface, optimal performance, error handling. Measure of success: increase engagement.”

No decision. “Marie” is invented. “Error handling” sends the work back to the person coding, who will decide alone on a Friday evening.

## Limits and failure modes

- The specification is an agreement, not a prophecy: correct it when building teaches something, with the date.
- Too many decisions made in advance freeze the team. Leave open what is reversible and local.
- A model readily fills the gaps with plausible rules. Mark as **assumed** everything that does not come from the request.
- Law, payroll, health, safety: the rule comes from a text or a competent person, not from this method.
