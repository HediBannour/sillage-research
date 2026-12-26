---
name: incident-first-hour
description: Leads the first hour of a production incident. Has the damage stopped before looking for the cause, keeps a timestamped log, separates facts from hypotheses, writes honest status messages. Use when a service is down or degraded, when a critical alert comes in, when customers report being blocked, or when someone asks “production is down, what do we do”. Do not use for a bug without immediate impact, or to write the review after the incident (see incident-review).
metadata:
  domain: dev
  version: "1.0"
  translated-from: "fr-23e33b5d1948"
---

# The first hour of an incident

During an incident, understanding is a luxury. The order is: **see the extent, stop the damage, tell people, understand**. Most incidents drag on because a team looks for the cause when a rollback had been possible for ten minutes.

## When to use it

- Service down, errors rising, wrong data being written, possible leak.
- Several people act at the same time without coordination.

## When not to use it

- A defect without a current victim: ordinary ticket.
- The incident is over: `incident-review`, which has other rules.
- **Leak of personal data**: apply this method **and** immediately warn the person in charge of data. In Europe, notifying the authority is counted in 72 hours from becoming aware of the facts.

## Procedure

### 1. Three minutes: the extent

Answer four questions, with a figure or “unknown”:

1. Who is affected, and how many?
2. What can they no longer do?
3. Since when? (first visible error, not first complaint)
4. **Is data being lost, corrupted or exposed right now?**

A yes to number 4 comes before everything, even if it makes the visible outage worse:

- data **corrupted or lost**: cut off writing;
- data **exposed**: cut off access (page, interface, keys, sessions) and keep the logs, which will say who saw what.

### 2. Name one person to coordinate

They fix nothing. They decide, keep time, give the floor. Alone: say it out loud and reread the log every ten minutes.

### 3. Open the log

One line per fact or action, with the time. Mark `FACT`, `HYPOTHESIS` or `ACTION`. A hypothesis written as a fact sends everyone to the wrong place.

### 4. Look for what changed

In the hour before the start: deployment, configuration, switched setting, certificate, scheduled job, volume, provider. Compare with the time of the **first error**.

### 5. Help people out, then mitigate

**First the people who are stuck.** What can they do **without the tool**, now? Open by hand, write on paper, call, deliver yesterday's list. Name who takes care of it, and the time at which you switch over if nothing is repaired. This workaround holds while the technical side searches.

Then mitigate, **from the most reversible to the least reversible**:

| Action | When | Watch out |
|---|---|---|
| Turn off a setting | The feature can be isolated | Check what depends on it |
| Roll back | A deployment coincides | **Has a migration run?** The old code must know the schema |
| Move or limit traffic | Overload | Protect payment and sign-in first |
| Add capacity | Proven saturation | Makes an already full database worse |
| Restart | Stuck state | Capture logs and memory **before**: the evidence disappears |
| Fix forward | Nothing else is possible | Two pairs of eyes |

One action at a time. Write the expected effect **beforehand**, watch the indicator, wait. No effect within ten minutes: undo it and move on to the next.

Criterion: if rolling back is safe and the coincidence is plausible, **do it without waiting for proof**.

### 6. Tell people

First message within 15 minutes, then at the announced time, even without news.

> **[Time]** — [What people can no longer do], since [time]. [What still works.] [The action under way.] Next message at [time].

Do not write: the supposed cause, an unfounded time of return, “a few users” if the number is unknown, “no data affected” without checking.

### 7. Establish the end

The incident is over when the **customer's indicator** has been back to normal for 30 minutes, not when the fix is live. Then: queue to catch up on, data to repair, customers to call back, log kept.

### 8. Deliver

At any moment, keep this table: extent, **what stuck people do in the meantime**, facts, hypotheses with the test that would settle them, current action and expected effect, next message.

## Examples

### Good: roll back first

> 14:02 FACT 31% of payments are failing, first error 13:47.
> 14:03 FACT deployment 13:44, without a migration.
> 14:04 ACTION return to the previous version. Expected: errors under 1% before 14:10.
> 14:09 FACT 0.4%. The cause is still unknown; search on the test environment.

Seven minutes, without knowing the cause. The expected effect is written before the action.

### Good: rollback refused

> 09:20 FACT orders in error since 09:05. Deployment 09:03 **with** a migration: `zone` column dropped.
> 09:21 The old version reads `zone`: going back would break reading too. ACTION `new_calculation` setting turned off. Expected: orders restored at the standard rate.

Checking the schema prevents a second outage.

### Counterexample: the live investigation

> “The cause is probably a memory leak. Let's analyze the logs, check the database, the network and the cache, then restart every service and add servers. Message: ‘We are experiencing a slight slowdown, everything will be back shortly.’”

No extent, a hypothesis presented as the cause, five actions at once without ever knowing which one helped, and an unfounded promise.

## Limits and failure modes

- An agent without access to the systems observes nothing: it asks the questions and keeps the log. It must not invent an indicator.
- Every action on production remains decided by the person who coordinates. Suggest the command, do not run it without approval.
- Provider outages cannot always be mitigated. Telling people and reducing the dependency then become the only work.
- Tiredness causes second outages: hand over the coordination after two hours.
