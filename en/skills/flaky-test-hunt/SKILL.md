---
name: flaky-test-hunt
description: Finds why a test fails intermittently, and proves that it is fixed by calculating the number of runs needed instead of running it again three times. Classifies the cause (time, order, shared state, network, concurrency, randomness) through experiments that make it vary. Use when a test “passes when rerun”, only fails in continuous integration, or before adding a retry. Do not use for a test that fails every time, or for a suite that is only slow.
metadata:
  domain: dev
  version: "1.1"
  translated-from: "fr-f4329ee561a8"
---

# Hunting an unstable test

A flaky test tells the truth one time in twenty. Running it again repairs nothing: it teaches the team to ignore red. And sometimes the defect is in the **product**, not in the test.

## When to use it

- “Run it again, it passes.”
- Green locally, red in continuous integration.
- Someone suggests a `retry`, a `sleep` or a `skip`.

## When not to use it

- Systematic failure: that is an ordinary bug.
- A slow but reliable suite: a performance problem.

## Procedure

### 1. Measure the rate before touching the code

First look at what the suite writes and whom it calls: it is going to run hundreds of times. Never on production, a shared database or a paid service.

Run the test alone, then within the suite, **50 times** each. Fewer than 3 failures: double the number and count again from zero, 400 runs at most. Choose this number before you start: stopping right after a failure inflates the rate. Note failures and runs, then:

```bash
node scripts/runs-needed.mjs --failures 3 --runs 50
```

The script gives the interval of the true rate and the **number of green runs it will take** after the fix to conclude: 119 for 3 failures out of 50, but 6 for 25 out of 50. With 5% failures, ten green runs come up by chance six times out of ten.

Impossible to reproduce: start from the continuous integration logs and **raise the pressure** (step 2) instead of guessing.

### 2. Vary one thing at a time

| Experiment | If the rate changes, the cause is |
|---|---|
| Test alone, then full suite | Shared state, order |
| Random order, seed noted | Dependency between tests |
| Processor slowed ×4, or a single core | Wait too short, concurrency |
| Running in parallel ×8 | Shared port, file, database row |
| Clock at 11:59 p.m., different time zone, February 29 | Time |
| Network cut | Hidden external call |
| Random seed fixed | Test data |

Changing two things at once proves nothing. **Note the rate of each attempt**, including those that change nothing.

### 3. Decide where the defect is

Question: *could a user run into this sequence?*

- **Yes** → bug in the product: double click before the answer, two answers out of order. Write a test that **forces** this order, then fix the product.
- **No** → bug in the test: fix the isolation or the wait.

### 4. Fix the cause

| Cause | Fix | False remedy |
|---|---|---|
| Wait | Wait for the **state** you want | A longer `sleep` |
| Clock | Inject the time | A wider tolerance |
| Shared state | Each test creates and names its data | Cleanup at the end, which does not run on failure |
| Order of a list | Sort in the query, or compare without order | Compare the first element |
| Concurrency | Explicit barrier in the test | Turn off parallelism everywhere |

### 5. Prove it

Make the proof in the condition that fails most: it is the shortest there. Before the fix, measure that condition once more from zero, because the highest of several counts is partly luck. After the fix, do the number of runs given by the script. **Zero failures required.** A single one sends you back to step 2. Too long: look for a condition that fails more often, or write “not proven yet”.

### 6. In the meantime

An unrepaired flaky test leaves the gate, with a name, a deadline and a ticket. No silent `retry`, no `skip` without an end date. If it covers a payment or an access right, it stays blocking and becomes the priority.

### 7. Deliver

Rate before, experiment that isolated the cause, defect of the test or of the product, fix, green runs done out of runs needed.

## Examples

### Good: the defect was in the product

> 4 failures out of 100 in the suite, 0 out of 400 alone, 25 out of 50 with the processor slowed ×4. Cause: two searches launched, the slower one comes back last and overwrites the right one. **A user sees it by typing fast.** Product fixed: the outdated answer is cancelled. Test added that returns the answers in reverse order.
> Proof under pressure: 0 failures out of 50, where 6 were needed.

The experiment points to the cause, and the test now protects against the real bug.

### Good: proof still insufficient

> Fix made, 40 green runs. Before it, 4 failures out of 200: it takes 301 to rule out chance. **Not concluded.** Run in parallel tonight; the ticket stays open.

Saying “not proven yet” is part of the work.

### Counterexample: the patch

> “I raised the timeout to 5 seconds and added `retry: 3`. I ran it three times, everything is green.”

Three green runs prove nothing at 5% failures: an 86% chance of getting them without any fix. The `retry` will hide the next real bug.

## Limits and failure modes

- The calculation assumes independent runs. If they share a database or a cache, they are not: the interval is too optimistic.
- Before and after are counted in the same conditions: same machine, same load. If the load has dropped in between, the test fails less often without being repaired.
- The local rate is not that of continuous integration. Prove it where the test fails.
- Some orderings never appear under pressure. For critical concurrent code, move to a tool that explores the possible orders.
- Do not spend two days on a test that protects nothing: deleting it is an answer, to be stated clearly.
