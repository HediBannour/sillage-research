---
name: experiment-readout
description: Reads an A/B test in the right order (validity, then difference and uncertainty, then usefulness, then decision) with a script that checks the split and gives the interval. Prevents confusing “not significant” with “no effect”. Use when a test is over, when someone asks whether it is significant, which variant to keep, or how long to test. Do not use without random assignment (before/after, chosen areas), for more than two groups without a correction, or for a highly scattered average revenue.
metadata:
  domain: product
  version: "1.0"
  translated-from: "fr-50e34ef72db2"
---

# Read an experiment

The question “is it significant?” comes too early. First: **is the test valid?** Then: by how much, with what uncertainty? Finally: is it worth it? A result that is not significant does not say “no effect”, it often says “we did not look long enough”.

## When to use it

- Results of a test to read, decision to make.
- “Do we stop? It's at 94%.”
- Before a test: duration, sample size.

## When not to use it

- No random assignment: before/after comparison, other biases, another method.
- Three variants or more, ten indicators: the script does not correct for multiple comparisons.
- Revenue per visitor: a few large purchases dominate, resampling is needed.

## Procedure

### 1. Find the plan

Written **before**: hypothesis, a single main indicator, guardrails, smallest useful difference, duration. If it does not exist, say so at the top; the result becomes a lead.

Smallest useful difference: *from what gain would we pay the cost of keeping this change?*

**The test has not started**: calculate the sample size before promising a duration.

```bash
node scripts/readout.mjs --plan 0.034 --min 0.005 --per-week 12000
```

Here, 22,100 people per group, that is four weeks. Halving the useful difference multiplies the sample size by four. Beyond eight weeks, give up the test: bolder change, more frequent step of the funnel, or watching people.

### 2. Check validity

1. **Split**: the script compares the group sizes with the planned share. An anomaly cancels everything, even if the result is pleasing. Frequent causes: slower redirect, robots, exclusion after assignment.
2. **Unit**: the same thing is drawn at random and counted, a person and not a visit.
3. **Duration**: whole weeks, at least one, preferably two.
4. **Stop**: decided in advance? Stopping as soon as it is “green” multiplies false winners.

### 3. Calculate

```bash
node scripts/readout.mjs --a 410/12000 --b 470/12000 --min 0.005
```

`successes/people` for each group, `--split` if the share is not half and half, `--min` in absolute points.

### 4. Read the interval, not the p-value

| Verdict | What can be said | Usual decision |
|---|---|---|
| Invalid | Nothing | Look for the cause, run it again |
| Better | Gain between *x* and *y* | Keep |
| Better, size uncertain | Likely gain, perhaps too small | Keep if it is free to maintain |
| Uncertain | Gain or loss, we do not know | Extend **if planned**, otherwise choose the simplest |
| No useful effect | If there is an effect, it is negligible | Withdraw, move on to something else |
| Worse | Loss | Withdraw, understand |

Always write the difference in points **and** in number per month, with a month's traffic and not that of the test: “+0.5 point, that is 250 orders for 50,000 people a month”.

### 5. Check the guardrails

Refunds, errors, unsubscribes, speed. A gain that moves the problem one month further is not one.

### 6. Resist segments

“It works on mobile!” Ten segments at the 5% threshold give, four times out of ten, at least one “significant” difference due to chance. An unplanned segment becomes **the hypothesis of the next test**, never a conclusion.

### 7. Deliver

One line of decision. Then: validity, difference and interval, monthly equivalent, guardrails, what the test could not see, what would change your mind.

## Examples

### Good: winning without shouting

> **Keep B.** Split as planned, 14 full days, planned stop.
> Orders: 3.42% → 3.92%, that is +0.50 point, **between +0.02 and +0.98**. For 50,000 people a month: from 10 to 490 more orders, 250 in the middle.
> The useful minimum was 0.5 point: not guaranteed. Kept because B costs nothing to maintain. Refunds stable.

The range is shown all the way to the orders, and the reason for keeping is stated.

### Good: refusing a fine result

> B gains 0.79 point with p < 0.001. **Not read**: 50,121 people against 48,012 for an equal split: chance does not do that once in a million. Page B, slower, loses visitors before the count; those who remain are the most motivated. Count on the server side, then run it again.

The best figure of the month is set aside for a good reason.

### Counterexample: the almost significant

> “B reaches 4.5% against 4.0%, that is **+12.5%**! Significance is at 42%, so still a little short, but the trend is very encouraging. On mobile, it's +31%. I recommend rolling out B.”

45 conversions against 40: the interval goes from −1.3 to +2.3 points. The relative percentage inflates five orders, and the segment was found afterward.

## Limits and failure modes

- The interval assumes independent people. A draw by school, team or city requires another analysis.
- Looking every day and stopping at the first favorable result invalidates the interval. Use a sequential method if you have to monitor.
- A novelty effect wears off: check again after a month for a very visible change.
- A test answers the question asked. It does not say whether the chosen indicator is the right one.
