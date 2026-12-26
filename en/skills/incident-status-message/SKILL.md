---
name: incident-status-message
description: Writes the messages meant for customers during an outage, from the first to the last, with who is affected, what still works, what to do in the meantime and the time of the next message, without an assumed cause or a promised recovery. Use when a service is down or slowed down and people have to be told through a status page, an email, a text message, a phone greeting or a support reply, and when recovery has to be announced. Do not use to run the repair (see incident-first-hour), for the review afterward (see incident-review), or to warn about a data leak (see data-breach-first-day).
metadata:
  domain: support
  version: "1.0"
  translated-from: "fr-3de26b52559f"
---

# Tell people during the outage

During an outage, a customer wonders three things: is it me, what can I do, when will I hear from you? “Our teams are fully mobilized” answers none of them. So they will call to ask.

## When to use it

- An outage or a strong slowdown that customers have noticed, or will notice.
- The outage goes on and nobody has written anything for an hour.
- It is back: what remains is to say so, and to say what has to be done again.
- A planned interruption: same message, sent beforehand, with a start and an end.

## When not to use it

- The damage has to be stopped first: `incident-first-hour`.
- It is over, we want to understand: `incident-review`.
- Personal data was seen or taken: `data-breach-first-day`. The content of that message is set by law.
- Only one person is hindered: a reply, and `bug-report-from-customer`.

## Procedure

### 1. Gather five facts, and mark the holes

*Who* is affected, *what they can no longer do*, *since what time*, *what still works*, *what to do in the meantime*. Ask the person coordinating the repair for them.

A missing fact is written “we do not know yet”, or not written. “A few users” is a number: it is checked like the others.

### 2. Choose a single place that is the reference

A status page, hosted somewhere other than what is down. The email, the text message, the phone greeting and the support replies say the essential and point to it. Without a status page, a single dated message, completed from the bottom.

### 3. Send the first one within a quarter of an hour

Three lines are enough. Waiting to know the cause is the most common reason for silence, and the worst.

> **10:20.** [What can no longer be done] since 10:05, for [whom]. [What still works.] In the meantime: [an action]. Next message at 10:50, even if there is nothing new.

### 4. Say what to do, and what not to do

It is the most useful sentence. “Do not place your order again: it may already be recorded.” “Stay logged in.” “Write your sales down on paper, you will enter them tonight.”

Have it approved by someone who knows the product: bad advice creates a second outage.

### 5. Keep to the announced time

| Situation | Rhythm |
|---|---|
| Work has stopped | Every 30 minutes |
| Trouble, with another way of doing it | Every 2 hours |
| Long repair, night | “Next message tomorrow at 7 a.m.” |

With nothing new, write anyway: “Still down, we are still looking. Same instructions.” One missed time, and nobody believes the next ones.

### 6. Keep the same facts everywhere

| For | What changes |
|---|---|
| Blocked customers | Email or text message. The action first |
| Customers not affected | The status page only. Do not worry the whole list |
| Support | A ready answer, and what must not be promised |
| Sales | Whom to call, in order of damage |
| Phone | Fifteen seconds, at the very start of the greeting |

Text, never an image. The time with its time zone as soon as some customers are elsewhere.

### 7. Reread for what must not be written

- An assumed cause, a supplier or a person to blame.
- “Back within the hour”, if nobody stands behind that hour.
- “No data was lost”, if nobody has checked.
- “Slight slowdown”, when nothing works.
- “Inconvenience caused”, “as soon as possible”, and jargon.
- A detail that would help someone attack the service.

### 8. Write the end

“Back since 11:40”, once seen **on the customers' side**, not when the fix goes out. Then: what has to be done again, what may have been lost, whom to write to.

A single apology, for the consequence: “You could not take payments for 95 minutes. We are sorry about that.” A review is promised only with a date and someone to write it. Compensation is a decision, it is not improvised in a message.

### 9. Deliver

The messages ready, one per channel, with their times; the facts that are missing; the time of the next one and who writes it. **A person approves and sends.**

## Examples

### Good: the message that announces nothing

> **2:10 p.m.** The registers have not accepted cards since 1:55 p.m., in every store. Cash works. In the meantime: do not run a refused card again, the customer could be charged twice. Next message at 2:40 p.m.
> **2:40 p.m.** Still down, we are still looking. Same instructions. Next message at 3:10 p.m.

The second one teaches nothing, and it is the more important of the two: it arrives at the time announced.

### Good: checking “a few users”

> Proposed: “A problem at our hosting provider is affecting a few users.” Checked: two customers out of five, and the hosting provider reports nothing.
> Sent: “Two customers out of five have not been able to open their documents since 8:30 a.m. The others are working normally. We are checking that the files are intact: answer at 9:30 a.m.”

### Counterexample: the message for nobody

> “We are currently experiencing technical disruptions. Our teams are fully mobilized to restore normal service as soon as possible. We apologize for any inconvenience caused.”

No time, no scope, no action. The phone lines will be saturated in ten minutes.

## Limits and failure modes

- An agent without access to the systems observes nothing. It asks for the facts and leaves the holes visible.
- Health, energy, banking, telecoms: an authority sometimes has to be told, within a short time. Ask the person in charge of compliance.
- Too many channels at once end up contradicting each other. Two are enough most of the time.
- The tone matters less than the time. A dry and punctual message is better than a warm one that comes late.
