---
name: process-runbook
description: Turns know-how held by one person into a procedure another can run without help, with a trigger, observable checks, cases to stop and a way back. Has the useless steps removed before writing. Use when asked for a procedure, an operating method, a runbook, a handover, or when a task depends on a single person. Do not use for an internal policy, in-depth training, or a process to design from scratch.
metadata:
  domain: ops
  version: "1.0"
  translated-from: "fr-8e05df003929"
---

# Write a procedure that can be run

A procedure is not judged by reading it. It is good when a person who has **never** done the task finishes it alone, and knows when to **stop** if something is off. Most describe the day when everything goes well.

## When to use it

- “Karim is the only one who knows how to do the closing.”
- Absence, departure, on-call duty, task done twice a year.
- A procedure exists and nobody follows it.

## When not to use it

- Rule or policy (“who has the right to…”): another document.
- The process does not exist: do it three times by hand first.
- The task is always identical and risky by hand: automate it. The procedure then covers the failure of the script.

## Procedure

### 1. Observe, do not ask

Watch the person do it, or go back over their traces (history, emails, screenshots). What they tell leaves out what has become a reflex. At each hesitation: *“What did you just check?”* The answer is the most precious step.

Without observation, write an **“untested”** version and say so at the top.

### 2. Remove before writing

For each step: who uses its result? What happens if it is skipped? A step without an answer is removed or reported to the person responsible. Describing an absurd process makes it last.

### 3. Write the header

- **Trigger**: the event or the date. “Every month” is not enough: “the 2nd working day, after the statement is received”.
- **Result**: what exists at the end and who is waiting for it.
- **Before starting**: access, files, duration, time to avoid.
- **Owner**, date of the last real run.

### 4. Write the steps

One step = **one gesture, one visible result**.

> 4. Open *Bank › Reconciliation*, choose the previous month.
> **You should see**: “Difference: €0.00”.
> **Otherwise**: difference under €5 → step 5. Beyond → **stop**, see “Difference”.

- Verb in the imperative, exact name of the button, exact value.
- No “check that everything is correct”: say *what*, *where*, *which value*.
- No “if necessary”: give the condition.
- An **irreversible** gesture is preceded by a warning and followed by the way to go back, or by “no way back”.

### 5. Write the known failures

Three to five: what you see → likely cause → what to do → **who to call, until what time**. And the general rule: *when in doubt, at which step can you stop without damage?*

### 6. Have someone else carry it out

The person who knows watches **and says nothing**. Each question asked is a gap to fill. Start again until there are zero questions. It is the only check that counts.

### 7. Maintain

Each run ends with: date, duration, what did not match. Correct on the same day. Beyond six months without a run, do a dry run.

### 8. Deliver

The header, the steps, the failures, the steps removed with the reason, **the gaps** (what has to be asked of the person who knows), and the state: tested by whom, when, or untested.

## Examples

### Good: the invisible step

> Till closing. Karim used to say: “I run the export and I send it.” Watching him: he **sorts by amount and looks at the first three rows**. Why? “In March, a row of 1,000,000 got through.”
> Step 3: *Sort by descending amount. **You should see** less than €5,000 on the first row. Otherwise: stop, open the matching receipt.*

The reflex becomes a step, with a threshold and a way out.

### Good: the shortened procedure

> 14 steps recorded, 9 kept. Removed: the double printing (archive never opened since 2021, confirmed by the accountant) and the copying into a spreadsheet nobody reads anymore.

Half an hour given back every week, before even writing.

### Counterexample: the fair-weather procedure

> “1. Log in to the system. 2. Check the data. 3. Run the processing. 4. Make sure everything went well. 5. In case of a problem, contact support.”

Which system, which data, went well how, which support? The document exists, so does the dependence on Karim.

## Limits and failure modes

- A procedure that is too detailed ages at the first change of screen. Keep the detail for risky gestures.
- It does not replace judgment: say where it is expected and who exercises it.
- **Never a password or a key** in the document: name the vault and who gives access to it.
- The person who knows may fear being replaced. Involve them as the owner, not as a source to be drained.
