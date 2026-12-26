---
name: help-article-from-tickets
description: Writes a help article from real requests, with the customers' words, an answer from the first line, steps that were tried, the cases where it does not work, and a measure to know whether it avoided requests. Use when the same question comes back, when an article exists but people write anyway, or after an interface change. Do not use to work around a product defect that would be better fixed.
metadata:
  domain: support
  version: "1.0"
  translated-from: "fr-5ecfae6b5e01"
---

# An article that avoids a request

The article written from the product is called “Managing export settings”. The customer typed “my file is empty”. They will never meet.

## When to use it

- Same question ten times this month, article read but request sent all the same.

## When not to use it

- The question comes from a defect or a confusing word: fix the product. The article is a bandage, with a removal date.
- Sorting the requests: `ticket-triage`.

## Procedure

### 1. Read fifteen real requests

Copy their exact words, **without personal data**. Note what they want to do, what they see, what they have already tried. Count the wordings: the most frequent becomes the title.

### 2. Check that it is a single question

“My export is empty” can have three causes. Three causes, a single article, and **a sort at the very start**: “What do you see?”

### 3. Do it yourself

With a brand-new account, the right plan, the right role, on a phone too. Note each screen. An article written from memory is wrong from the second step.

### 4. Write in this order

1. **Title**: their question, their words.
2. **Answer** in one or two sentences, before any explanation.
3. Numbered **steps**: one gesture per step, the **exact** name of the button, and what is seen afterward.
4. **If it does not work**: the two or three real cases, with their way out.
5. **Who can do it**: role, plan, limits. At the beginning if it blocks half the people.
6. A link to write to us, with what to attach.

### 5. Illustrate little

A screenshot only where people get lost, tightly framed, with alternative text. No real data. Each screenshot is a debt: it ages at the next change.

### 6. Put it where the question arises

Near the button, in the error message, in the automatic reply, in the search with the other wordings. A good article that cannot be found does not exist.

### 7. Have it tried

A person who does not know the subject follows the article without help. They stop? The step has to be rewritten.

### 8. Measure

Requests on this subject, per thousand active customers, 30 days before and after. Read those that cite the article: they are the most instructive. Add a review date and a person responsible.

### 9. Deliver

The article, the wordings to add to the search, the place to put it, the measurement, and the **product defect** behind the question, if there is one.

## Examples

### Good: the customer's title

> Title: “My export is empty”. Answer: “The export follows the filter displayed. If the table shows *No results*, the file will be empty too.” Three steps to remove the filter. If the table is full: the file exceeds 50,000 rows, here is how to split it.

From 41 requests a month to 12.

### Good: the article that was not written

> Twenty people look for “Archive”. The button is called “Close out”. The word is changed in the product. The requests stop within a week.

### Counterexample: the manual

> “The export module is a powerful and flexible feature. It revolves around three concepts.” The answer arrives in the seventh paragraph, with a button renamed in May.

## Limits and failure modes

- Fewer requests can mean more people giving up. Also look at whether the action succeeds.
- A subject that touches money, health or safety must keep easy access to a person.
- Translating an article without redoing the action in the other language produces buttons that do not exist.
