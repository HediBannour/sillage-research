---
name: query-result-audit
description: Checks a figure from a query or a spreadsheet before it goes to a meeting, with quick cross-checks (known total, duplicates, period, joins, missing values), and says what is certain. Use when a figure surprises, when a query has just been written or generated, or before sending to management. Do not use to define the indicator, or to optimize a slow query.
metadata:
  domain: finance
  version: "1.0"
  translated-from: "fr-c748d4cfed0c"
---

# Check a figure before sending it

A wrong query does not crash. It returns a number, with two decimals. The doubt therefore has to come from you, before the meeting.

## When to use it

- Surprising figure, query that is new or written by an assistant, report to management.

## When not to use it

- The word itself is disputed, like “active customer”: `metric-contract`.
- The query is right but too slow.

## Procedure

### 1. Write the expected order of magnitude

**Before** looking. “About 400 orders a day, so 12,000 a month.” A gap of more than 20% calls for an explanation, in both directions. Good surprises are checked twice.

### 2. Cross-check with an independent source

The same total seen another way: accounting, screen of the product, bank statement, count by hand over one day. Another query on the same table is not independent.

### 3. Count the rows at each step

```sql
SELECT count(*), count(DISTINCT order_id) FROM orders WHERE created_at >= '2026-11-01' AND created_at < '2026-12-01';
SELECT count(*), count(DISTINCT o.order_id) FROM orders o JOIN order_lines l ON l.order_id = o.order_id WHERE …;
```

If the first number grows after a join while the second does not move, each order is counted several times. **This is the most frequent error**, and it always inflates the sums.

### 4. Go through the seven traps

| Trap | Check |
|---|---|
| Join that multiplies | Rows against distinct identifiers |
| Join that removes | Count the missing ones with `LEFT JOIN … IS NULL` |
| `NULL` | `<> 'canceled'` also leaves out the empty ones |
| End of period | `<= '2026-11-30'` loses almost all of the 30th |
| Time zone | Sales of the 1st at 12:30 a.m. filed under the day before |
| Canceled, tests, internal | Count them, then decide |
| Average of averages | Recalculate from the totals |

### 5. Follow one case by hand

Take a real customer. Calculate their figure with their invoices. Compare. A single case often finds what ten rereadings miss.

### 6. Look at the edges

The five largest values, the five smallest, the first and the last day, the rows without a category. An order of €1,000,000 is rarely good news.

### 7. Deliver

The figure, with period, scope and time of extraction; the cross-checks done **and their gap**; what is excluded; a level of confidence in words: cross-checked, plausible, or not to be circulated. The query in an appendix.

## Examples

### Good: 1.8 times too much

> Expected: €310,000. Obtained: €558,000. 4,120 rows for 2,290 orders: the join on the lines repeats the total of the order. Sum redone before the join: €311,400. Accounting: €311,400.

The order of magnitude written in advance triggered the search.

### Good: saying that you do not know

> Gap of 3% with accounting, unexplained at noon. Sent: “€311,000, within 3%. Gap under analysis, answer tomorrow.”

### Counterexample: the tidy spreadsheet

> The total is formatted, in bold, with a green arrow. Nobody compared. The test orders, €41,000, are in it.

The presentation took the place of proof.

## Limits and failure modes

- Two sources can share the same error. One case followed by hand remains indispensable.
- An exact cross-check is not always possible: date the extraction, data moves.
- For a regulatory or accounting figure, validation belongs to the person responsible.
