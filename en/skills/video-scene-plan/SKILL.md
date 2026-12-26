---
name: video-scene-plan
description: Turns a message into a timed video plan, scene by scene, before writing a line of code or recording. Counts the words, assigns seconds, chooses what the screen proves while the voice speaks, and names the rendering tool. Use when asked for a product video, an ad, an explanatory film or a storyboard. Do not use to animate an interface or to edit footage already shot.
metadata:
  domain: video-motion
  version: "1.0"
  translated-from: "fr-9b044b1f0454"
---

# A timed video plan

A failed video almost always fails before rendering: too many messages, too many words per second, a picture that repeats the voice. The plan settles these three points while they still cost nothing.

## When to use it

- “Make me a video for…”, a release announcement, a home page film.
- A script exists, but nobody has counted its duration.

## When not to use it

- The message fits in a still image or a sentence: say so, and stop there.
- The footage is shot and what remains is to cut: that is editing.
- It is a transition in an application: see `motion-tool-choice`.

## Procedure

### 1. Write the sentence that must remain

Only one, said the way a person would repeat it to a colleague. If two sentences are needed, there are two videos.

### 2. Set the place, therefore the form

| Where it will be seen | Useful duration | Consequence |
|---|---|---|
| Social feed, without sound | 6 to 20 s | Captions, vertical or square format, clear meaning from the first second |
| Top of a page | 10 to 40 s | Loop or click to play, no tiny text |
| Documentation | 30 to 120 s | A single gesture shown in full |
| Live presentation | 20 to 60 s | No voice: the person talks over it |

### 3. Count the words

A clear voice says **2.3 to 2.7 words per second**, a pace measured in French: time your own in English. A sentence to read on screen takes about one second for three words, plus half a second. A script of 150 words will never fit in 30 seconds: cut ideas, not linking words.

### 4. Split into scenes

One scene, one change in understanding. For each, fill in the whole row:

| No. | Start, duration | What is understood | What is seen | Voice or text |
|---|---|---|---|---|

Three to six scenes for thirty seconds. Add **one second of stillness** after each piece of information people have to remember.

### 5. Make the picture work

The picture **proves**, the voice **names**. If the screen displays the sentence being spoken, one of the two is superfluous, except for captions. A figure is shown to scale; speed is shown in real time, never accelerated without saying so.

### 6. Check the material

List what is missing: capture, figure and its source, logo, permission, voice. **No invented customer, figure or screen.** A fictional example is announced as such in the picture.

### 7. Choose the rendering

- Series drawn from data, or continuous integration: `remotion-composition` (license to check).
- Code or system explained with a voice: `motion-canvas-explainer`.
- Curve, reasoning, architecture: `manim-system-diagram`.
- Real product on screen: `product-demo-capture`.

### 8. Deliver

The sentence to remember, the table of scenes with the total in seconds, the list of what is missing, the tool and the reason for the choice.

## Examples

### Good: an announcement without sound

> Sentence: “Your exports finally keep the filters.” Place: social feed, 12 s.
> 1. 0 s, 3 s. *I filtered.* A table goes from 4,000 to 38 rows.
> 2. 3 s, 4 s. *The export was wrong.* The opened file shows 4,000 rows. Text: “Before”.
> 3. 7 s, 4 s. *It is right.* The same gesture gives 38 rows. One second of stillness on the number.
> 4. 11 s, 1 s. Name and version.

The same number comes back and proves the change, without an adjective.

### Good: refusing the script that is too long

> Request: 210 words for 30 seconds. Calculation: 210 / 2.5 = 84 s. Proposal: keep idea 2, which is the only new thing; ideas 1 and 3 become two captions under the video.

The calculation avoids an argument about taste.

### Counterexample: the film that says nothing

> Scene 1: a spinning logo. Scene 2: “An innovative solution”. Scene 3: a smiling team. Scene 4: “Try it now”.

Nothing more is understood at the end of each scene. It can be neither checked nor remembered.

## Limits and failure modes

- The durations per place are orders of magnitude. If you have your own retention curves, they take precedence.
- Pace varies with the language and the voice. A timed reading is worth more than the calculation.
- A good plan does not save a vague offer: if the sentence of step 1 does not come, go back to `positioning-by-alternatives`.
