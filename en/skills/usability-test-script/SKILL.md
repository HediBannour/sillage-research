---
name: usability-test-script
description: Prepares and runs a usability test with five people, from tasks written without giving the answer away, an observation noted as facts and a sorting by severity, to decide what to fix this week. Use when a screen or a prototype is ready and you hesitate, before a release, or when people give up without saying why. Do not use to know whether the need exists, or to compare two versions with figures.
metadata:
  domain: product
  version: "1.0"
  translated-from: "fr-23f4f8a93e0b"
---

# Watch five people try

Asking “is it clear?” always gets a yes. Giving a task and staying silent gets the truth, often in three minutes.

## When to use it

- A clickable prototype or a delivered screen, an unexplained drop-off.

## When not to use it

- Finding out whether anyone wants it: `switch-interview`.
- Choosing between two versions in production with a lot of traffic: `experiment-readout`.

## Procedure

### 1. Write the question

“Can a shop manager invite a salesperson without help?” One to three questions. They are what chooses the tasks.

### 2. Recruit five people who already do this job

Not colleagues, not friends. Five are enough to find the essentials of a journey; they allow **no percentage**. Two very different audiences: five of each. Plan for compensation and consent to record.

### 3. Write the tasks

A situation and a goal, without the words on the screen.

| To avoid | To write |
|---|---|
| “Click on Invite a member” | “Samira starts on Monday. Make sure she can see the schedule.” |
| “Do you find the button easily?” | Nothing. We watch. |

Three to five tasks, the most important one second. Write in advance what counts as a success.

### 4. Open the session

“We are testing the screen, not you. Say out loud what you are looking for. I may answer with a question.” Start with an easy question about their work.

### 5. Stay silent

Count to ten before speaking. If the person asks “is it there?”, answer “What would you do if I weren't here?”. Help only if the rest is blocked, and **record the task as failed**.

### 6. Note facts

“Searches for 40 s in Settings, says *member, is that for customers?*” and not “didn't understand”. Exact word, place, duration, success alone, with help or not at all.

### 7. Sort on the same day

| Severity | Criterion |
|---|---|
| 1. Blocks | An important task fails |
| 2. Slows down | Succeeded with a detour or a recovered error |
| 3. Annoys | Noticed, without effect |

Fix the 1s, even if seen only once when the cause is obvious. For the 2s, choose two or three. Keep the 3s as notes.

### 8. Deliver

The script, then the table: task, successes out of five, facts, severity, proposed fix. Test the fix again with two or three new people.

## Examples

### Good: one word too many

> Task: let Samira see the schedule. Four out of five look for “Team”, the screen says “Members”, a word they reserve for subscribers. One failure, three detours. Fix: one word. New test with three people: three successes.

### Good: accepting failure

> The import journey fails five times out of five at the same place. The delivery is pushed back by four days.

The test cost a day; the delivery would have cost weeks of support.

### Counterexample: the guided tour

> “So there, you see, you click here… It's intuitive, isn't it?” Five colleagues say yes. Report: “100% satisfaction”.

Nobody tried anything, and five people do not make a percentage.

## Limits and failure modes

- A person being watched tries harder than in real life. A journey that barely succeeds in a test will often fail in everyday use.
- A prototype without real data hides volume problems.
- The test says **where** it blocks, rarely whether the feature is useful.
