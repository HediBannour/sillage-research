---
name: context-budget-plan
description: Decides what an agent must have in mind, in what order and at what moment, with a budget in tokens, documents loaded on demand and notes to resume from, instead of giving it everything. Use when an agent forgets its instructions, costs a lot, slows down at the end of a task or quotes old files. Do not use to choose a model or to write the definition of a tool.
metadata:
  domain: dev
  version: "1.0"
  translated-from: "fr-2d25263def0d"
---

# The context budget

An agent does not read better because it is given more. Each useless document dilutes the instructions and is paid for on every turn. Context is a workbench, not a cupboard.

## When to use it

- “It followed the rules at first, not anymore”, a bill that doubles, answers based on an outdated file.

## When not to use it

- A tool returns unclear errors: `agent-tool-contract`.
- The task fits in one short exchange.

## Procedure

### 1. Weigh what is in it

Record the tokens by family, for a turn **at the start** and a turn **at the end**:

| Family | Start | End | What is it for? |
|---|---|---|---|
| Instructions | | | |
| Tool definitions | | | |
| Attached documents | | | |
| Tool results | | | |
| Conversation | | | |

Most often, the tool results take up half and are of no use after two turns.

### 2. Sort by lifespan

- **Always useful**: goal, blocking rules, expected format. Short, at the top, stable.
- **Useful now**: the current file, the latest error.
- **Useful once**: a search, a log. Keep its conclusion, not its content.
- **Perhaps useful**: do not load it. Give the **path** and one line of description.

### 3. Set a budget

Example: instructions 5%, tools 10%, documents 25%, work 45%, reserve 15%. The reserve is there to finish cleanly. Act at 70% full, not at 98%.

### 4. Load on demand

A table of contents of twenty lines replaces twenty documents. The agent opens what it needs, by section. Check that it **does open** it: an index nobody follows is noise.

### 5. Cut tool results at the source

Paginate, filter, return only the useful fields. Keep the end of an error log, not its beginning. Write large results to a file and return only the summary and the path.

### 6. Write the state outside the conversation

A short file, kept up to date: goal, decisions made **and why**, done, left to do, traps found. If the conversation stops, another one picks up by reading this file. Test: could a new person continue?

### 7. Keep the start stable

Services that cache the beginning of the context charge less for what does not change. Instructions and tools first, in the same order, without a date or a counter. What varies comes after.

### 8. Check

Do the same task again before and after. Compare success, tokens, duration. A budget that saves 60% and fails one time in five is a loss.

### 9. Deliver

The weighing, the budget, the list “always, on demand, never”, the template of the state file, the measurement before and after.

## Examples

### Good: 180,000 tokens turned into 46,000

> Weighing: 96,000 tokens of search results never read again. The search now writes to a file and returns ten lines. The style rules go from 14,000 to 1,800, with a link to the detail. Success: 9 out of 10 before, 9 out of 10 after.

Success is measured on both sides.

### Good: picking up without loss

> `STATUS.md`: “Decided: keep the old format until March, because two customers still import it.” The new session does not suggest removing it again.

The reason saves reopening the debate.

### Counterexample: giving everything just in case

> The forty pages of the internal guide, the whole repository and the complete history are pasted in the first message.

The agent quotes page 31, which is outdated, and forgets the rule on page 2.

## Limits and failure modes

- Summarizing loses details. Keep the exact values separately: identifiers, figures, quotations.
- Token counts vary with the model: measure with the one that will be used.
- A short context does not excuse a vague instruction.
