---
name: weekly-status-from-evidence
description: Writes the weekly status of a project from evidence (tickets, deliveries, emails, dated figures), set against what had been announced, with delays stated from the first week, dated risks and a clear request to the person reading. Use when a weekly status, a progress report or news for a customer or a management team is needed on a project under way. Do not use for the minutes of a meeting (see meeting-to-decisions), for a sales forecast (see pipeline-truth), or to judge a person's work.
metadata:
  domain: ops
  version: "1.0"
  translated-from: "fr-1546d8978dc1"
---

# The week, evidence in hand

“It is coming along nicely” has accompanied many late projects. A good status is read in one minute and can be checked: what had been announced, what is done and where to see it, what moved, what is expected of you.

## When to use it

- “I need the status for Friday.”
- A customer or a management team asks where things stand.
- The status goes out every week and always announces the same thing.

## When not to use it

- It is about a meeting: `meeting-to-decisions`.
- It is about deals to sign: `pipeline-truth`.
- A service is down right now: `incident-status-message`.
- Someone wants to know who produced the least: that is not its use, see step 8.

## Procedure

### 1. Know who reads, and what that person can unblock

A management team settles a priority. A customer prepares their side. Two readers who decide different things receive two texts, **with the same facts**.

### 2. Start from last week's promises

Take them up word for word. Each one receives a single one of these three words:

| Word | What it requires |
|---|---|
| **Done** | Someone else can see it for themselves, and the link is there |
| **Not done** | What is missing, the new date, what it pushes back |
| **Dropped** | Who decided it, and why |

No “in progress”, no “almost”, no “90%”. A big task is cut into pieces: “9 screens out of 14 are online” can be checked, “65%” cannot.

No previous status: say so, and set the promises for the next one.

### 3. Gather the evidence

For each statement: where can it be seen? Three levels, and only one is written without reservation:

- **seen**: the evidence was opened, the link is noted;
- **said**: a person states it. Write “according to the person in charge of…”, or ask them for proof;
- **assumed**: to be removed, or asked.

A closed ticket is not a delivered thing. If the ticket says “finished” and the customer writes that it does not work, it is **not done**.

### 4. Write the result, not the activity

What someone can do today and could not do on Monday. “Families have been able to pay in three installments since Tuesday”, not “progress on the payment module”. Meetings, workshops and the number of tickets have no place here.

### 5. State the delay in the first week

Use the word. By how much, why in one line, what it pushes back, what we propose. A new date only if someone stands behind it; otherwise: “new date given on Thursday”.

Third slip in a row for the same task: stop giving dates. Say that the estimate is no longer worth anything, cut the task into pieces, and redo the plan.

### 6. Put a date on risks

“If the city's approval is not here by the 14th, the opening moves to March.” Three at most. Without a date or an effect, it is a worry: make it precise or remove it.

### 7. Make one request, and put it at the top

One decision, one person, one day, the option we recommend. If there is none, write that too: “Nothing to decide this week.” The person in a hurry will read only those two lines.

### 8. Leave people in peace

No count per person, no ranking, no reason for an absence. “One person fewer until the 12th” is enough. Counting tickets mostly measures the size of tickets, and everyone will cut them smaller.

### 9. Deliver

Two hundred words at most:

> **State**: on time, *n* days late, or stopped. One sentence.
> **To decide**: what, by whom, by when, our advice.
> **Announced last week**: done, not done or dropped, with the link.
> **Risks**: date and effect.
> **By Friday**: three promises at most, that can be checked.

Separately, for the author only: what has no evidence, and the questions to ask before sending. **A person rereads and sends.**

## Examples

### Good: the delay on the first line

> Opening of a leisure center. **Six days late.**
> **For the director to decide by Wednesday**: open on the 8th with cold meals, or on the 15th with the kitchen. We recommend the 8th.
> Announced: painting of the two rooms, **done** (photos from the 21st). Visit of the safety committee, **not done**: it takes place on the 3rd, not on the 26th. Online registration, **done**: 47 families.
> By Friday: caterer's contract signed, mandatory notices posted.

The bad news and the question fit in the first two lines.

### Good: opening up a “90%”

> Three weeks in a row: “transfer of the old files, 90%”. Question asked: what is left? The files from before 2019, whose format nobody has opened.
> Written instead: “8,200 files transferred out of 10,300. What remains dates from before 2019, in an unknown format. Trial on 50 files on Tuesday.”

The percentage was hiding the only difficult part.

### Counterexample: the great momentum

> “Great momentum this week! Constructive exchanges with the provider, development well advanced (85%), 3 workshops and 27 tickets handled. A few schedule adjustments to be expected.”

Nothing can be checked, “a few adjustments” is a delay that does not dare say its name, and nobody knows what is expected of them.

## Limits and failure modes

- Without access to the tools, the agent works on what it is given. It marks what has no evidence, it does not fill in.
- Evidence lies too: dates changed afterward, tickets closed in bulk on Friday.
- A team scolded at the first delay will write “it is coming along” at the second. How the first one is received matters more than the message template.
- The status for a customer reveals neither another customer nor an internal disagreement. That does not mean it hides a delay.
