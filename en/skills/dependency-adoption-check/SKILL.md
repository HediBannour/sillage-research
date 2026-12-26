---
name: dependency-adoption-check
description: Assesses a library before adopting it, with verified facts (license, upkeep, real weight, attack surface, cost of leaving) and a comparison with “writing it yourself” and “doing nothing”. Use when someone proposes adding a package, changing libraries, or when a dependency looks abandoned. Do not use for a minor update of a package already in place.
metadata:
  domain: dev
  version: "1.0"
  translated-from: "fr-a045a4c570f0"
---

# Adopt a dependency, or not

A dependency is added in ten seconds and removed in three weeks. The question is not “is it good?” but “what happens if it stops?”.

## When to use it

- “We could take this library”, a choice between two packages, a latest version that is three years old.

## When not to use it

- A patch update: read the changelog and run the tests.
- Choosing a hosted service that will hold customer data: add `dpa-review`.

## Procedure

### 1. Write the need in one line

“Format dates in three languages.” If the line contains two “and”s, there may be two needs, one of which the platform already covers.

### 2. Set out three options

1. **Nothing**: does the platform or an existing dependency already do it?
2. **Write it**: how many lines, which difficult cases? Time zones, cryptography, parsing formats: no. A debounce: yes.
3. **Adopt it**.

### 3. Check the name, before any installation

A name invented by an assistant, or one letter away from the real one, may have been registered by someone malicious. Start from the official repository to find the name of the package, never the other way round. Installing is already executing: read the install scripts first, with `npm view <package> scripts`.

### 4. Check, at the source and with the date

| Fact | Where to look | Stop signal |
|---|---|---|
| License | The `LICENSE` file of the repository, not the badge | Missing, or incompatible with your use |
| Upkeep | Latest version, answers to recent issues | Open vulnerabilities without an answer |
| People | How many publish | Only one, on a critical package |
| Weight | Measured in **your** build, with your imports | Exceeds the page budget |
| Dependencies | `npm ls --all` in the trial branch, full tree | Dozens of them for a small function |
| Installation | Scripts run at install time | Unknown script that downloads something |
| Security | `npm audit`, OSV database | Vulnerability exploitable in your use |

The number of stars is not in the table: it measures fame.

**No license file means all rights reserved.** You may read it, not copy it.

### 5. Try the difficult case

Not the README example: your worst case. One hour, in a branch thrown away afterward, installed with `--ignore-scripts`. Note what surprised you.

### 6. Estimate the way out

How many files will import it? If more than five, put it behind a module of your own, with your vocabulary. When the day comes, a single file changes.

### 7. Deliver

A recommendation in one sentence, the three options, the table with the dates of the checks, the result of the trial, the cost of leaving, and **what would change the decision**.

## Examples

### Good: do not adopt

> Need: copy a text. Suggested: a 4 KB package. The platform has `navigator.clipboard.writeText`. The “nothing” option wins, six lines including the failure case.

### Good: adopt with a fence

> Need: rich text editor. Writing it: no. Two candidates checked on the same day. Chosen: the one that three people publish. Enclosed in `editor/`, imported by a single file. Alert noted: if no version comes out for a year, we reassess.

The exit condition is written on the day of entry.

### Counterexample: popularity

> “40,000 stars, everyone uses it, let's go.”

License not read, weight not measured, latest version not looked at. Nothing here is an argument for this project.

## Limits and failure modes

- A library without activity may simply be **finished**. Look at the open issues before concluding.
- License compatibility may require legal advice, especially for a distributed product.
- Facts age: redo an assessment more than six months old before relying on it.
