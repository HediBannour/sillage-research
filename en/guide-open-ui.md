# Open-UI Workflow

Before writing a transition, the most useful thing is to look at how a real app solves it. [Open UI](https://github.com/21ar/open-ui) is a collection of recordings of mobile interfaces, sorted by app and by gesture, with sheets written for agents. This page explains how to use it as a reference, without copying anything from it.

## What to take, and what to leave

The repository publishes no license at its root, and its videos show apps that belong to their publishers. So the rule is simple.

| Take | Leave |
| --- | --- |
| The observation: what triggers, what moves, what stays | The repository's videos, screenshots and files |
| Durations you noted, to check in your project | The text of the sheets |
| The idea of a gesture, rewritten with your components | The app's brand, icons and colors |

Sillage Research contains no file from Open UI. The demos on this site name an app as a starting point, then show code written here.

## The two ways in

- [`AI.md`](https://github.com/21ar/open-ui/blob/main/AI.md) tells an agent how to search and what to note.
- [`guides/index.json`](https://github.com/21ar/open-ui/blob/main/guides/index.json) is the registry. It maps an app name, an entry or an image to the path of its sheet.

No need to clone the whole collection. An agent reads the registry, picks two sheets, and stops there.

```python
import json
from urllib.request import urlopen

BASE = "https://raw.githubusercontent.com/21ar/open-ui/main/"

with urlopen(BASE + "guides/index.json") as page:
    index = json.load(page)

# Three tables: “apps” by app name, “entries” by recording, “images” by image.
path = index["apps"]["Bevel"]
with urlopen(BASE + path) as page:
    print(page.read().decode())
```

## Three questions to ask a recording

Watch the sequence three times, with a single question each time.

1. **What triggers it?** A press, a drag that passes a threshold, a scroll, a response from the server. Also note what cancels it: that is often where quality is decided.
2. **What stays anchored?** A good transition keeps at least one element still or continuous: an image, a title, the edge of a card. It is what tells the eye that you have not gone somewhere else.
3. **How does it settle?** The last part of the movement: a spring that overshoots a little, a curve that slows down, a fade that ends after the move. Note the total duration and the moment when the interface accepts a gesture again.

Write the answers before opening the editor. Three lines are enough, and they become the success criterion of your code.

## A second source: Mobbin

You understand a gesture by watching it. You understand a flow by comparing screens: how ten apps ask for an address, announce a price or let someone leave. For that, [Mobbin](https://mobbin.com) is a library of screens and flows from real mobile and web apps, which you can search by product or by pattern.

It is an independent service, with no link to Sillage Research. A free account shows only part of the library, the rest takes a subscription. Check its prices and terms of use on the site: they change.

The rule stays the same. This site reuses none of its screenshots or files, and your code shouldn't either. Open three screens that solve the same problem, then note what they share and the one point where they differ. What they share is often a convention to keep; the difference is a choice to make.

## From observation to component

- First look here for the closest component: the spring sheet, the picker carousel, the card that opens.
- Adjust it in its Studio until you find the anchoring and the rhythm you noted.
- Copy the prompt: it carries the exact settings.
- Add what the recording does not show: the keyboard, reduced motion, the slow response, text twice as long.

```prompt
I want to reproduce the principle of an interaction seen in a real app, without copying anything from it.

Reference: the collection https://github.com/21ar/open-ui, read-only. Read AI.md first, then guides/index.json to find the path of a sheet. Choose two examples at most: the closest to my need, and a second one that solves a different constraint.

My need: [describe the gesture and the screen in one sentence]

1. For each example, answer in three lines: what triggers it and what cancels it, what stays anchored during the movement, how the movement settles and in about how long. Separate what you saw from what you assume.
2. Propose a version for this project, with its components, its colors and its variables. No image, video, icon, brand or text from the collection or the app.
3. Write it. Give a keyboard alternative for every gesture, and a calm version for prefers-reduced-motion.
4. Test an interruption mid-gesture, fast repetition, a label twice as long and a slow response.
5. End with the identifiers of the sheets you consulted, and with what still differs from the reference.
```

<!-- fr: 7f8601497c15 -->
