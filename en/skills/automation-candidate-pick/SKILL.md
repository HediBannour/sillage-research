---
name: automation-candidate-pick
description: Chooses which repetitive task to automate first, by measuring the real time, the exceptions and the cost of a mistake, then simplifying before adding tools and keeping a manual way out. Use when a team wants to “add some AI” or automations, when a task repeats every week, or when an existing automation breaks silently. Do not use to document a procedure, or to decide to cut a job.
metadata:
  domain: ops
  version: "1.0"
  translated-from: "fr-0afd61709d4a"
---

# What to automate first

People readily automate the most annoying task. The one to automate comes back often, always goes the same way, and shows its errors. They are rarely the same.

## When to use it

- “We waste a crazy amount of time on…”, automation project, choice between several ideas.

## When not to use it

- The task has no written rule: `process-runbook` first.
- The task should not exist. Removing it is the best automation.

## Procedure

### 1. Observe, do not ask

Watch the task three times, with the person who does it. Note duration, interruptions, checks, and above all the “ah, except when…”. Estimates from memory are often off by a factor of two.

### 2. Fill in the sheet

| Measurement | Question |
|---|---|
| Frequency | How many times a month? |
| Duration | Minutes of work, waiting not included |
| Exceptions | Share of cases that fall outside the rule |
| Input | Always in the same format? |
| Cost of an error | Annoyance, money, or harm to a person? |
| Detection | How long before anyone notices? |

### 3. Calculate without lying to yourself

Annual gain = frequency × duration × share without exception × 12. Subtract **supervision** (allow 10 to 20% of the gain) and maintenance. Divide the setup cost by the monthly gain: beyond one year, move on to the next one.

### 4. Rule out first

- More than 30% of exceptions: simplify the rule, not the tool.
- Serious error **and** detected late: keep a person.
- Less than two hours a month: a checklist is enough.
- Decision about a person (hiring, sanction, credit): legal rules of their own.

### 5. Simplify before equipping

Remove the steps nobody reads, ask for the information in the right format from the start, decide the unclear cases once and for all. Often, half the gain is there, the next day, for free.

### 6. Choose the simplest tool

An existing setting, then a formula, then a no-code automation, then a script, then a language model. A model is useful when the input is **free text**; it is a poor choice for adding up.

### 7. Start in parallel

Two weeks: the automation proposes, the person compares. You go live when the gap is known. Afterward: an alert if it **does not run**, a readable log, a stop button, and the manual mode in writing.

### 8. Deliver

The sheets compared, the choice and those ruled out with their reason, the simplification, the tool, the two-week plan, the person responsible.

## Examples

### Good: the discreet task

> The team wanted to automate quotes (4 hours a month, 60% of exceptions). Measurement: renaming site photos takes 11 hours a month, 3% of exceptions, error visible at once. A script of twenty lines. The quotes will wait for a single template.

### Good: removing

> A weekly report of 3 hours. Its six recipients: nobody has opened it since April. Stopped.

### Counterexample: the agent for everything

> “An AI agent handles refunds from start to finish.” 40% of special cases, errors seen in the accounts, three months later.

The least suitable task received the most autonomous tool.

## Limits and failure modes

- Time gained is not a saving as long as nobody says what the freed time is for.
- An automation creates a dependency on the person who wrote it: two people must be able to repair it.
- Tell the people concerned early what changes for them. They know the exceptions.
