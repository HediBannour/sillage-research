---
name: vendor-renewal-review
description: Prepares the decision on a supplier contract or a subscription before it renews by itself, with the last day to give notice calculated, the real usage set against the invoices, the cost of leaving, three options with figures and the letter ready. Use when an end date is approaching, when a supplier announces an increase, when nobody knows who still uses a tool, or to sort through subscriptions. Do not use to read a contract that is not signed yet (see contract-first-read), to run the negotiation (see negotiation-trade-plan), or for the renewals of your own customers (see renewal-risk-review).
metadata:
  domain: ops
  version: "1.0"
  translated-from: "fr-b004c83bd28f"
---

# Decide before the contract does

A contract that renewed by itself was chosen by nobody. The date that matters is not the end date: it is the **last day to give notice**, often several months earlier. After it, there is no choice left, only an invoice.

## When to use it

- “The subscription renews in the spring, do we keep it?”
- An increase announced, a budget to redo, a supplier bought by another, a team that changed tools.
- A list of subscriptions whose use nobody knows.

## When not to use it

- Contract received, not signed yet: `contract-first-read`.
- The decision is made, better terms have to be obtained: `negotiation-trade-plan`.
- It is your own customers who renew: `renewal-risk-review`.
- A code library: `dependency-adoption-check`.
- An open disagreement with the supplier: a lawyer, before any letter.

## Procedure

### 1. Find the date, in the signed contract

Not in the invoice, not from memory. Four things to note, with the clause: the last day of the period, the length of the renewal, the notice period, **the form of the letter** (registered mail, email, a button in an account).

`scripts/notice.mjs <last day> <notice period> --renews=<length>` gives the last day, the day to mail the letter, and how long you are committed if you do nothing. “Renews on March 1” means that the last day is the day before.

Contract nowhere to be found: ask the supplier for the signed copy, in writing, today.

### 2. Write at the top what silence costs

Price of the next period, increase included, and end date. “Do nothing: €27,000 and three years.” This is the line that makes people decide.

### 3. Measure usage, not licenses

| Question | Where to look |
|---|---|
| What was paid over twelve months, all included? | Accounting: options, overruns, minimum charge |
| Who used the feature **we are paying for**? | The tool's log, over 90 days |
| What happens on Monday if we cut it off? | The people, one by one |
| Which tool already paid for does the same thing? | The list of subscriptions |
| Was the promised service delivered? | Outages, tickets, missed visits, dated |

A login is not usage. And rare usage is not useless usage: the person who opens the tool once a year may do it to meet an obligation. **Talk to them before cutting it off.**

No data: write “usage unknown” and ask the supplier for the report. No estimated percentage.

### 4. Put a figure on leaving by trying it

Run the export **now**, and have someone open it: attachments, history, accented letters, access rights. An export that was never tried is an unknown, to be written as such.

Then count: the price of the replacement, the days of work, the period when both are paid, the connections to redo, and **what the law requires you to keep** (invoices, payroll, files). Where those documents will live is decided before the letter.

### 5. Set out three options over the same period

| | Keep as is | Reduce or renegotiate | Leave |
|---|---|---|---|
| Cost over the period | | | |
| What we lose | | | |
| To do, and by when | | | |
| What we still do not know | | | |

One recommendation in one sentence, and what would change it.

### 6. Ask early, and for little

While the notice period is still open. In this order: match the volume to the usage, shorten the renewal, shorten the notice period, cap the increase in writing, guarantee the export. The price last.

The discussion drags on? Ask for **a written extension of the notice date**, accepted by both sides. “Don't worry, we'll work something out” on the phone suspends nothing. Never announce a departure you are not ready to make.

### 7. Get a decision

One name, one date, before the day to mail the letter. And choose in advance what happens **without an answer**: the letter goes out, or the contract continues. Otherwise, the contract chooses.

### 8. Send, prove, note what comes next

The letter: contract reference, clause, end date, refusal of the renewal, request for confirmation, for the export and for the erasure of the data. In **the required form**, with the proof of sending and of receipt filed next to the contract.

The same day: the next notice date in the calendar of **two** people. Accounts are closed and the payment stops **at the end**, not before.

### 9. Deliver

One page: the date and what silence costs, the usage with its sources, the three options, the recommendation, who decides and when, the draft letter. **A person decides, signs and sends.**

## Examples

### Good: the rule written in advance

> Ticketing software of a museum. End of the period: June 30, 2027, three months' notice, renewal for three years. Last day: Tuesday, March 30. To be mailed by March 16.
> **Do nothing: €27,000 and a commitment until June 30, 2030.**
> Decision requested from the director by March 1. Written underneath: “Without an answer that day, the letter goes out.”

You can always sign again. You do not get out of three years with a simple email.

### Good: the tool opened once a year

> A floor plan tool, one single person, opened three times in twelve months. Everyone wants to cut it. We call them: every January, they take the evacuation plan out of it, and it is mandatory.
> Option chosen: export the plans, redraw them in the drawing tool already paid for, have them approved, **then** leave at the end date.

The figure said “useless”. The call took four minutes.

### Counterexample: advice without a date

> “The tool seems underused given its cost. We recommend negotiating a 20% discount or exploring alternatives.”

No date: the notice period ended eleven days ago. No measured usage, nobody to decide, and a discount requested by someone who has nothing left to offer in return.

## Limits and failure modes

- The calculation follows the usual reading of a notice of “at least three months before the end”. The contract may count differently, and its text prevails. When in doubt, mail it earlier.
- Notice date missed: the contract has probably renewed. Read the exit clause, ask openly for a gesture, note the next date. Do not make up a legal argument.
- In France, a service provider must remind in writing an individual, and an association or a co-ownership that does not act for professional purposes, that they can refuse the renewal, between three months and one month before that right ends. Without this reminder, the customer leaves whenever they want, free of charge (Consumer Code, L215-1 and L215-3). Between businesses, the contract decides. Rule checked in December 2026, to be confirmed.
- The usage report is about a feature and a team. It is not there to monitor a person.
