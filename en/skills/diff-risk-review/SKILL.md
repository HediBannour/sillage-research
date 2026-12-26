---
name: diff-risk-review
description: Rereads a diff in the order of risk and not of files. Spots what the change can break outside the diff, looks for the missing lines, and gives few remarks, each with a concrete failure scenario. Use when asked for a code review, an opinion on a branch or a pull request, or whether “it can be merged”. Do not use for the security of a whole feature (see security-boundary-review), an architecture review without a diff, or style that a linter can check.
metadata:
  domain: dev
  version: "1.0"
  translated-from: "fr-85a15b3e1a9e"
---

# Review by risk

A review serves to answer one question: *what breaks if we merge, and for whom?* Twenty style remarks hide the answer. Three proven remarks give it.

## When to use it

- “Can you review?”, “do we merge?”, a pasted diff or a named branch.
- Before your own merge, with a cool head.

## When not to use it

- Knowing who can read or do what across a whole feature: `security-boundary-review`. Compliance: another trade.
- The diff does not exist yet: discuss the design.
- Formatting, import order: the tool does it, do not comment on it.

## Procedure

### 1. Understand the intention

One sentence: what the user will be able to do afterward. If the diff does **two things**, say so first and suggest splitting: a reorganization mixed with a change of behavior cannot be reviewed.

### 2. Rank the files by blast radius

Read in this order, and stay longer at the top.

1. **Irreversible**: migrations, data deletion, money, messages sent.
2. **Boundary**: permissions, user input, public API, stored format.
3. **Shared**: function called from elsewhere, default value, configuration, dependency.
4. **Local**: screen, text, test.

A 900-line diff often has 40 lines of rank 1 or 2. Spend half the time there.

### 3. Leave the diff

For each signature, default value or format changed, **look for the callers**. That is where regressions are: the diff shows what changed, not what depended on it.

Without access to the repository, write “not checked: callers of `X`” instead of assuming.

### 4. Look for the missing lines

| The diff contains | Look for what is missing |
|---|---|
| A new route | The check that the object really belongs to **this** user |
| A new state or an enum value | The places that list the old ones |
| A write | What happens the second time it runs |
| Two writes | What remains if the second one fails |
| A network call | Timeout, error, empty answer |
| A read followed by a write | Two requests at the same time |
| A bug fix | A test that fails **without** the fix |

### 5. Prove each remark

Write the scenario: *precise input or state → wrong result*. If you cannot, there are three ways out:

- check it (read the caller, run it);
- ask it as a **question**, without passing it off as a defect;
- throw it away.

### 6. Sort

- **Blocking**: loss or leak of data, wrong amount, undue access, outage, certain regression.
- **To fix**: real defect, can be worked around, followed by a dated ticket if we merge.
- **Question**: the intention is not clear.

Beyond seven remarks, keep the most serious and say that there are others of the same kind. Personal preferences are not remarks.

### 7. Deliver

The verdict first: *merge*, *merge after fixing…*, or *do not merge*. Then the remarks: `file:line`, scenario, smallest fix. Then **what was not checked**. If nothing is found, say so in one line; do not invent a remark to look useful.

## Examples

### Good: the missing line

> **Do not merge.** `routes/invoices.ts:41` — the invoice is read by its `id`, without filtering on the company. A signed-in user of company A who opens `/invoices/8123` sees company B's invoice. Fix: add `companyId` to the `where`, return 404. The two other routes in the file already do it.
> Not checked: the CSV export, absent from the diff.

One scenario, one line, one fix, and the limit of the review.

### Good: nothing to say

> **Merge.** Change of labels, 6 files. Checked: no translation key renamed, no test looks for the old texts.

A short, supported review is worth more than five suggestions.

### Counterexample: the decorative review

> “Excellent work! A few suggestions: add comments, rename `data` to `responseData`, consider more tests, handle errors, think about performance.”

No file, no scenario, no verdict. “Handle errors” does not say which one or what breaks. The review could be pasted under any diff.

## Limits and failure modes

- Reading is not running. A concurrency or performance behavior is observed, it cannot always be deduced.
- A diff beyond 600 useful lines is not reviewed well in one go: ask for it to be split, or announce what was skimmed.
- False positives are costly: after three false alarms, the team stops reading. When in doubt, a question.
- Risk of indulgence toward your own code: review it from the user's scenario, not from your memories.
