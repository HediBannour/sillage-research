---
name: form-completion-audit
description: Reworks a form that people abandon or fill in badly, by removing the questions nobody uses, finding the field where people leave, then settling the order, typing on a phone, errors and resuming. Use for a signup, a quote, an application or a payment that does not go through, before creating one, or when support fills it in for people. Do not use if people leave because of the price or a surprise at the end, or for the other states of a screen (see empty-and-error-states).
metadata:
  domain: design
  version: "1.0"
  translated-from: "fr-4b581938d2d8"
---

# A form people finish

Every field is a question put to someone who wanted something else. First, remove some. Then put them in order. Finally, take care of what remains: the phone, the error, going back.

## When to use it

- “People start and do not finish.”
- Support fills in the form over the phone.
- A form to create: step 1 saves half the work.

## When not to use it

- People leave on discovering a price, fees or a commitment: the form is not to blame, announce it earlier. See `landing-proof-page`.
- Empty, waiting, offline: `empty-and-error-states`.
- A first use that is too long as a whole: `onboarding-first-value`.

## Procedure

### 1. Put every field on trial

| Question | If the answer is “nobody” or “you never know” |
|---|---|
| Who reads this answer? | **Remove** |
| Which decision does it change? | **Remove** |
| Can we get it another way? | **Deduce** (city from the address, company from its number) |
| Do we need it now? | **Postpone** until after sending, or to the moment it is used |

What remains has a name next to it: who uses it, for what. Collecting “just in case” is also a legal problem: the GDPR asks you to keep to what is necessary.

### 2. Find the field where people leave

The most useful: **the last field touched before leaving**, and the number of errors per field. Without measurements, watch five people fill it in, without helping them, on their own phones. Do not shorten at random: often, a single field drives people away.

### 3. Put in order

Start with what is easy and linked to the goal. End with what is sensitive, with the reason written next to it. One column. On a phone, or if the answers change what follows: one question per page.

### 4. Set up the input

| Point | Rule |
|---|---|
| Label | Always visible, above. Gray text inside the field disappears when you type: it is not a label |
| Keyboard | `type="email"`, `type="tel"`, `inputmode="numeric"` for a code. Not `type="number"` for an identifier |
| Autofill | `autocomplete` filled in, pasting allowed, everywhere |
| Format | **Accept what people write**: spaces, dots, +33. Clean it up yourself |
| Optional | Spell it out: “(optional)” |
| Help | In the page, next to the field, not in a tooltip |
| Checkboxes | Never checked in advance |

### 5. Write the errors

- Not while typing. On leaving the field, or on sending.
- On sending: a summary at the top, and the same message under each field. Focus goes to the first one.
- The message says **what to write**: “One digit is missing: the zip code has 5.” Not “Invalid field”.
- **Never erase an answer**, even a wrong one.
- The send button stays active. A gray button does not say what is missing.

### 6. If it is long

Announce what people will need at hand **before** they start. Save as they go, let them pick it up again on another device. Going back loses nothing. Never ask the same thing twice. Review before sending.

### 7. Take care of the end

Say what was received, what happens now, when, and how to correct it.

### 8. Plan the measurement

Started, finished, errors per field. And **quality downstream**: a removed field that forces you to call every customer back costs more than it brings in.

### 9. Deliver

A table *field, who uses it, decision* (keep, remove, deduce, postpone), the new order, the error messages written out, the input settings, and what will be measured.

## Examples

### Good: from 23 questions to 9

> Joining an association. “Occupation” and “number of children”: nobody reads them. **Removed.** “Date of birth” is used to know whether a parent's consent is needed: replaced with “Are you under 18?”. “Preferred payment method”: asked at the time of paying.

The treasurer went over the list: they used nine answers out of twenty-three.

### Good: a single field drove people away

> Request for a repair. Last field touched before leaving, four times out of ten: “contract number”. It is on the back of a bill nobody has at hand in a flooded basement.
> Made optional. Support finds the contract from the name and the town.

Removing ten other fields would have changed nothing.

### Counterexample: the punishment

> “Error: invalid field.” Every field is empty again. The phone number was refused because of its spaces.

The person answered correctly. It is the machine that could not read, and it is the person who starts over.

## Limits and failure modes

- Some questions are mandatory (identity, health, credit). Do not remove them: explain why, and place them well.
- Fewer fields is not always better: the right question can prevent a bad appointment.
- A smoother form must not hide a commitment. No fees discovered at the end, no trick checkbox.
- With few visits a week, five observations are worth more than a numerical test.
