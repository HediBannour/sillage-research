<!-- Généré par `pnpm catalog` : modifier les fiches, pas ce fichier. -->

# Interactions & Primitives

[Français](README.md)

Everyday gestures, by touch, by mouse and by keyboard.

## Filling in a field

| Component | What it does | Tags |
|---|---|---|
| [`CalendarPicker`](./calendar-picker.tsx) | A date is typed the way you say it, “Monday” or “12/3”, or picked in a calendar whose weeks scroll. | Form, Keyboard, Text |
| [`ColorPicker`](./color-picker.tsx) | A color you type, paste, pick from the screen or from a palette. A line shows how far it stays readable. | Form, Gesture, Keyboard |
| [`ComboBox`](./combo-box.tsx) | A list where you type instead of scrolling. The start of a word is enough, with or without accents. | Form, Keyboard, List |
| [`ImageCropper`](./image-cropper.tsx) | Framing a photo in a set shape: drag it, zoom it, rotate it, and see what it looks like at its real size. | Form, Image, Gesture, Keyboard |
| [`InlineEdit`](./inline-edit.tsx) | A text you correct where it is, title or paragraph. Its size, its place and its lines do not change. | Form, Text, Keyboard |
| [`MagneticDropzone`](./magnetic-dropzone.tsx) | A drop area that opens toward the approaching file and refuses before the release. | Pointer, Form |
| [`NumberStepper`](./number-stepper.tsx) | A number you raise, hold, or type. Held down, it speeds up; at its limit, it resists. | Form, Keyboard, Sound |
| [`OtpInput`](./otp-input.tsx) | Typing a code received by text message or email: boxes on screen, a single real field underneath. | Form, Keyboard |
| [`TagTokenInput`](./tag-token-input.tsx) | A field that turns what you type into items, splits a pasted list and refuses duplicates without losing anything. | Form, Keyboard, Text |
| [`TextField`](./text-field.tsx) | An input field. The error waits until you are done, says what is missing, and goes away as soon as it is fixed. | Form, Keyboard, Text |

## Choosing and adjusting

| Component | What it does | Tags |
|---|---|---|
| [`ChoiceCards`](./choice-cards.tsx) | A choice among a few. The one you take opens on what it needs: an address, a time slot. | Form, Keyboard, CSS only |
| [`ChoiceList`](./choice-list.tsx) | Checkboxes. You check ten like one, by dragging along the list. | Form, List, Gesture, Keyboard |
| [`FilterChips`](./filter-chips.tsx) | Filters that gather at the front when you turn them on, and lean slightly toward the pointer. | Form, Pointer, List |
| [`FluidSegmentedControl`](./fluid-segmented-control.tsx) | An exclusive choice whose selection stretches toward its target, by click, keyboard or finger. | Keyboard, Pointer, Form |
| [`PickerCarousel`](./picker-carousel.tsx) | A choice made by scrolling: the card that stops in the center is the answer. | Gesture, Keyboard, Form |
| [`SnapRangeSlider`](./snap-range-slider.tsx) | One or two sliders on a graduated ruler: it rises under the hand and holds at round values. | Form, Gesture, Keyboard, Measure |
| [`ToggleSwitch`](./toggle-switch.tsx) | A switch you push with a finger, that waits for a real answer, and goes back if the answer is no. | Gesture, Keyboard, Sound, Form |

## Find your way

| Component | What it does | Tags |
|---|---|---|
| [`CommandPalette`](./command-palette.tsx) | Find a page or start an action without leaving the keyboard, accents and word order mistakes included. | Keyboard, Navigation |
| [`FileTree`](./file-tree.tsx) | A tree of files. Folding a folder does not lose the open file: the folder signals it in its place. | List, Navigation, Keyboard |
| [`MorphingBreadcrumb`](./morphing-breadcrumb.tsx) | A breadcrumb that slides when you change level, and that opens the neighbors of each step. | Navigation, Keyboard |
| [`MorphingTabs`](./morphing-tabs.tsx) | Tabs whose panel opens around the choice: a single line draws the whole, slides and stretches toward the tab you aim at. | Keyboard, Navigation, SVG |
| [`PageNav`](./page-nav.tsx) | The pages of a long list. The ellipsis is a field: you type the number in it. | Navigation, Keyboard |
| [`PillNav`](./pill-nav.tsx) | A navigation whose highlight slides, with a panel that changes size instead of reopening. | Navigation, Pointer, Keyboard |
| [`SplitView`](./split-view.tsx) | Two panels and a handle: it catches at the middle, and folds the panel you push too far. | Gesture, Keyboard |

## Open and close

