---
name: data-breach-first-day
description: Guides the first hours after a possible leak of personal data in the European Union, by containing without erasing the evidence, establishing the facts, assessing the risk for people and preparing the notification within 72 hours. Use when a file went to the wrong recipient, when unauthorized access is noticed or when a device is stolen. Do not use as legal advice, or for an outage without personal data.
metadata:
  domain: legal
  version: "1.0"
  translated-from: "fr-b31a9f3b59b0"
---

# The first day of a data leak

The time matters, but the first mistake is to clean everything up. We stop the leak, we keep the traces, we write down what we know, then we decide.

## When to use it

- File sent to the wrong recipient, exposed database, hacked account, stolen computer, ransomware.

## When not to use it

- Outage without loss, access or alteration of personal data: `incident-first-hour`.
- Rereading a data processing agreement: `dpa-review`.
- A person asks for their data or its erasure, without a leak: `data-subject-request`.

## Procedure

### 1. Note the time and open the record

The time at which you **became aware** of the breach, through whom, how. The 72-hour period starts there, weekend included. Open a log: each action, its time, its author.

Also open the entry for the breach in the **record of breaches**: facts, effects, measures taken. Article 33, paragraph 5, requires it for **every** breach, notified or not.

### 2. Contain without destroying

- Cut off access: key revoked, sharing closed, sessions ended, account suspended. Hacked mailbox: the password is not enough, also check the forwarding rules and the connected devices.
- **Do not** reinstall, do not erase the logs, do not turn off a machine without technical advice. Copy the logs first.
- Sent by mistake: ask for deletion and a written confirmation.

### 3. Warn people internally

Management, the person in charge of data protection (DPO) if there is one, the technical team, a lawyer, the insurer. A single channel, a single spokesperson. **No public statement** before the facts.

### 4. Establish the facts

| Question | Known | Assumed | Unknown |
|---|---|---|---|
| What data? | | | |
| How many people, in which countries? | | | |
| Who may have seen it, since when? | | | |
| Encrypted? Is the key safe? | | | |
| Copied, or only exposed? | | | |

Never present an “assumed” as “known”. “No evidence of copying” does not mean “no copy”.

### 5. Know your role

**Controller**: you assess and you notify. **Processor**: you warn your customer **without undue delay**, without waiting to have understood everything; they are the ones who notify. Check the deadline written in the contract.

### 6. Assess the risk for the people

Not for the company. Nature of the data (health, banking, passwords, minors), number, ease of identification, possible consequences.

- Risk unlikely: no notification. The reason is written in the record.
- Risk: notification to the authority (in France, the CNIL) within 72 hours where feasible.
- **High** risk: also inform the people, without undue delay.

The DPO or a lawyer advises; **the controller decides**, and answers for the choice. Write the advice received and the decision **in the record**, especially if they differ.

### 7. Notify even if incomplete

You can send a first notification then complete it. Content: nature, categories and approximate number, likely consequences, measures taken, contact. A delay beyond 72 hours is explained in the notification.

### 8. Write to the people, if necessary

What happened, what data, what **you** are exposed to, what we have done, what you can do, a human contact. No “Your security is our priority”. No sign-in link: fraudsters will copy this message.

### 9. Deliver

The log, the entry in the record, the table of facts, the reasoned assessment, a draft notification, a draft message, the list of unknowns with who will resolve them and when.

## Examples

### Good: the wrong recipient

> 9:12 a.m.: a spreadsheet of 340 employees with salaries goes to a customer. 9:20 a.m.: call, request for deletion, written confirmation at 10:05 a.m. Facts: one person opened it. Assessment: data that is sensitive for the people, recipient known and in good faith. Advice of the DPO: notify and inform the employees. The director decides accordingly at 11:30 a.m. Everything is in the log, and the breach in the record.

### Good: writing down the unknown

> “A database of 12,000 addresses was accessible from the 3rd to the 11th. We do not yet know whether it was copied; the logs cover only five days out of nine.”

The sentence will still stand in a month.

### Counterexample: the big cleanup

> The server is reinstalled within the hour. In the evening, a press release: “No data has been compromised.” Three days later, the file is online.

No more evidence, and a false statement.

## Limits and failure modes

- This guide summarizes Articles 33 and 34 of the GDPR. The text, the authority and a lawyer take precedence.
- Other obligations may be added: health, banking, telecoms, essential operators, other countries.
- Paying a ransom is a serious and regulated decision: never without a lawyer, the insurer and the authorities.
