---
name: campaign-postmortem
description: Analyzes a finished campaign to draw a decision from it, by separating what it caused from what would have happened without it. Rebuilds the funnel, isolates the step that broke, tests the competing explanations, ends with keep, change or stop. Use after a campaign, a launch, a send, or when someone asks “did it work”. Do not use during the campaign for daily adjustments, or for a controlled A/B test (see experiment-readout).
metadata:
  domain: marketing
  version: "1.0"
  translated-from: "fr-9bf21635323c"
---

# Campaign review

A useful review changes a decision. The one that lists impressions and ends with “encouraging results” changes none. The question is not “how much?” but “**how much more than without it, and what do we do now?**”

## When to use it

- Campaign, launch, trade show, email series that has ended.
- “Was it worth it?”, “do we do it again?”

## When not to use it

- The campaign is still running: wait for the normal time to purchase, otherwise you conclude from the customers in a hurry.
- Test with a control group: read the experiment itself.

## Procedure

### 1. Find what was expected

Goal, figure and date **written before** the launch. If there were none, write so at the top of the review, and do not make one up afterward: compare with the previous period and with the next best use of the same money.

### 2. Rebuild the funnel

From spending to money received, without skipping a step, with number **and** rate:

`seen → clicked → arrived on the page → started → paid → still here at 30 days`

Take the sales from the till or the database, not from the advertising tool, which readily credits itself with other people's. Note the gap between the two.

### 3. Find the first abnormal step

Compare each rate with the company's **own** reference. The first step that drops is the only one to explain: everything that follows inherits from it.

Mixing new customers and existing customers almost always hides the problem. Separate them from the start.

### 4. Estimate what would have happened without it

From the most solid to the most fragile:

1. a comparable area or group that was not exposed;
2. the same weeks last year, corrected for the trend;
3. a question asked at purchase: “how did you hear about us?”;
4. the platform's attribution alone: an **upper bound**, never a result.

Give a range. “Between 12 and 31 more customers” is honest; “43 conversions” is not.

### 5. Put three explanations in competition

For the abnormal step, write at least three causes of a different nature (audience, message, page, price, season, outage, tracking). For each: what you **should see** if it were true, and what you do see. Cross out. Two may remain: say so, and name the test that would settle it.

### 6. Calculate on the margin

`(additional customers × margin per customer) − full cost`

Full cost: media, creation, tools, **time spent**. Revenue is not a gain.

### 7. Decide

- **Do it again**: profitable even at the bottom of the range.
- **Change one thing**: one broken step, likely cause. Recalculate what the repaired step would have given, then **test small** before putting the whole budget back.
- **Stop**: losing even at the top of the range, and no broken step to repair.

A single decision, a person responsible, a date, and **what would change your mind**.

### 8. Deliver

One page: the decision on the first line, the funnel, the range, the cause retained and those ruled out, what the review does not know.

## Examples

### Good: the page had broken

> **Change one thing: repair the form on mobile, then test with €600. No full restart before that.**
> €6,200 spent, 41 customers according to the platform, **29 in the till**, 11 of whom were already customers: 18 new ones, 10 of them on mobile.
> First abnormal step: arrival → start, 9% on mobile against 24% usually; desktop normal.
> Ruled out: message (normal click), season (desktop stable), price (seen later). Retained: a keyboard that had been hiding the button since March 3.
> Result: 9 to 18 more customers than without it, at €150 of margin, that is a loss of €3,500 to €4,850. It took 42 to break even.
> With mobile in order, about 35: better, not yet profitable. Hence the small test. Would change the decision: mobile still under 18%, or more than €150 spent per new customer.

Figures from the till, an isolated cause, and the repair is quantified before being promised.

### Good: we do not know

> Trade show, €14,000, 60 contacts, sales cycle of 5 months. **Too early to conclude.** Check on June 15: it takes 3 signatures to cover the cost. Until then, do not book next year; the booking option runs until June 30.

Knowing when we will know, and what we do not do in the meantime.

### Counterexample: the review that reassures

> “Great visibility with 1.2 million impressions (+38%) and excellent engagement. ROAS of 4.2. A few avenues for optimization: refine the targeting, test new creatives, improve the page.”

No decision. The ROAS comes from the platform and counts existing customers. The avenues are true of any campaign, past or future.

## Limits and failure modes

- Small numbers: under 30 sales, the range is wide. Do not hide it behind a decimal.
- An awareness campaign acts slowly; judging it on the month's sales condemns it, not judging it wrongly protects it. Set an indicator beforehand.
- A single cause is rare. Keep the strongest, mention the next.
- A review written by the people who ran the campaign leans. Have someone else reread the range.
