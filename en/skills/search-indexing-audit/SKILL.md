---
name: search-indexing-audit
description: Finds why a page does not appear in a search engine, by opening five doors in order (found, read, allowed, chosen, kept) and stopping at the first closed one, then groups the pages by cause instead of handling them one by one. Use when pages have disappeared from Google, are not indexed, are seen as duplicates, after a redesign or a change of address, or to check robots.txt, noindex, the canonical address, the sitemap and versions per country. Do not use when the page already appears but too low (see search-intent-brief), or to mass-produce pages.
metadata:
  domain: marketing
  version: "1.0"
  translated-from: "fr-2b384c04ddcc"
---

# Why this page does not appear

Before ranking well, a page has to pass five doors. As long as one is closed, rewriting the text is useless. We open them in order, and stop at the first one that resists.

## When to use it

- “We have disappeared from Google”, “the page is not indexed”.
- After a redesign, a change of domain, a new language.
- A Search Console report full of gray rows that nobody can explain.

## When not to use it

- The page appears, but too low: `search-intent-brief`.
- It is slow: `slow-page-diagnosis`.
- It is read and does not convince: `landing-proof-page`.
- Someone wants to force hundreds of almost identical pages in: the closed door is the fifth, and it is right.

## Procedure

### 1. Start from the real state, not from an impression

In Search Console: the “Pages” report, then “URL Inspection” on three addresses per group. Note **the exact label**. Without this access, ask for it: the number displayed by a `site:` search is an estimate. Also write **since when**, and what changed that day.

### 2. Group by page template

A thousand addresses rarely amount to more than five causes. Product pages, categories, filters, articles, country versions: **one group, three examples, one cause**.

### 3. Pass the five doors

| Door | The question | Search Console labels | Remedy |
|---|---|---|---|
| **1. Found** | Does a link or the sitemap lead to it? | “Discovered - currently not indexed”, or unknown | Links from pages that are read; an accurate sitemap |
| **2. Read** | Does the robot receive the page? | “URL blocked by robots.txt”, “Not found (404)”, server error | Remove the rule; restore the page or redirect it |
| **3. Allowed** | Does the page ask not to appear? | “URL marked ‘noindex’” | Remove the tag **or** the `X-Robots-Tag` header |
| **4. Chosen** | Is this the address you want to show? | “Alternate page with proper canonical tag”, “Duplicate, Google chose different canonical than user”, “Page with redirect” | A single address, designated everywhere in the same way |
| **5. Kept** | Does it bring something the others do not have? | “Crawled - currently not indexed”, “Soft 404” | Merge, enrich, or accept |

For doors 2 to 4, run `scripts/page-signals.mjs <address>`: it follows the redirects and reads `robots.txt`, the header, the tag and the canonical address. It sees what a visitor receives, without JavaScript, **not** what Google has decided.

### 4. Do not confuse the tools

- `robots.txt` prevents **reading**. It does not remove from the results: a forbidden address can stay there, without a description.
- `noindex` prevents **appearing**, provided it is read. So `robots.txt` has to let the robot through.
- The canonical address is an **opinion**, the permanent redirect a strong opinion, the sitemap a weak one. If they contradict each other, Google decides alone.
- A deleted page answers 404 or 410. Redirecting it to the home page makes it count as an error in disguise.

### 5. Decide for each group

**Keep, merge, hide or delete.** Cart, internal search, combinations of filters have no business in the index: seeing them counted as “not indexed” is normal. The goal is not zero gray rows, it is zero useful pages missing.

### 6. Bring all the signals into agreement

For a page that is kept, a single address everywhere: internal links, absolute canonical to itself, sitemap, page-to-page redirects from the old ones. Sitemap: 50,000 addresses or 50 MB at most per file, only pages you want to show, `lastmod` only if it is true; `priority` and `changefreq` are ignored. Country or language versions: each one designates itself as canonical, and **all** of them cite one another with `hreflang`, itself included.

### 7. Repair, then wait with a figure

One cause at a time, the lowest door first. Request indexing for a few test pages; for the rest, the sitemap. Count in days for the first ones, in weeks for the whole. Note the number of indexed pages and of clicks **before**, then every week.

### 8. Deliver

A table *group, number, closed door, evidence, decision, who, when*, the three test addresses, what could not be seen, and what must **not** be done.

## Examples

### Good: forbidden and hidden at once

> The old members' area still comes up in the results, without a description. Yet it carries `noindex`.
> `robots.txt` forbids `/members/`: the robot does not go in, so it never reads the instruction.
> We remove the ban, we keep `noindex`. Once everything has disappeared, a password does better than both.

Two protections canceled each other out.

### Good: the good pages drowned

> 340 shoe models, 61,000 addresses known to Google: color, size and sorting each make their own. 120 real models are “Discovered, not indexed”.
> Door 1. The filters are no longer links. Only shoe size and use keep a page, because people search for them.

Nothing was rewritten. We stopped sending the robot down corridors.

### Counterexample: writing before looking

> “Your pages do not come up: you need more content, keywords and links. Quote for 200 articles.”

No address inspected, no door named. If the second is closed, the 200 articles will be too.

## Limits and failure modes

- Indexing is never owed, even when everything is open. Say so before promising.
- The script does not run JavaScript: a `noindex` or a canonical added by the site in the browser escapes it. URL Inspection shows them.
- A firewall can answer Google differently from you. Only the inspection tells.
- Changing five things on the same day prevents you from knowing which one helped.
- The other search engines have their own tools and their own rules.
