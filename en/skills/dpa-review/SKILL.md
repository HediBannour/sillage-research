---
name: dpa-review
description: Rereads a personal data processing agreement (DPA) against article 28 of the GDPR, clause by clause with quotes, separates what the law requires from what can be negotiated, and proposes the replacement text. Use when a supplier sends a DPA, when a customer asks for yours, or before entrusting data to a new tool. Do not use for final legal advice, a general commercial contract, law outside the European Union, or joint controllers.
metadata:
  domain: legal
  version: "1.0"
  translated-from: "fr-d0600fd19095"
---

# Reread a processing agreement

A DPA can carry all the right headings and grant almost nothing: “reasonable assistance, at the customer's expense”, “audit: consultation of our website”. So we reread **what each clause obliges people to do**, not its presence.

This skill prepares a review. It does not replace a lawyer or a data protection officer, and says so in what it delivers.

## When to use it

- DPA received from a supplier, or a template to send to your customers.
- New tool that will receive customer or employee data.
- Change of sub-processor announced.

## When not to use it

- The supplier decides on the use of the data itself: it is not a processor, another regime applies.
- Joint controllers: Article 26 arrangement.
- Price, warranty, intellectual property: review of the main contract.

## Procedure

### 1. Establish the facts, before the clauses

1. **Who is what?** Controller, processor, in which direction are we signing?
2. What data, about whom, how much? Special categories (health, opinions, biometrics) or children?
3. Where does it go, **remote access included**?
4. What happens if the supplier stops tomorrow?

The risk sets the demands: an internal survey tool and payroll software do not call for the same negotiation. Unknown fact: write it down, do not assume.

### 2. Read with the grid

`references/article-28.md` contains the mandatory provisions, what empties them of their meaning, and replacement wording. For each row: **exact quotation and clause number**, then a state.

| State | Meaning |
|---|---|
| Compliant | The obligation exists and can be exercised |
| Hollow | The heading is there, the obligation is emptied |
| Absent | Nothing found, **appendices and linked documents included** |
| Contrary | The clause says the opposite |

A clause that cannot be found is also looked for in the appendices, the links and the general terms. A linked document that was not provided is “not read”, not “absent”.

### 3. Separate three levels

- **Mandatory**: Article 28 requires it. No signature without it.
- **To negotiate**: the law leaves room (notification time, cost of audits, liability cap). Give the desired position, the acceptable one, the limit.
- **Comfort**: to be dropped if it blocks.

Do not present a preference as an obligation: the supplier will know, and the rest will lose its weight.

### 4. Look at the five places where it breaks

1. **Sub-processors**: general authorization without notice or any useful right to object. What happens if you object?
2. **Transfers outside the Union**: country, mechanism (adequacy decision, 2021 standard contractual clauses), transfer impact assessment.
3. **Breach**: “without undue delay” is the wording of the law, but **you** have 72 hours from the moment you become aware of it. Ask for 24 to 48 hours and the content of the alert.
4. **End of the contract**: who chooses between returning and deleting? Within what time, backups included? Proof?
5. **Reuse**: “improving our services”, “aggregated data”, “training our models”. The supplier then becomes the controller of that use.

### 5. Propose the wording

For each point that is mandatory or to negotiate: the **shortest** replacement sentence, ready to paste, and one sentence of explanation addressed to the supplier, without jargon or threat.

### 6. Deliver

1. Recommendation: *sign*, *sign after correcting…*, *do not sign*.
2. Facts established and facts missing.
3. Table: requirement, clause quoted, state, level, proposal.
4. Three points to be settled by a competent person.
5. Notice: preparatory review, text checked on such a date.

## Examples

### Good: the hollow clause

> **Audit — Art. 28(3)(h) — HOLLOW — mandatory.**
> Clause 9.2: “The Customer may consult the certifications published on the Provider's website.”
> Consulting a site allows neither an inspection nor a mandated auditor.
> Proposed: “The Provider makes available the information necessary to demonstrate compliance with its obligations, and allows for and contributes to audits, including inspections, conducted by the Customer or an auditor mandated by the Customer, once a year with 30 days' notice, and at any time after a breach.”
> To the supplier: “Your annual report will usually be enough for us; we need to keep the possibility provided for by law.”

Quotation, reason, wording, and a sentence that makes agreement easier.

### Good: not overplaying

> **Breach notification: “without undue delay”.** Compliant with Article 33(2). **Level: to negotiate**, not mandatory. Desired 24 h, acceptable 48 h, limit 72 h. Survey tool without special categories of data: do not block the signature for this.

The distinction protects the credibility of the real requirements.

### Counterexample: the ticked box

> “The DPA covers confidentiality ✅, security ✅, sub-processors ✅, audits ✅ and deletion ✅. It is GDPR compliant, you can sign.”

The headings were read, not the obligations. No quotation makes it possible to check, and “compliant” is a legal conclusion that is not the tool's to give.

## Limits and failure modes

- The signed text does not say what the supplier does. Also check the real list of sub-processors and the security measures.
- Adequacy decisions and standard clauses change, sometimes abruptly: **check that they are valid on the very day** on the website of the Commission or the authority.
- A model can attribute a clause to the wrong number. Search for each quotation in the document before sending.
- Some data demands more: health hosting, payroll, public sector, minors.
- The document is confidential: do not upload it to a tool whose DPA you do not have yourself.
