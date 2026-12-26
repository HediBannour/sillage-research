---
name: metric-contract
description: Sets the definition of an indicator (question, formula, population, moment, source, owner) so that two teams get the same number, and investigates when they do not. Use when two dashboards contradict each other, when creating a KPI, when a figure goes into a report, or when a goal is tied to a measure. Do not use to choose the company's strategy, draw a chart, or read a test (see experiment-readout).
metadata:
  domain: product
  version: "1.0"
  translated-from: "fr-2917d6a7d35a"
---

# An indicator contract

“1,240 active customers” says marketing, “987” says finance. Both queries are correct. There is no calculation error, there are **two questions with the same name**. The contract gives each question a name.

## When to use it

- Two different figures for “the same thing”.
- New indicator, numerical goal, report to investors.
- An indicator improves and nobody believes it.

## When not to use it

- Deciding what the company should aim for: strategy first.
- One-off exploration: a note under the figure is enough.

## Procedure

### 1. Write the decision it serves

“If this number falls below ___, then ___ will do ___.” A sentence that cannot be finished: the indicator is scenery. Remove it, or leave it off the main dashboard.

### 2. Fill in the contract

| Field | To specify |
|---|---|
| Name | Unique and telling: “Customers billed this month”, not “Active” |
| Question | One sentence, without jargon |
| Formula | Numerator and denominator kept separate |
| Grain | Person, account, order: **what is counted** |
| Population | Included and excluded: trials, test accounts, employees, refunded customers, subsidiaries |
| Moment | Date of which event, which time zone, month-end closing |
| Source | The authoritative table and field, only one |
| Stability | Can the past change? Until when? |
| Owner | One person, who settles |
| Guardrail | The indicator that would show we are cheating |

### 3. Build five painful cases

Write five records and say by hand whether they count: *a customer on pause; one refunded the next day; two accounts for one company; a purchase at 11:50 p.m. on the 31st; an employee testing*. **This is the real definition.** Turn them into tests of the query.

### 4. Reconcile two figures

1. Same day, same time zone, same time of extraction.
2. Extract the **identifiers** on both sides, not the totals.
3. Three lists: in both, only on the left, only on the right.
4. Take ten identifiers on each side and explain each one.
5. Classify the gaps by cause until it is **exact to the unit**. “Roughly” hides a second cause.

Then choose: a single definition, or two names.

### 5. Plan for honest cheating

An indicator turned into a goal changes behavior. Ask: *how could we improve it without improving anything?* Response time → empty answers. Tickets closed → closing too early. Pair it with a guardrail read at the same time.

### 6. Change without lying

New definition: new version, date, **recalculation of the past** or a visible break on the curve. Never replace silently, especially if the new figure is better.

### 7. Deliver

The contract, the five cases, the gap explained to the unit if there was one, what changes for whom, and where the definition lives: next to the figure, not in a folder.

## Examples

### Good: a gap of 253 customers, explained

> Marketing 1,240, finance 987. Same extraction, December 1, Paris time.
> Marketing only: **241** free trials, **19** test accounts. Finance only: **7** customers billed without a sign-in.
> 987 + 241 + 19 − 7 = 1,240. Exact to the unit.
> Decision: two names. “Active accounts” (usage, marketing) and “Customers billed” (finance). The report to investors uses the second.

The gap is fully explained, and the ambiguous word disappears.

### Good: a goal with its guardrail

> “First reply in less than an hour” → accompanied by “reopened within 7 days”. The first goes from 52 to 84%, the second from 6 to 19%. **We reply faster and less well.** Goal suspended.

Without the second figure, the team would have been congratulated.

### Counterexample: the definition that is not one

> “Active user: an engaged user who regularly interacts with the platform. Goal: +20%.”

“Engaged”, “regularly” and “interacts” are chosen afterward. To gain 20%, it will be enough to count the opening of an email.

## Limits and failure modes

- A contract does not make the data right: if the source is incomplete, say so in the source field.
- Too many contracts get bypassed. Start with the five numbers management really looks at.
- Some definitions are imposed (accounting, law, bank contract): they take precedence.
- A small group can make a person recognizable. Under ten people, do not publish the detail.
