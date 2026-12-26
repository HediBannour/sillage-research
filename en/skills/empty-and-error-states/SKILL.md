---
name: empty-and-error-states
description: Draws up the full list of the states of a screen (empty, partial, waiting, error, forbidden, offline, overfull) and writes for each one what is seen, what is said and what can be done. Use when a screen only exists with its ideal data, before a release, or when support receives screenshots of empty screens. Do not use to redo the visual identity or to fix the breakdown itself.
metadata:
  domain: design
  version: "1.0"
  translated-from: "fr-540c5a58c75a"
---

# The states the mock-up forgets

The mockup shows twelve customers with short names. On the first day, there are none. The next day, the network goes down. A screen is finished when those days are designed.

## When to use it

- “The screen is ready”, with a single, filled mockup.
- Messages such as “An error occurred” in the product.

## When not to use it

- The outage is happening now: repair it, see `incident-first-hour`.
- People abandon a form: `form-completion-audit`.
- The request is about the general tone of the brand.

## Procedure

### 1. Draw up the grid

For each area that displays data:

| State | Question |
|---|---|
| Empty, first time | What to do so that it is no longer empty? |
| Empty after a filter | How to go back? |
| Waiting | What do we already know? How long? |
| Partial | What is missing, and is the rest reliable? |
| Error by the person | What to correct, and where? |
| Error on our side | Is the work lost? What to do now? |
| Forbidden | Who can give access? |
| Offline | What can still be done? |
| Too full | 1, 100 and 100,000 rows; a name of 80 characters |

A cell can be “impossible here”, with the reason.

### 2. Tell two kinds of empty apart

The empty state **at the start** teaches: one sentence, one action. The empty state **of a filter** reassures: “No results for *paid in March*” and a button to remove the filter. Mixing them up makes people think the data has disappeared.

### 3. Write each message in three beats

1. What happened, in the person's words.
2. What is safe: “Your draft is kept.”
3. What they can do, as a verb on the button.

No mechanical apology, no code on its own, no humor when someone has lost something. An error code is useful to support: small, copyable, at the end.

### 4. Do not lie about the wait

- Under 300 ms: nothing. A flash of loading makes it feel slower.
- From 0.3 to 2 s: a skeleton **in the shape of the content**.
- Beyond that: say which step is under way. A percentage only if it is real.
- After 10 s: let people leave and tell them when it is done.

### 5. Put the error in the right place

Under the field if it concerns a field. At the top of the area if the area failed. Full page only if nothing else can be used. A notification that disappears **never** carries an error to correct.

### 6. Check by provoking

Cut the network, answer 500, 403 and an empty list, slow down to 5 seconds, paste a name of 80 characters. Take a screenshot of each. With a screen reader, the error must be announced and focus must go to the first field at fault.

### 7. Deliver

The filled grid, the final texts, the screenshots or the way to provoke each state, and what remains unanswered.

## Examples

### Good: empty list at the start

> **No invoices yet.** Import last year's, or create the first one. `Import a file` `Create an invoice`

Two real paths, no drawing of an empty box.

### Good: failed save

> **Your changes are not saved yet.** The connection is down. They stay on this device and will be sent when the network is back. `Try again now`

We know what is lost: nothing.

### Counterexample: the error that does not help

> 😕 Oops! Something went wrong. Error 0x8004. `OK`

No cause, no word on the work, no next step. The button closes the only information.

## Limits and failure modes

- Every state designed must exist in the code. An error mockup without a trigger will never be seen.
- Some errors must not be precise: a refused sign-in does not say whether the address exists.
- Too many states in one frame often signals a screen doing two jobs.
