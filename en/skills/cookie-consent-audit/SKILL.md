---
name: cookie-consent-audit
description: Checks the cookies and other trackers of a website and the window that asks for consent, by observing what is set before any choice, after a refusal, after an acceptance and after a withdrawal, then separates what the French rule requires from what the CNIL advises. Use before launching or redesigning a site, when adding audience measurement, advertising or an embedded video, or when someone asks “is our banner in order?”. Do not use for a person's request about their data (see data-subject-request), to reread a provider's contract (see dpa-review), or as legal advice.
metadata:
  domain: legal
  version: "1.0"
  translated-from: "fr-56797e27c882"
---

# What the site really sets

A flawless banner can be displayed above fifteen trackers that are already set. The question is not “do we have a banner?”. It is: **what happens when someone does not click on anything?**

## When to use it

- Launch, redesign, new measurement tool, advertising network, embedded map or video.
- “Is our banner in order?”, “can we do without one?”.
- A complaint, or a customer asking about it in a questionnaire.

## When not to use it

- Someone asks for their data or its erasure: `data-subject-request`.
- A data processing agreement to reread: `dpa-review`.
- The window has to be built, the rule is known: the `consent-banner` component.
- The authority has written: a lawyer, today.

## Procedure

### 1. Set the scope

The addresses, the app, the areas behind a login, the countries of the visitors, who publishes. In France: article 82 of the Data Protection Act, guidelines and recommendation of the CNIL, the data protection authority. Elsewhere in the Union, the same directive, with another authority and other details.

The publisher of the site also answers for the trackers **of its partners**.

### 2. Observe four moments

A fresh browser, without a blocker. Two pages each time, and one network capture (HAR file) per moment:

| Moment | What to do |
|---|---|
| **Nothing** | Arrive, scroll, open another page. Do not touch the window |
| **Refusal** | Refuse everything |
| **Acceptance** | Accept everything |
| **Withdrawal** | After accepting, withdraw |

`scripts/har-trackers.mjs nothing.har refusal.har acceptance.har` compares the captures: hosts of other sites, cookies, lifetimes. It does not see the **browser storage**: read it in the Storage tab. A subdomain entrusted to a third party (`stats.your-site.com`) passes for yours: ask who owns it.

A capture contains session keys: keep it on the computer, erase it afterward, send it to nobody.

Without access to the site, ask for these captures. **Never guess the list.**

### 3. Sort each tracker by what it is for

| What it is for | Consent needed? |
|---|---|
| Remembering the choice made in the window | No |
| Logging in to the account, and the security of that login | No |
| Cart, billing | No |
| Language or presentation, when it is expected | No |
| Balancing the load between servers | No |
| Number of free articles on a paid site | No |
| Audience measurement | No, **if all** the conditions below are met |
| Advertising, retargeting, affiliation, tracking from one site to another | **Yes** |
| Map, video or share button that sets a tracker | **Yes** |
| The same tracker for two uses, one of them above | **Yes** |
| Nobody knows | Remove it, or treat it as a yes |

Audience measurement without consent: for the **sole** benefit of the publisher, anonymous statistics only, no tracking on other sites, no cross-referencing, nothing passed on to a third party. “Cookie-free” is not enough: reading or writing something on the device counts just as much.

### 4. Read the window, separating two columns

**Required:**

1. Nothing that needs consent before a clear “yes”. Continuing, scrolling, closing: that is not a yes.
2. Said **before** the choice, in simple words: what it is for, who uses it (complete and up-to-date list), how to accept or refuse, what that changes, how to go back on it.
3. No box ticked in advance. A choice per use remains possible. No consent hidden in terms and conditions.
4. Refusing is as simple as accepting.
5. Going back on consent is as simple as giving it, at any time, and it **takes effect**.
6. You can prove it.

**Advised:** “Refuse all” on the same screen, of the same size and shape as “Accept all”; remembering the refusal as long as the acceptance, six months being a good duration; a “Manage my cookies” link on every page. For an exempt audience measurement: a tracker of thirteen months at most, data kept twenty-five months at most, a mention in the privacy policy.

“Continue without accepting” can replace “Refuse all”, if it is just as visible. A refusal tucked behind “Settings” is the most common gap: one click on one side, three on the other.

### 5. Try the withdrawal

Accept, withdraw, reload. Are the trackers still being **read**? A switch that changes color without stopping anything is worse than nothing.

### 6. Check the proof

Dated screenshots of each version, successive configurations, versions of the code. A clause in which the partner “undertakes to obtain consent” is not enough.

### 7. Correct in this order

1. **Remove** what nobody uses. A site that only sets exempt trackers does not need a window.
2. Block what goes out before the choice. It is often a default setting of the tag manager.
3. Make the refusal visible, and real.
4. The texts, the list, the durations, the proof.

### 8. Deliver

Date, browser, addresses tried. The table of trackers: *name, set by whom, what it is for, lifetime, present at which moment, consent needed*. The gaps, each with its evidence, in three groups: **required, advised, to be settled by a lawyer**. The corrections, with a name. At the top: “Observed on *[date]*, not legal advice.”

## Examples

### Good: one banner too many

> Website of a hotel. Nothing clicked: three outside hosts, including a map and a video player. The banner itself was complete and translated into four languages.
> The map becomes an image with a link. The video loads on click. What remains is an audience measurement that meets every condition. **The banner is removed.**

The best banner is the one you no longer need.

### Good: required or advised

> “Our refusal is behind *Customize*. Is that forbidden?”
> Required: refusing must be as simple as accepting. On your site, one click against three: that is a gap. Advised: a button of the same size, in the same place. A lawyer will say what you risk; the button can be put in this afternoon.

The answer says what comes from the rule, what comes from the advice, and what nobody here can say.

### Counterexample: the imaginary audit

> “Your site probably uses a statistics tool and an advertising pixel. Add a banner with an Accept button and you will be compliant.”

Nobody looked at the site, the refusal has disappeared, and compliance is promised by someone who cannot grant it.

## Limits and failure modes

- An observation holds for one place, one time, one browser. A campaign or a logged-in account changes the list. Do it again with each new tag.
- Refusing access to the site to those who refuse trackers: the CNIL judges case by case. A lawyer.
- Mobile apps and emails tracked by a pixel: other tools, and a separate text from the CNIL, of March 2026, for emails.
- Rules checked in December 2026: guidelines 2020-091, recommendation 2020-092 amended on December 18, 2025. A European reform is under discussion; until it is adopted, it changes nothing.
