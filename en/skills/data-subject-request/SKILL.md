---
name: data-subject-request
description: Handles the request of a person who wants to see, correct or erase their data, with the deadline calculated, a proportionate identity check, a search everywhere the data is kept, what is handed over, what is kept and why, and the reply letter. Use when someone writes “give me my data”, “delete my account”, “where did you get my address?”, even without quoting the GDPR and even in a message to support. Do not use for a data leak (see data-breach-first-day), to reread a processing agreement (see dpa-review), or as legal advice.
metadata:
  domain: legal
  version: "1.0"
  translated-from: "fr-0387640608b8"
---

# Answer “give me my data”

These requests rarely arrive with a title. Three lines in a message to support, a “delete me” at the bottom of a complaint: the clock is running all the same. This work replaces neither a lawyer nor the person in charge of data. It makes sure the answer is on time, and complete.

## When to use it

- “What do you know about me?”, “erase everything”, “who gave you my number?”.
- A former customer, a former employee, a candidate, a prospect.
- You do not know whether you have to answer, or when.

## When not to use it

- Data has gone to someone else: `data-breach-first-day`.
- A data processing agreement to reread: `dpa-review`.
- The person wants a refund, and nothing more: `refund-decision`.
- The data protection authority has already written: a lawyer, today.

## Procedure

### 1. Recognize and date

No form is required. The period starts on the day the message **arrives** through an official channel, even if it is only read ten days later. It is **one month**: same day of the following month, moved to the next working day if it falls on a weekend or a public holiday. Calculate it with `scripts/deadline.mjs <date>`, and write it next to a name.

It is a maximum. Two more months are possible if the request is **truly complex**, provided you inform the person, with the reason, **before the end of the first month**. The amount of work alone is not a reason.

### 2. Acknowledge receipt

The same day if possible: received, by what date the answer will come, who is handling it.

### 3. Verify identity, without making it a wall

- They write from their account or their known address: **it is verified.**
- A reasonable doubt: send a link or a code to the known address, or ask a question only they can answer. The period is suspended, if the question went out without delay.
- A copy of an identity card by default: no. That is collecting sensitive data to answer a simple question.

### 4. Know whose data it is

You decide why and how it is used: **it is up to you to answer.** You process it for a customer: pass the request on to that customer without waiting, tell the person, erase nothing on your own initiative.

### 5. Search everywhere

Sales software, billing, support, email, shared spreadsheets, newsletter, advertising, forms, paper, recordings, logs, providers, memory of AI agents. **Internal notes are included**: what was written about someone will be shown to them.

Keep a table: *where, what, since when, why, who received it, where it comes from, until when.*

### 6. Access: hand it over

The copy of the data, plus the explanation: what it is used for, to whom it was passed on, how long it is kept, where it comes from, their rights, and how to complain to the authority (in France, the CNIL). Readable, free of charge, by the same route as the request.

Mask what concerns other people. The right covers the **data**, not each document: a table may be enough when there are thousands of messages. You can invite the person to be more specific. If they decline, you answer all the same.

### 7. Erasure: sort, do not promise everything

| What you hold | Usual decision |
|---|---|
| Newsletter, advertising, profile | Erase |
| Note, identity document, copy without a use | Erase |
| Invoice and accounting records | In France, **keep ten years** after the end of the financial year: the Commercial Code requires it. Take them out of everyday use |
| Dispute under way or foreseeable | Keep what serves as evidence, for as long as it is useful |

What is kept is **stated**, with the reason and the duration. The erasure is passed on to those who were given the data. If they ask for access **and** erasure: hand over first, erase afterward.

### 8. Answer

One page: what you asked, what we are doing, what we are keeping and why, the date, a name, and the way to appeal. **A refusal is also explained within the month**, with the possibility of going to the authority or a court.

### 9. Keep the trace, then correct

Date received, date answered, what was done, without building a new file on the person. Then: why did we still have that? The answer removes the next request.

### 10. Deliver

The deadline, the table of data, the decisions, the letter, what is still missing, and what a lawyer has to settle. **A person approves, sends and erases.**

## Examples

### Good: three lines at the bottom of a complaint

> “And while we're at it, what information do you have on me exactly?” Written on June 4 to a sports club, in the middle of a complaint about the changing rooms.
> Two threads: the changing rooms to support, the question to the register. Deadline: Monday, July 6. Found: membership form, badge entries kept since 2019. Handed over. Entries older than three months are erased **for everyone**.

One person's request revealed a retention period that nobody had chosen.

### Good: verifying without an identity document

> A request arrives from an unknown address, in the name of a subscriber. The same day, a link goes to the address in their file. They click: the answer follows. Nobody sent a passport.

### Counterexample: discouraging

> “Please send us a registered letter with a copy of both sides of your identity document. Your request will be examined within 90 working days.”

A form that nothing imposes, a useless document, a period three times too long. This is the answer that brings a complaint.

## Limits and failure modes

- Health, police, archives, minors: special rules. In France, a medical file follows shorter deadlines. Ask a lawyer.
- A manifestly unfounded or excessive request can be refused. It is up to the organization to prove it, and it is rare.
- Erasing too fast destroys evidence or breaches an obligation. Erasing “visually” is not erasing.
- Rules checked in December 2026, against the texts of the European Data Protection Board and the CNIL. Outside the Union, other rules apply.
