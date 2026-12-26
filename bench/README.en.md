# The skills test bench

[Français](README.md)

The same request, to the same model, without and then with the skill. A second model reads each answer on its own and decides, criterion by criterion, whether it is met. It doesn't know that there are two versions.

- `plan.json`: the cases, the models and the number of runs.
- `results/<date>.json`: every answer and every verdict. No answer was picked out or run again.

```bash
node scripts/bench.mjs                 # picks up where it stopped
node scripts/bench.mjs ticket-triage   # a single skill, to try
node scripts/bench.mjs --fresh         # a new record
```

The file in `results/` is only written once every case of the plan is complete.

The script goes through the `claude` command, already signed in. It refuses to start if an API key is present in the environment, so that nothing gets billed without saying so.

## How the cases are chosen

- The case that is measured is always **the first one** in the skill's `eval.json`. It is fixed before seeing a single answer.
- No case reuses the example of its skill: neither the words, nor the numbers, nor the situation. `pnpm check:skills` refuses the first two, proofreading takes care of the third.
- The request gives today's date as soon as a deadline or an appointment depends on it.
- **A case that was used to correct a skill can no longer measure it.** A new one gets written.
- The record keeps the fingerprint of every skill measured. If the text changes, `pnpm check:skills` says that it has to be measured again.

## The records

| File in `results/` | Skills | Without | With | Worth knowing |
|---|---|---|---|---|
| `2026-12-22` | 31 | 358 | 501 out of 525 | The one the site shows. Eleven skills were corrected from their failures, then measured on a new case: the seven named below, then `accessible-journey-check`, `incident-review`, `first-contact-message` and `yearly-review-prep`. Four bring nothing that can be measured, because the model already succeeds on its own: `caption-timing`, `diff-risk-review`, `zero-downtime-migration` and `data-subject-request`. |
| `2026-12-22-deuxieme-passage` | 31 | 356 | 484 out of 525 | Second pass, before those last four corrections. `accessible-journey-check` (14 and 14 out of 18) and `incident-review` (10 and 10 out of 18) brought nothing, `yearly-review-prep` a single criterion (13 and 14 out of 18). `first-contact-message` went no higher than 11 out of 18, on a case that didn't give today's date. |
| `2026-12-22-premier-passage` | 20 | 230 | 304 out of 327 | First pass, before any correction. Seven skills were then reworked: `incident-first-hour`, `landing-proof-page`, `pipeline-truth`, `sales-to-cs-handoff`, `data-breach-first-day`, `ticket-triage` and `cohort-retention-read`, the last one twice (9, then 7, then 12 out of 15). `data-breach-first-day` did **worse** than the model alone (12 against 15) and `cohort-retention-read` brought nothing (9 and 9). |
| `2026-12-21` | 10 | 118 | 162 out of 171 | **Not to be quoted.** Some of the cases reused the example of their own skill: the answer was in the question. |

## Limits

- The criteria were written by the author of the skills. The judge is blind, the criteria are not.
- A single case per skill, three runs per version: enough to see a large gap, not a small one.
- Correcting and then measuring again, even on a new case, favors the corrected skills. That is why the first pass stays published.
- On some cases, the model alone already gets the maximum. The skill brings nothing measurable there, and the site says so.
- A single model tested. A stronger one would have less to gain, a weaker one perhaps more.
- The skills missing from `plan.json` have not been measured.
- The French version is the one that was measured. The English in `en/skills/` is its translation, not a second trial.

<!-- fr: 683ce87b59e9 -->
