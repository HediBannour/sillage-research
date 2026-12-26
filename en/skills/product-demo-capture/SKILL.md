---
name: product-demo-capture
description: Prepares and cuts a filmed demo of a real product, with a clean demo account, a single journey, visible clicks and honest waits. Use for a screen recording, a home page video showing the interface, or a demo to send before a meeting. Do not use for a drawn animation, or for a live demo in front of a customer.
metadata:
  domain: video-motion
  version: "1.0"
  translated-from: "fr-0829bad5dda5"
---

# Filmed demo

The product at work is the best proof. People still have to see where the click happens, not read a real customer's data, and not be led to believe in a speed that does not exist.

## When to use it

- Screen recording for a site, an extension's listing, a sales message.
- A capture exists, but it lasts four minutes.

## When not to use it

- The feature has not shipped: a mockup announced as such, not a demo.
- The journey still changes every week: wait, or film a single gesture.

## Procedure

### 1. Choose a promise and check it

“An invoice goes out in three gestures.” Count the real gestures **before** filming. If the count is wrong, it is the sentence that changes.

### 2. Prepare a believable fictional account

- Invented names that point to nobody, plausible amounts, accents.
- **No screen of a real customer**, even blurred: a blur can be guessed through or forgotten on one frame.
- Nothing else: no notification, no tab, no bookmark, no personal address, no access key.

### 3. Frame

| Setting | Value |
|---|---|
| Window | 1280 by 720, captured at double |
| Browser zoom | 125 to 150%: the text can be read on a phone |
| Cursor | Slightly enlarged, slow, stopped 0.3 s before each click |
| Typed text | Short, ready to paste if longer than ten characters |

### 4. Automate if you will film again

A browser script (Playwright, for example) replays the same journey for each version. It waits for a **state of the page**, not a duration. The demo becomes reproducible, and breaks when the journey changes: that is worth knowing.

### 5. Film one take per step

Half a second without movement at the beginning and end of each step: that is the margin for cutting.

### 6. Cut

Keep: the starting state, the gesture, the result. Remove: signing in, hesitations, the menus passed through. **A wait that is cut is announced** (“8 seconds later”); a short wait stays. Zoom on the useful area, only once per step.

### 7. End on the result

The last frame stays two seconds and shows what the person gets. Not the logo.

### 8. Deliver

The promise checked, the list of steps with their duration, the fictional data used, the cuts announced, the weight of the file.

## Examples

### Good: three gestures, counted

> Promise: “A reminder ready in three gestures.” Start: an invoice 12 days overdue. Gestures: open, choose the tone, confirm. End: the message written, with the date. 14 seconds, no cut.

Everything is visible, therefore checkable.

### Good: a wait that is stated

> The import takes 40 seconds. The video shows the beginning, cuts, displays “40 s later”, then the result.

The customer who tries it will not feel deceived.

### Counterexample: the guided tour

> Four minutes, sign-in included. The cursor circles around every menu. You glimpse the list of the real customers and a personal notification.

Too long, without a promise, and a data leak on top.

## Limits and failure modes

- A demo ages with every change of interface. Write its version and its date in the file name.
- A journey without errors hides half the product. If the error is frequent, show how to get out of it.
- Without text on screen or captions, it is unusable without sound.
