---
name: accessible-journey-check
description: Checks that a person can finish a given journey (buying, signing up, asking for help) with the keyboard, a screen reader, large text and a small screen, then ranks the defects by their effect on the person and fixes them at the root. Use before going live, after a complaint, when an automated tool finds “no errors”, or when a customer asks whether the product is accessible. Do not use to choose colors (see constrained-palette), or to issue a conformance statement.
metadata:
  domain: design
  version: "1.0"
  translated-from: "fr-5ee86df7aebf"
---

# Finish the journey without a mouse or a screen

An automatic tool finds mistakes in code. It does not know whether you can buy the ticket. So pick **one** journey that matters, and go through it again the way someone else would.

## When to use it

- “Is our site accessible?”
- Before a launch, after a complaint, before answering a public-sector customer.
- “The tool says zero errors”: that is where the work begins.

## When not to use it

- Choosing or correcting colors: `constrained-palette`.
- A form that everyone abandons, disability or not: `form-completion-audit`.
- A certificate of conformance (RGAA, EN 301 549 standard): a full audit, by trained people. This method prepares for it.

## Procedure

### 1. Choose the journey

The one that a right, an income or a service depends on. Only one, from entry to confirmation. List its steps **and its states**: open menu, field in error, dialog, success message.

### 2. Run the automatic tool, once

On every state, not only on the landing page. Fix what it finds. Its silence proves nothing: it ignores order, meaning and dead ends.

Is someone relying on a good score, or on “no errors”? **Write it on the first line of the report**: the tool reads code, it does not try to buy. Here is what it could not see.

### 3. Go through the journey with the keyboard

| Action | What to observe |
|---|---|
| Tab, Shift+Tab | The order follows the reading. The focus indicator is **always** visible, never under a sticky banner |
| Enter, Space | Everything that can be clicked responds |
| Escape | Menus and dialogs close, focus returns to the button that opened them |
| Arrows | Lists, tabs and calendars can be browsed |
| Drag and drop | Another way exists, without dragging |

Note the step where you get stuck. Do not work around it with the mouse: stop there.

### 4. Go through it by ear

NVDA with Firefox or Chrome on Windows, VoiceOver on Mac and iPhone, TalkBack on Android. Screen off for the last pass. Listen for:

- every control says its **name**, its **role** and its **state**;
- what changes on screen can be heard: recalculated price, added item, error, time left;
- the list of headings is enough to understand the outline of the page.

### 5. Go through it large and small

- Text at 200%, then a window 320 pixels wide: nothing is cut off, nothing scrolls sideways.
- Contrast: 4.5 to 1 for text, 3 to 1 for large text and the outlines of controls.
- No information carried by color alone.
- Targets of at least 24 × 24 pixels, reduced animations if the person asked for them.

### 6. Check what is demanded of memory

A time limit can be extended. Nothing already given is asked for again. The password can be pasted. No puzzle to sign in without another way.

### 7. Rank by effect, not by criterion number

1. **Dead end**: the person cannot finish.
2. **Effort**: they finish with help or a lot of time.
3. **Annoyance**: they finish, irritated.

Fix the dead ends in the order of the journey. A dead end at step 2 makes step 5 invisible.

### 8. Fix at the root

**HTML first**: `<button>`, `<label>`, `<dialog>`, `<fieldset>`. A clickable `div` needs five additions to imitate a button, and one of them will be forgotten. Fix the shared component rather than the page: twenty screens follow.

When an element cannot be made usable (floor plan, drawing, map), offer next to it **another complete path** to the same result.

### 9. Deliver

**First the answer to the question asked**: can people finish, yes or no, and can it be published? Then the journey, a table *step, what happens, for whom, effect, fix, WCAG criterion*, what was not tried, and the date of a trial with a person concerned.

## Examples

### Good: zero errors, one dead end

> Booking a tennis court. Automatic tool: no errors.
> With the keyboard, step 3 of 5: the calendar opens, the arrows do nothing, Escape closes the whole booking. **Dead end.**
> Fix: a native date field, then the slots as radio buttons. The drawn calendar stays, as an extra.

The tool was right about the code and wrong about the use.

### Good: the message nobody hears

> “Added to cart” shows for two seconds. The screen reader stays silent. The person presses three times and buys three lamps.
> Fix: a `role="status"` area present as soon as the page opens, into which the message is written later.

An area created at the same time as its message is often not read.

### Counterexample: the magic add-on

> “We added an accessibility module with one line of code. Score: 98 out of 100. The site is compliant.”

No journey tried, no person consulted. The module does not give a name to a silent button, and a score is not conformance.

## Limits and failure modes

- A person who sees and simulates misses real uses. Invite the people concerned, and pay them.
- Behavior changes with the screen reader and the browser: note the versions.
- Legal obligations: in Europe, many consumer services (online shopping, banking, transport) have been covered since June 28, 2025. A service company with fewer than 10 people and at most 2 million euros is exempt. The public sector and large companies have other rules. Have your case checked.
- Accessible does not mean easy: an absurd journey stays absurd with the keyboard.
