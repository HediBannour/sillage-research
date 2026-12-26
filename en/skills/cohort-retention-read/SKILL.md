---
name: cohort-retention-read
description: Builds and reads a cohort retention table without being trapped by incomplete periods, small numbers and mixed segments, then says where to act. Use when talking about retention, churn, cohorts, customers who leave, or when a curve “collapses” in the last month. Do not use for an isolated accounting churn rate, an A/B test (see experiment-readout) or a cash forecast.
metadata:
  domain: product
  version: "1.0"
  translated-from: "fr-53a29f25e90a"
---

# Read cohort retention

A retention average mixes customers from yesterday and from two years ago. The cohort separates them. But it also lies, in three ways: the last month is not over, three people make a percentage, and two opposite audiences cancel each other out.

## When to use it

- “Are we keeping our customers?”, “is churn rising?”
- A cohort table or curve to interpret.
- Checking whether a product change was of any use.

## When not to use it

- Deciding between two versions tested at random: read the experiment.
- Fewer than 50 customers in total: call the ones who left.

## Procedure

### 1. Define “still here”

A gesture that proves the value was received, at the natural frequency of the product. Payroll: one payroll run in the month. Messaging: one message in the week. **“Signed in” is not a value.** Write the definition above the table.

Check: who is excluded (test accounts, employees, refunded customers)? Is the date that of the sign-up or of the first payment?

### 2. Build

```bash
node scripts/cohorts.mjs activity.csv --until 2026-12-21
```

The CSV contains `user,date` and, if possible, `signup`. `--until` is the last day really covered. The script removes the open months, flags groups under 30 and the drops that several cohorts had in the same month.

Without access to the raw data, ask for the size of each cohort **and** the extraction date before commenting.

### 3. Rule out the three traps

1. **Incomplete diagonal.** The last cells of each row are in the current month. A drop aligned on the diagonal is a calendar effect.
2. **Group size.** Under 30, one customer is worth more than 3 points. Group into quarters.
3. **Mixture.** Redo the table for two or three segments (plan, channel, size). If the curves diverge, the average does not exist.

### 4. Read in three directions, the diagonal first

**1. Diagonally** (same calendar month). Write **the loss of each cell compared with the previous one, arranged by real month**. The M3 of the January arrivals and the M1 of the March arrivals both fall in April:

| Loss, in points | February | March | April | May |
|---|---|---|---|---|
| Arrived in January | −39 (M1) | −9 | **−19** | +15 |
| Arrived in February | | −41 (M1) | **−25** | +16 |
| Arrived in March | | | **−63** (M1) | +14 |

An M1 is compared with the other M1s. **A column where everyone loses more than usual is an event** (outage, price, closure), not a flaw of these cohorts, whether the curve rises again afterward or not. Name it or look for it **before** blaming the most recent cohort.

**2. By row** (one cohort ages), once the open cells, the small groups and the eventful date are set aside: at what moment do people leave? Say **from what age and at what value** the curve stops going down: that is the plateau. No plateau: the product is not making itself indispensable yet, acquisition is filling a sieve.

**3. By column** (same age, successive cohorts): do the new ones stay better than the old ones? This is the only reading that shows progress of the product.

### 5. Locate the loss

| The curve | Look for | Act on |
|---|---|---|
| Drop in the first month, then flat | The value was never reached | First week, targeting |
| Slow decline, without a plateau | Usage dying out | A reason to come back |
| Step at 12 months | Renewal | Proof of value before the due date |
| Rise | Seasonal usage, returns | Definition of “active” |

### 6. Check before concluding

An improvement by column often coincides with a change of **channel** or season. Compare with the same composition. Then say what remains a hypothesis.

### 7. Deliver

The definition, the table without open cells, **the table of losses by real month**, one sentence per direction, **the** priority loss in number of customers (not in points), the hypothesis, and the cheapest check: often five calls.

## Examples

### Good: the drop that did not exist

> “Retention is collapsing in December”: extracted on December 9. The six cells concerned are open. **Once removed: plateau at 41% from M3 on, over 5 cohorts.**
> By column: M1 goes from 58% to 66% since September. But the partner channel appears in September; without partners, 58% → 59%. **The product has not progressed, the audience has changed.**

Two conclusions avoided, each by a simple check.

### Good: the same month for everyone

> Climbing gym, subscribers by month of arrival. January: M1 61%, M2 52, **M3 33**, M4 48. February: M1 59, **M2 34**, M3 50. March: **M1 37**, M2 51.
> Arranged by date (table of step 4), the three heavy losses fall in **April**: the gym closed for eleven days for building work.
> With April set aside, people are lost until M2, then no more: **plateau around 50%**.

Read by row, each cohort seemed to have its own problem. None of them did.

### Good: priority in customers

> Loss M0 → M1: 210 customers per month. Loss M11 → M12: 14 customers, but 38% of the revenue lost. **Two distinct projects**, the order depends on the goal of the quarter: volume or revenue.

The percentage hid what was at stake; the choice is given back to the person who has to make it.

### Counterexample: the commentary on a curve

> “Retention is 72% in month 1 and 35% in month 6, which is within the industry average. The drop in December is worrying. Recommendations: improve onboarding and set up a loyalty program.”

The drop is the current month. The “industry average” has no source. The recommendations would be the same with other figures.

## Limits and failure modes

- The cohort shows when and who, never why. Complete it with interviews (`switch-interview`).
- Comparisons with other companies are worth little: their definitions differ.
- A seasonal or single-use product has no plateau, and that is not a flaw.
- Searching ten segments for long enough ends up finding a gap. Beyond three ways of splitting, treat the result as a lead.
