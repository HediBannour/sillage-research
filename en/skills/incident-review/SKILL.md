---
name: incident-review
description: Writes the review of a finished incident, with a sourced timeline, the time lost at each phase, several causes rather than a culprit, and at most three actions that would have changed how it went. Use after an outage, a loss of data, a costly mistake or a near miss, when asked for a post-mortem or lessons learned, or when the same outage comes back. Do not use during the incident (see incident-first-hour), for a disappointing campaign (see campaign-postmortem), or to prepare a sanction.
metadata:
  domain: dev
  version: "1.0"
  translated-from: "fr-0811c76ac244"
---

# The review that changes something

A review does not look for who clicked. It looks for what made the mistake easy, the outage long and the alert silent. It ends with three actions done, not with fifteen wishes.

## When to use it

- “Write the postmortem”, “we need to learn from this”.
- People affected, data lost, an emergency intervention, an alert that did not go off.
- Nothing happened, but it was a close call: that is the cheapest review.

## When not to use it

- The incident is still going on: `incident-first-hour`.
- You want to establish a fault: that is another procedure, with human resources. Mixing the two silences everyone.
- Sales or a campaign under target: `campaign-postmortem`.

## Procedure

### 1. Gather the traces within two days

Log, messages, curves, releases, calls. Each line keeps **the time and the source**. Memories rewrite themselves quickly. What you do not know is written “unknown”.

### 2. Draw the timeline and measure the four durations

| From | To | What the duration reveals |
|---|---|---|
| Real start | Someone knows | Monitoring |
| Someone knows | We understand enough to act | Tools, documentation, access |
| We act | People are relieved | Backup means |
| Relieved | Everything is repaired | The debt left behind |

**The longest of the four shows where to work.** It is often not where the mistake was.

**Had someone or something given a warning?** An alarm, a message, a remark left unanswered: then split the first duration in two, *before the signal* and *after the signal*. The second is time lost when you could already have known. It is the cheapest one to remove: who does the signal reach, and who answers?

### 3. State the effect

How many people, for how long, what was lost, how much money. From the point of view of those who went through it.

### 4. Look for the causes, in the plural

At each key moment, one question: **“Why did this action seem reasonable at that instant?”** What did the person have in front of them? What did they believe?

Sort what you find: what **triggered** it, what **let it through**, what **made it worse**, what **delayed** things. Stop at what you can change. “Human error” is where the question begins, never an answer.

Someone suggests removing or punishing the person? **Advise against it, clearly and with the reason**: the same trap awaits the next one, and nobody will say what they did anymore. Only a deliberate fault is dealt with, and elsewhere.

### 5. Note what worked, and the luck

What limited the damage is to be kept. And: “Where were we lucky?” The luck will not be there next time.

### 6. Choose three actions at most

Each action has a name, a date, and a proof that it is done. **Suggest a role and a day yourself**, with “to be confirmed” if needed: a field left empty commits nobody. Try it on the timeline: **if it had existed, which line would have changed?** Without an answer, remove it.

Prefer, in this order: make the mistake impossible, make it visible at once, reduce its effect. “Be more careful”, “remind people of the instructions” and “train the team” change nothing on their own.

### 7. Write without naming

Roles: “the person on call”. The actions, on the other hand, have an owner. Have those who were there read it **before** sending it out.

### 8. Write the version for customers

What happened, what it changed for them, what was repaired, what will be different. One page at most, without jargon or “inconvenience”.

### 9. Come back after thirty days

Are the three actions done? The proof? An action not done is a decision for management: have them make it.

## Examples

### Good: the error that was not human

> A cleanup command goes to the production database instead of the test database.
> “Why was it reasonable?” The two windows have the same color, the same name, the same prompt. Production access is permanently open.
> Actions: production access on request, for one hour (Lina, May 12); the command asks you to type the name of the database (Hugo, May 9).

Nobody was “reminded to be vigilant”. The action is no longer possible.

### Good: look at the duration, not the defect

> Start 2:10 a.m. A customer writes at 5:50. Repaired at 6:05.
> **Three hours and forty minutes to know, fifteen minutes to repair.** The action is about the alert, not the defect: an automatic test order every five minutes, which wakes the person on call.

### Counterexample: the polite review

> “Root cause: human error. Actions: remind people of good practices, be more vigilant, review the architecture, improve communication.”

A single cause, which is a person. Four actions without a name or a date, none of which would have changed the night.

## Limits and failure modes

- After the fact, everything seems obvious. Set aside the sentences that begin with “all it took was”.
- “Blameless” does not mean “ownerless”: each action has a name.
- Injury, litigation, personal data: ask a lawyer what gets written and where it is kept. See `data-breach-first-day`.
- A review that nobody reads again after thirty days was a ceremony.
