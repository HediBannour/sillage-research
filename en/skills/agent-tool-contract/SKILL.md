---
name: agent-tool-contract
description: Designs or fixes the tools an AI agent calls (functions, MCP server, API) so that it chooses them well, does not repeat an action and knows what to do with an error. Sets scope, names, parameters, answer, errors, idempotence and human approval. Use when creating tools for an agent, or when an agent calls the wrong tool, loops, invents identifiers or runs things twice. Do not use for an API meant for human developers only, or to write the system prompt.
metadata:
  domain: dev
  version: "1.0"
  translated-from: "fr-75bf74b02b99"
---

# A tool contract for agents

A developer reads the documentation once and remembers it. An agent reads it again on every turn, with all the other tools before its eyes, and acts on what it understood. The name, the description and the error message **are** the interface.

## When to use it

- Exposing a product to an agent, writing an MCP server, connecting functions.
- The agent picks the wrong tool, goes round in circles, invents an `id`, sends twice.
- The context is eaten up by the answers of the tools.

## When not to use it

- An API for human developers: other design rules.
- The agent chooses well but reasons badly: it is the prompt or the model.
- A script is enough: if the steps are always the same, do not ask an agent to rediscover them.

## Procedure

### 1. Start from tasks, not from routes

Write five real user requests. For each one, the ideal path of calls. One tool per **intention**, not per route: `replan_delivery` rather than `get_order` + `get_slots` + `patch_order` + `post_note`.

- Two tools always called together: merge them.
- A tool with an `action: create | update | delete` parameter: split it. The risks differ, and so does the approval.
- Beyond about fifteen visible tools: group them or load them on demand.

### 2. Name to tell apart

`verb_object`, with the user's vocabulary. The description fits in three sentences: what the tool does, **when to take it rather than its neighbor**, what it does not do.

Test: give someone the list of names and a request. If they hesitate, the agent will hesitate.

### 3. Make wrong calls impossible

| Rather than | Write |
|---|---|
| `date: string` | `date: "YYYY-MM-DD", in the time zone of the site` |
| `status: string` | closed enumeration |
| `amount: number` | `amount_cents: integer`, with a maximum |
| `customer: string` | `customer_id`, obtained from `find_customer` |
| Six optional parameters | Two required, the rest by default |

An identifier cannot be guessed: say **which tool provides it**.

### 4. Answer short and useful

- Return what serves the next decision, not the whole object: 40 fields of which 5 are useful cost something on every turn.
- Bound the lists: `total: 312, shown: 20`, with the way to narrow down.
- State the real effect: `slot moved from the 12th to the 14th, customer notified: no`.
- A text that comes from outside (email, page, comment) is **data**. Separate it clearly and never let its content trigger an action.

### 5. Write errors as instructions

Each error says: what happened, **whether the action took place**, what to do.

> `Slot full. Nothing was changed. Free slots: 03/14 morning, 03/15 afternoon.`

| Case | The agent must |
|---|---|
| Wrong parameter | Correct; give the accepted values |
| Not found | Search another way; name the tool |
| Refused | **Stop** and report; do not work around it |
| Overloaded | Wait; give the duration |
| **Timed out** | Check the state before trying again |

### 6. Make repetition harmless

An agent tries again. Every write accepts an `idempotency_key`; the same key returns the same result without redoing the action. Otherwise, provide a read tool that says whether the action took place.

### 7. Place the human approval

Ask for approval when the action **leaves the company, costs money, or cannot be undone**. The approval covers the exact values shown; if they change, ask again. The check lives in the tool, not in the description: a written instruction can be worked around.

### 8. Prove it

Replay the five requests, plus three adverse ones: nonexistent identifier, timeout after execution, external text that gives an order. Measure the tool chosen, the number of calls, the duplicate actions. Correct **the names and the errors** before touching the prompt.

### 9. Deliver

For each tool: name, description, parameters, answer, errors, repetition, approval. Then the tools refused, and why.

## Examples

### Good: one tool instead of four

> `replan_delivery(order_id, new_slot_id, notify_customer)`
> “Moves a delivery to a free slot. Use it as soon as a customer wants to change the date. Does not cancel: see `cancel_delivery`. `new_slot_id` comes from `list_free_slots`.”
> Approval: if `notify_customer` is true, show the exact message.
> Timeout: `Unknown state. Call get_delivery before trying again.`

The agent knows when to take it, where each identifier comes from, and will not deliver twice.

### Good: tool refused

> `run_sql(query)` requested “for flexibility”. **Refused**: a single tool would carry both reading and destruction, with no approval possible. Replaced with three named reads. Condition for reopening: a real request they do not cover, on a read-only copy.

The refusal has a reason and a condition.

### Counterexample: the copied API

> 64 tools generated from the OpenAPI description: `postApiV2OrdersOrderIdStatus(body: object)`. Error: `400 Bad Request`. Description: “Updates the status”.

The name describes a route, not an intention. `body: object` invites invention. The error says neither what to correct nor whether something changed: the agent does exactly the same thing again.

## Limits and failure modes

- A tool that is too broad hides decisions the agent should show. If the user asks “why this slot?”, the tool must return the criterion.
- The read-only annotation of a third-party server is a declaration, not a guarantee.
- Models differ. Replay step 8 at each change of model.
- An approval asked for too often is given without being read. Three requests per task: rethink how the work is split.
