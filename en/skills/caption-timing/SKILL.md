---
name: caption-timing
description: Writes, splits and times readable captions from a transcript, with rules for speed, line breaks and placement, and a check with figures line by line. Use when adding captions to a video, when they go by too fast, or when an automatic transcript must become an SRT or VTT file. Do not use to translate a whole film or to write the script itself.
metadata:
  domain: video-motion
  version: "1.0"
  translated-from: "fr-722cf736f58d"
---

# Readable captions

Many social videos are watched without sound. The captions are then the video. They also serve deaf people, who need the important sounds, not only the words.

## When to use it

- A raw transcript, an SRT or VTT file to correct, captions that go “too fast”.

## When not to use it

- The script is too long for the video: shorten it first with `video-scene-plan`.
- A certified transcript is needed: that is a trade.

## Procedure

### 1. Correct the substance

Reread with the sound on. Proper names, figures, negations and homophones first: that is where automatic transcription lies. **Never change the meaning**; only remove the “um”s and the false starts.

### 2. Cut where people breathe

- Two lines at most, 42 characters per line (32 in vertical video).
- Cut after punctuation or before a conjunction. Never between an article and its noun, a first name and a last name, a number and its unit.
- One idea per caption.

### 3. Give time to read

| Measurement | Target | Limit |
|---|---|---|
| Characters per second | 12 to 15 | 17 |
| Duration of a caption | 1.2 to 5 s | never less than 1 s |
| Gap between two | 0.08 s or more | 0 makes them flicker |

Too fast: **condense** the sentence, do not speed it up. “It is entirely possible to” becomes “You can”.

### 4. Sync

Appears on the first syllable, or up to 0.1 s before. Disappears after the end of the sentence, but before a change of shot if one falls within half a second.

### 5. Place

Above the buttons of the platform. In vertical video, leave free the bottom 20% and the right-hand column. A background or an outline that ensures a contrast of at least 4.5 to 1 on **every** frame. Move them up when they hide a face or a figure.

### 6. Word by word, in moderation

Lighting up the word being spoken helps people follow. The whole sentence stays on screen; a single word in the middle of the screen prevents rereading. No bounce, no color per word.

### 7. Add what is heard

“[Phone rings]”, “[Laughter]”, the name of whoever speaks off screen: only if it changes the understanding.

### 8. Check by calculation, then by eye

For each line: characters, duration, speed. Flag everything over 17. Then watch once without sound.

### 9. Deliver

The SRT or VTT file, the list of condensed lines with their original version, the inaudible passages marked, never guessed.

## Examples

### Good: condensing without betraying

> Said: “In fact, what we noticed is that people, they hardly ever got round to opening the second email at all.” 103 characters in 3.1 s, that is 33 per second.
> Caption: “Hardly anyone opened / the second email.” 38 characters, 12.3 per second.

The “hardly” is kept: without it, the statement becomes false.

### Good: a clean cut

> Before: “We opened our / workshop in Nantes in 2019 and / since”. After: “We opened our workshop / in Nantes in 2019.”

Each line can be understood on its own.

### Counterexample: the jumping word

> A huge word in the center, in yellow then in green, a new one every 0.2 second, with a bounce.

Impossible to reread, tiring, and unreadable for a person who reads slowly.

## Limits and failure modes

- The thresholds come from professional practice, not from a law. A young audience reads faster, an older or non-native one slower.
- A very fast delivery cannot always be condensed without loss. Say so, and suggest slowing down the picture.
- Check the hidden areas on the real platform: they change.