| Component | What it does | Tags |
|---|---|---|
| [`ActionMenu`](./action-menu.tsx) | A menu you open with a click, or cross in a single gesture: press, drag, release. | Pointer, Keyboard, Gesture, List |
| [`ExpandingCard`](./expanding-card.tsx) | A card that grows until it becomes the page. The image and the title stay on screen the whole way. | Image, Navigation |
| [`FluidAccordion`](./fluid-accordion.tsx) | Rows that open at the exact height of their content, without a line of JavaScript. | CSS only, Text, Keyboard |
| [`HintTooltip`](./hint-tooltip.tsx) | Help on hovering a button. The first one waits, the next ones come right away. | Pointer, Keyboard, Text |
| [`MediaLightbox`](./media-lightbox.tsx) | Each thumbnail grows in place. You go from one image to the next with a finger, you close by pulling down. | Image, Gesture, Keyboard |
| [`ModalDialog`](./modal-dialog.tsx) | A window born from the button that opens it, and that returns to it. The rest of the page waits, without moving. | Keyboard, CSS only, Form |
| [`SheetDrawer`](./sheet-drawer.tsx) | A sheet that rises from the bottom, settles at several heights and keeps the momentum of the finger. | Gesture, Keyboard, Navigation |

## Say what is going on

| Component | What it does | Tags |
|---|---|---|
| [`CopyAgentPromptButton`](./copy-agent-prompt-button.tsx) | Copies a complete prompt for an agent, with the settings shown on screen, and shows it first. | Text |
| [`NoticeBanner`](./notice-banner.tsx) | A message at the top of the application: incident, declined payment, planned outage. One at a time, the most serious in front. | Status, Keyboard |
| [`PresenceStack`](./presence-stack.tsx) | Who is there, what each one is doing, and whether the work is saved. Offline, the changes kept aside are counted. After a failure, you start again from here. | Status |
| [`SkeletonReveal`](./skeleton-reveal.tsx) | A loading state where nothing moves on arrival: each bar takes exactly the place of the text to come. | Waiting, Text |
| [`StateButton`](./state-button.tsx) | A button that tells the story of its action: ready, in progress, done, then undoable for a few seconds. | Waiting, Status, Form |
| [`ToastStack`](./toast-stack.tsx) | Short messages, stacked in a corner. The stack spreads when you come near it, and time stops. | Waiting, Pointer, Keyboard |
| [`UndoBar`](./undo-bar.tsx) | The removed line gives way, in the same place, to “Undo”. A thin line shows the time that is left. | List, Status |

## Welcoming people

| Component | What it does | Tags |
|---|---|---|
| [`ConsentBanner`](./consent-banner.tsx) | The cookie choice on a single page: each use with its own switch, off to begin with, and two buttons of equal weight. | Form, Keyboard |
| [`EmptyState`](./empty-state.tsx) | An empty page that says why: nothing exists yet, filters hide everything, access is missing, or loading failed. | Status, List, Waiting |
| [`SetupChecklist`](./setup-checklist.tsx) | The first steps in a product: one step open at a time, ticked by what is actually done. | List, Waiting, Keyboard |
| [`SignIn`](./sign-in.tsx) | Signing in without a password: an address, a code sent to it, or the device's passkey. The page never says whether an account exists. | Form, Keyboard, Waiting |

## Sort and arrange

| Component | What it does | Tags |
|---|---|---|
| [`KanbanBoard`](./kanban-board.tsx) | Cards you move forward from column to column. A limited column shows its free places, and refuses before you let go. | Gesture, List, Keyboard |
| [`MarqueeSelect`](./marquee-select.tsx) | A grid where several items are taken in one gesture, as on a desktop: a box with the mouse, taps with a finger, arrows on the keyboard. | Gesture, List, Keyboard, Image |
| [`ReorderList`](./reorder-list.tsx) | A list you arrange by hand. The held line follows the finger, the others move aside to make room for it. | Gesture, List, Keyboard |
| [`SwipeRow`](./swipe-row.tsx) | A line you push to act. The action names itself before it goes, and nothing goes before the finger lifts. | Gesture, List, Keyboard |

## Show and convince

| Component | What it does | Tags |
|---|---|---|
| [`BeforeAfter`](./before-after.tsx) | Two versions on top of each other and a boundary you move, with a button to see each one in full. | Gesture, Keyboard, Image |
| [`BentoGrid`](./bento-grid.tsx) | A grid of uneven tiles, with no gap at any width. The reading order stays that of the list. | CSS only, Text, Image |
| [`InteractiveCard`](./interactive-card.tsx) | A card that has a thickness: it tilts under the pointer, can be turned by hand and shows its back. | Pointer, Keyboard, CSS only |
| [`PricingSwitcher`](./pricing-switcher.tsx) | Plans side by side, monthly or yearly. On switching, only the figures move, and the saving is written in full. | Form, Text, Keyboard |
| [`QuoteTicker`](./quote-ticker.tsx) | Testimonials, one at a time, at reading pace. They stop as soon as someone takes an interest in them. | Text, Keyboard |
| [`ScrollStory`](./scroll-story.tsx) | A scene stays in place while you scroll: the finger moves forward in the story, stops, comes back. | Scroll, Keyboard |
| [`ThemeSwitcher`](./theme-switcher.tsx) | Theme, light and rounding, set live. Each swatch is a real piece of interface, painted by its own variables. | CSS only, Form |

Each component has its sheet in `<name>.meta.json`: when to use it, when to avoid it, accessibility, keyboard.
