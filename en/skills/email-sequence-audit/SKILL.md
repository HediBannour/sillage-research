---
name: email-sequence-audit
description: Rereads a series of automated emails as the person who receives it, checks triggers, overlaps, consent and unsubscribing, removes the messages without a reason and rewrites the others. Use when a welcome, reminder or win-back sequence brings little, when unsubscribes rise, or before writing a new one. Do not use for an editorial newsletter, or for cold outreach (see first-contact-message).
metadata:
  domain: marketing
  version: "1.0"
  translated-from: "fr-d107f072192e"
---

# Audit an email sequence

Most sequences were written one message at a time, by three people. Nobody has ever received them in order. That is where we start.

## When to use it

- “Our welcome sequence does not convert”, unsubscribes on the rise, emails that cross each other.

## When not to use it

- The messages arrive in spam: first settle SPF, DKIM, DMARC and the reputation of the domain.
- The product loses people at first use: `onboarding-first-value`.
- Writing to people who asked for nothing: `first-contact-message`.

## Procedure

### 1. Receive it

Sign up with a brand-new address, or rebuild the real series received by one person over 30 days, **all** automations included. Note date, time, sender, subject.

### 2. Draw the map

| No. | Trigger | Waits | Stops if | Reason to exist for the person |
|---|---|---|---|---|

An empty last column: the message is removed. “To stay present” is not a reason for the person.

### 3. Look for the logic errors

- **Crossing**: two sequences on the same day.
- **Lag**: “Get started now” when it is already done.
- **Loop**: a reminder that continues after the purchase, the cancellation or a reply.
- **Gap**: nothing at the moment when the person is stuck.

A missing stop condition is more serious than a bad sentence.

### 4. Check the law

Consent or legitimate interest depending on the case, a subject that tells the truth, an identifiable sender, a **one-click unsubscribe** that works. Distinguish a service message (invoice, password) from a commercial message: no advertising is slipped into the first. When in doubt, ask a lawyer.

### 5. Judge each message

- A single idea, a single gesture.
- The subject announces the content; the first two lines are useful on their own, in the preview.
- Readable without images, on a phone, in less than 30 seconds.
- Written by a person who can read the reply. `noreply` closes the best source of information.

### 6. Trigger on an act, not on a calendar

“Three days after sign-up” says something about the calendar. “Imported a file, invited nobody” says something about the person.

### 7. Measure what counts

Opens are distorted by software that loads images in advance. Follow the **intended act** within seven days, and compare it with a small group that receives nothing. Without that group, you credit the email with what would have happened anyway.

### 8. Deliver

The corrected map, the messages removed with their reason, the rewritten texts, the stop conditions to program, the measurement and the control group.

## Examples

### Good: eight messages turned into three

> Eight messages in twelve days. Four without a reason, one duplicating billing. What remains: “Your first file” if nothing is imported after one day, “A column is missing” if the import failed, “Your trial ends on Thursday” with what will be kept. Each one stops as soon as the act is done.

### Good: stating the end of the trial

> Subject: “Your trial ends on Thursday 14”. Body: what stops, what remains (the data, 60 days), the price, how to leave. One button.

No threat, and the replies arrive at a real address.

### Counterexample: the fake conversation

> Subject: “Re: our call”. “Did you see my last message?” sent by a machine to someone who never called.

The subject lies. Opens go up, trust and deliverability go down.

## Limits and failure modes

- A control group requires volume. Below a few hundred people, reading the replies is worth more.
- The rules differ from country to country and depending on whether the recipient is a business or a private individual.
- Removing messages can lower a figure in the short term. Set the length of the trial in advance.
