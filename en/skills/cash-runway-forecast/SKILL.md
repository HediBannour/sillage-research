---
name: cash-runway-forecast
description: Builds a 13-week cash forecast from the real dates of collection and payment, finds the day of the low point in three scenarios, and ranks the decisions by how long they take to act. Use when asked how long we can last, whether we can hire or buy, for a cash plan, or when a big customer pays late. Do not use for a yearly budget, an income statement, a valuation, or as tax or legal advice.
metadata:
  domain: finance
  version: "1.0"
  translated-from: "fr-befece957a05"
---

# Cash over 13 weeks

A profitable company can run out of money on a Friday. The division “balance ÷ monthly spending” hides that Friday. So we follow **dates and amounts that move**, not months or invoices issued.

## When to use it

- “How long can we last?”, “can we hire in March?”
- A large customer pays late, a loan is being negotiated.
- Every week when less than six months remain.

## When not to use it

- Annual budget, profitability, value of the company: other models.
- Payments already impossible: call the accountant today. In France, a company that can no longer pay its debts as they fall due (*cessation des paiements*) must declare it **within 45 days**; do not replace that advice.

## Procedure

### 1. Start from the bank balance

Today's balance, on the statement, all accounts together. Not the accounting balance. Remove what does not belong to the company and will have no line further down: advances to return, security deposits, blocked sums. The VAT to pay over, on the other hand, is a **dated outflow** (step 3): removing it here too would count it twice.

### 2. List the receipts at their likely date

For each invoice: amount **including VAT**, due date, and the date when *that particular customer* usually pays. A customer who pays at 52 days will pay at 52 days.

Mark `sure` only if the invoice has been sent and is not contested. A contract that is “almost signed” is not certain. An automatic debit is `fixed`: it does not slip.

### 3. List the outflows, forgotten ones included

Net salaries **and** social contributions, which leave on two dates; VAT; income tax and installments; rent; loan repayments; annual insurance; bonuses, paid leave, equipment. Go through **twelve months of statements**: what gets forgotten is annual or quarterly.

### 4. Set a floor

The amount below which you act, not zero. Usual starting point: one month of salaries and contributions. Write it down before seeing the result.

### 5. Calculate

```bash
node scripts/runway.mjs forecast.json
```

Model to copy: `assets/previsions-exemple.json`. The script gives the balance of each week and **the day of the low point** in three cases: planned, receipts 21 days late, only what is certain.

### 6. Read

- The **low point**, not the final balance: the thirteenth week can look good.
- The gap between “planned” and “+21 days” measures how much you depend on good payers.
- The largest customer as a share of receipts: beyond a third, redo the calculation **without them**.

### 7. Rank decisions by how long they take to act

| Effect in | Decisions |
|---|---|
| Days | Chase by phone, invoice what is delivered, postpone a purchase |
| Weeks | Deposit on order, spread payments with a supplier, more time requested from the tax office **before** the due date |
| Months | Prices, a hire pushed back, credit line, funding |

Rule: a credit line is requested when you do not need it. If the dip is in five weeks, only the first two rows count.

For a hire, add it to the file (salary, contributions, equipment) and compare the low points. The answer is a date, not yes or no.

### 8. Deliver

First: *“Low point: €X on [date]. Floor crossed: yes or no, in which scenario.”* Then the table, the three most fragile assumptions, the decisions with their deadline, what is missing. Redo it every week, and note **the gap between planned and actual**: that is what makes the model reliable.

## Examples

### Good: the dip was a Friday in February

> Floor: €22,100, one month of salaries and contributions.
> **Planned: €23,500 at the lowest, on March 5. With 21 days of delay: €8,800 on Friday, February 5, below the floor from January 28 on. With only what is certain: €10,800 on March 28.**
> The €18,000 invoice of customer A makes the February dip. The March project makes the one in March.
> To do before January 15: call A to confirm the date; offer the software publisher a payment in two installments; ask the accountant whether the January VAT can be spread out.
> To do before March 1: if the €15,000 project is still not signed, push back a March expense. It does not count in the scenario with only what is certain.

The three scenarios, a culprit for each dip, actions that take effect in time. With “planned” alone, we would have said “it holds”.

### Good: a hire becomes a date

> Another company, floor of €16,000. Hire on February 1: low point at €2,100. On April 1: €17,400. **April, if invoice B is received by February 12.** Check on that day.

The condition can be observed.

### Counterexample: the division

> “You have €38,000 and spend €24,700 a month, that is 1.5 months of runway. With your €45,000 of invoices to come, you are safe until summer. Consider reducing your costs.”

No date. The invoices are counted as money, including an unsigned project. The VAT of January 24 is forgotten.

## Limits and failure modes

- Thirteen weeks are precise, twelve months are not. Beyond that, move to ranges.
- The script applies the same delay to everyone. For a specific customer, change their date.
- A model that is never compared with reality gives false comfort from the second month on.
- Taxation, payment terms and procedures depend on the country. This skill prepares the conversation with the accountant, it does not replace it.
- Bank statements are confidential: work on neutral labels if the tool is not internal.
