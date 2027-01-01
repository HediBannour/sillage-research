# Sillage Research

[Français](README.fr.md) · [中文](README.zh-CN.md)

The free, open source alternative to paid interface libraries. A hundred complete SaaS sites, WebGL web pages, React components, effects, CSS transitions, starter apps and skills for agents. Everything can be copied, as code or as a prompt ready for Claude Code, Cursor or Codex, and an MCP server is included. MIT license, no paid version.

The site, where everything actually runs: **[sillageresearch.com/en](https://sillageresearch.com/en/)**

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/pages-still.en.webp">
  <img src="docs/images/pages.en.webp" alt="Twelve pages from the catalog, running: a cinema lens, a climate observatory, a watch, a fashion house, a car, a music label, an exhibition, an investment fund, a synthesizer, an architect's house, a drone and a data story">
</picture>

## Connect an agent

The MCP server gives the catalog to Claude, ChatGPT, Codex or Cursor: search by need, read a sheet, receive the code. No account, no key, read only.

```bash
claude mcp add --transport http sillage --scope user https://sillageresearch.com/en/mcp
```

In an editor, one click: [<img src="https://cursor.com/deeplink/mcp-install-dark.svg" alt="Add to Cursor" height="28">](https://cursor.com/install-mcp?name=sillage&config=eyJ1cmwiOiJodHRwczovL3NpbGxhZ2VyZXNlYXJjaC5jb20vZW4vbWNwIn0%3D) [<img src="https://img.shields.io/badge/VS_Code-Install_Server-0098FF?style=flat-square&logo=visualstudiocode&logoColor=white" alt="Install in VS Code" height="28">](https://vscode.dev/redirect/mcp/install?name=sillage&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fsillageresearch.com%2Fen%2Fmcp%22%7D)

The plugin brings the same server, and a skill that tells the agent how to choose a piece and adapt it. In Claude Code: `/plugin install sillage --marketplace HediBannour/sillage-research`. In Codex: `codex plugin marketplace add HediBannour/sillage-research`, then `codex plugin add sillage@sillage`.

The other clients, and the same server on your own machine, are in [`packages/mcp`](packages/mcp/README.en.md). Without a server, three files are enough:

- [`en/llms.txt`](en/llms.txt): the index, one line per piece. The site also serves `/en/llms-full.txt`, with the full sheets.
- [`registry/index.en.json`](registry/index.en.json): the list for a program. Code, props, types, example and prompt are in `registry/r/en/<name>.json`.
- [`craft/tokens.css`](craft/tokens.css): every variable. Read it before adapting a style.

## Take a piece

Every piece has its page, with its settings. What you copy carries the settings on screen.

![The page of a piece: it runs, next to its settings, under the two copy buttons](docs/images/studio.en.webp)

1. **Copy Code**: a single TSX (or CSS) file, with no dependency other than React and Tailwind CSS v4.
2. **Copy Prompt**: the same file, with the props, the chosen settings and the instructions for your agent.
3. **The shadcn CLI**, to share the same variables between several pieces, or to install a whole kit with its components:

<!-- installer -->
```bash
npx shadcn@latest add HediBannour/sillage-research/en/border-beam
```
<!-- /installer -->

`en/sillage-shadcn` gives every piece the colors of your project. `border-beam`, without `en/`, installs the French version. The rest is in the guide [Install a piece](en/guide-installer.md).

A SaaS site is taken the same way, under the name `saas-estacade` for instance, and so is a whole page: `page-watch-atelier`. They ask for their fonts; a page also asks for Three.js when its scene is in 3D.

Three of these sites are also templates, each in its own repository, with its words in one file and its colors in another: [SaaS landing page](https://github.com/HediBannour/saas-landing-page-template), [AI website](https://github.com/HediBannour/ai-website-template) and [developer tool website](https://github.com/HediBannour/developer-tool-website-template).

## The catalog

[![The catalog's hundred SaaS sites, side by side](apps/showcase/public/renders/en/wall-saas.webp)](packages/saas-sites/README.en.md)

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/pieces-still.en.webp">
  <img src="docs/images/pieces.en.webp" alt="Nine pieces from the catalog, running">
</picture>

<!-- catalogue -->
| Family | Pieces | What you will find |
|---|---|---|
| [100 SaaS Sites](packages/saas-sites/README.en.md) | 100 | A hundred software company sites, from hero to footer. Each one starts from a reference in its field, and says what it kept from it. |
| [Futuristic Pages](packages/pages/README.en.md) | 24 | Whole web pages, each with its own niche and art direction. To browse full screen, to copy as one file. |
| [Web Sections](packages/ui/sections/README.en.md) | 14 | Whole pieces of a page that answer to scroll, hover and touch. Plus ways to show projects. |
| [CTA Gallery](packages/ui/cta/README.en.md) | 6 | Calls to action, from the first screen to the bottom of the page. Each one says why it helps people decide, and what it should not be made to say. |
| [Effects & 3D Shaders](packages/ui/effects/README.en.md) | 32 | Light, matter and depth, computed on screen. Every effect pauses when it is out of view. |
| [Agent UI](packages/ui/agent-ui/README.en.md) | 28 | What an agent is doing, what it is asking for, and where it got what it says. |
| [Charts & Data](packages/ui/charts/README.en.md) | 22 | Readable figures on a black background, with no chart library. |
| [Interactions & Primitives](packages/ui/interactions/README.en.md) | 53 | Everyday gestures, by touch, by mouse and by keyboard. |
| [CSS Transitions](craft/transitions/README.en.md) | 33 | Pure CSS, one file per transition. Each one answers a question your screen raises. |
| [UI/UX Demos](packages/demos/README.en.md) | 30 | Interface gestures to try, each with what makes it good and what would make it bad. |
| [SaaS Kits](packages/saas-kits/README.en.md) | 7 | Complete applications, built with the components of this repository. Run them, then fill them in. |
| [Motion & Render Engines](packages/motion-hub/README.en.md) | 14 | The open source engines worth a detour, their recipes, and when not to use them. |
| [Skills](en/skills/README.md) | 84 | Working methods for agents, each with its evaluation cases. |

<details>
<summary>Every piece, by name</summary>

**100 SaaS Sites**

- Developer tools and cloud: Estacade, Rabot, Citerne, Aiguillage, Moraine, Embarcadère, Gousset, Margelle, Guichet, Pli
- AI, agents and models: Scrupule, Oriel, Affluent, Rature, Ébauche, Fourneau, Herbier, Timbre, Travelling, Chaînon
- Design, creation and prototyping: Calque, Enseigne, Parpaing, Volute, Pantin, Marbre, Estrade, Dépliant, Loupe, Aparté
- Productivity, documents and calendars: Classeur, Palan, Vélin, Rhizome, Estafette, Semainier, Quantième, Sténo, Trêve, Belvédère
- Finance, banking and spending: Péage, Serein, Économat, Escarcelle, Octroi, Comptoir, Trousseau, Souche, Cordon, Grand livre
- Sales, customer relations and growth: Entregent, Glaise, Bouture, Tamis, Perron, Répit, Capharnaüm, Ficelle, Créneau, Ritournelle
- Data, analytics and internal tools: Estran, Loupiote, Servante, Palimpseste, Raffinerie, Névé, Pinson, Greffier, Accroc, Vigie
- Automation, no-code and operations: Ricochet, Manège, Épissure, Casier, Fascicule, Façade, Pointage, Tête-à-tête, Veilleuse, Reprise
- Collaboration, audio and video: Palabre, Chahut, Ciseaux, Cabine, Fresque, Esquisse, Crayonne, Pas perdus, Sourdine, Florilège
- Commerce, creators and brands: Devanture, Obole, Franc-port, Vide-grenier, Gazette, Feuillet, Essaim, Mécénat, Tandem, Perchoir

**Futuristic Pages**

- Tech and AI: AI Lab Frontier, Autonomous Agent OS, Developer Cloud Edge, Spatial IDE, Neural Audio Engine
- Objects: Optical AR Headset, Mechanical Watch Atelier, Titanium Drone Launch, Modular Synth Instrument
- Creative: 3D Motion Studio, Monograph Architecture Firm, Digital Fashion House, Night Exhibition
- Finance, health and mobility: Orbital Aerospace Mission, Electric Hypercar Configurator, Private Quant Fund, Biotech Precision Lab
- Commerce and culture: Next-Gen Design Tool, Spatial Marketplace, Editorial Music Label, Climate Telemetry Observatory
- Stories: Scroll-Scrubbed Product Teardown, Interactive Shader Playground, Data Journalism Documentary

**Web Sections**

- On scroll: `ChapterStack`, `CurtainReveal`, `ExplodedView`, `ReadingLight`, `SidewaysTrack`, `ZoomThrough`
- On hover and touch: `DepthHero`, `ExpandingPanels`, `ProjectDeck`, `XrayLens`
- Showreels and projects: `ProjectIndex`, `ReelPlayer`, `ReelWall`, `ScreenShowcase`

**CTA Gallery**

- In this page: `DownloadCta`, `SplitCta`, `StickyCta`, `UnfoldCta`
- At the moment of commitment: `TrialCta`, `WaitlistTicket`

**Effects & 3D Shaders**

- Light and matter: `AuroraRibbonShader`, `BorderBeam`, `BrushedMetal`, `DitherImage`, `HoloCardTilt`, `LiquidChromeSphere`, `LiquidGooey`, `ModelStage`, `OpticalGlassPrism`
- Grain and gradients: `DitherGradient`, `FlutedGlass`, `GrainVeil`, `MeshGradient`, `SilkFolds`, `WindowLight`
- Backgrounds and fields: `ContourField`, `KineticDotMatrix`, `MagneticFieldLines`, `ReliefGlobe`, `SignalGrid`
- Agents and voice: `BotAvatars`, `OrbitalRings`, `ThinkingOrb`, `VoiceGlow`, `VoiceSonar`
- Images and reveals: `MosaicReveal`, `PixelNoiseDissolve`, `WaveTransition`
- Text and numbers: `ParticleText`, `RollingNumber`, `WeightWave`, `WordMorph`

**Agent UI**

- Talk with the agent: `AgentComposer`, `AnswerFeedback`, `CodeBlock`, `MessageThread`, `ModelPicker`, `PromptSuggestions`, `StreamingCitation`, `StreamingMarkdown`, `VoiceComposer`
- See what it does: `AgentFlow`, `AgentTree`, `CallPlayer`, `HandoffTimeline`, `LogStream`, `ReasoningSteps`, `TerminalSession`, `ToolCallCard`, `TraceWaterfall`
- Stay in control: `AgentInbox`, `ApprovalCard`, `ConnectorList`, `ContextWindowMeter`, `DiffReview`, `MemoryList`, `PlanCard`, `QuestionCard`, `RunBudget`, `RunCompare`

**Charts & Data**

- Compare and break down: `BarChart`, `DeltaBarChart`, `FunnelChart`, `RadarChart`, `SankeyChart`, `ScatterChart`, `ShareBar`, `SkillBenchmarkChart`, `SpreadChart`, `StackedBarChart`
- Follow over time: `ActivityHeatmap`, `AreaChart`, `CohortRetentionChart`, `ForecastChart`, `LineChart`, `SparklineMetric`, `UptimeStrip`
- Take stock: `BulletChart`, `DataGrid`, `GaugeMeter`, `LiveGlobe`, `StatStrip`

**Interactions & Primitives**

- Filling in a field: `CalendarPicker`, `ColorPicker`, `ComboBox`, `ImageCropper`, `InlineEdit`, `MagneticDropzone`, `NumberStepper`, `OtpInput`, `TagTokenInput`, `TextField`
- Choosing and adjusting: `ChoiceCards`, `ChoiceList`, `FilterChips`, `FluidSegmentedControl`, `PickerCarousel`, `SnapRangeSlider`, `ToggleSwitch`
- Find your way: `CommandPalette`, `FileTree`, `MorphingBreadcrumb`, `MorphingTabs`, `PageNav`, `PillNav`, `SplitView`
- Open and close: `ActionMenu`, `ExpandingCard`, `FluidAccordion`, `HintTooltip`, `MediaLightbox`, `ModalDialog`, `SheetDrawer`
- Say what is going on: `CopyAgentPromptButton`, `NoticeBanner`, `PresenceStack`, `SkeletonReveal`, `StateButton`, `ToastStack`, `UndoBar`
- Welcoming people: `ConsentBanner`, `EmptyState`, `SetupChecklist`, `SignIn`
- Sort and arrange: `KanbanBoard`, `MarqueeSelect`, `ReorderList`, `SwipeRow`
- Show and convince: `BeforeAfter`, `BentoGrid`, `InteractiveCard`, `PricingSwitcher`, `QuoteTicker`, `ScrollStory`, `ThemeSwitcher`

**CSS Transitions**

- Entrances: `blur-focus`, `clip-reveal`, `dialog-lift`, `fade-rise`, `popover-origin`, `row-insert`, `skeleton-pulse`, `text-stagger-line`
- Exits: `curtain-slide`, `grain-fade`, `sheet-recede`, `skeleton-resolve`, `toast-glide`
- State changes: `accordion-unfold`, `digit-roll`, `icon-morph`, `icon-swap`, `indicator-stretch`, `label-swap`, `mask-wipe`, `reorder-flip`
- Hover: `avatar-spread`, `button-shimmer`, `image-zoom-in`, `magnetic-hover`, `underline-glide`
- Scroll: `parallax-depth`, `scroll-progress`, `sticky-reveal`
- Gestures: `badge-pop`, `check-draw`, `error-nudge`, `scale-settle`

**UI/UX Demos**

- Navigation and anchored transitions: Fluid Pill Nav, Spring Sheet Drawer, Contextual Command Bar, Morphing Breadcrumb, Split-View Resizable, Shared-Element Card Expand
- Selection and touch input: Personality Picker Carousel, Snap Range Slider, Paste-Aware OTP Input, Magnetic Filter Chips, Smart Tag Token Input, Live Theme & Preset Switcher
- AI and agent interfaces: Streaming Citations Drawer, Human-in-the-Loop Approval Gate, Collapsible Trace Waterfall, Live Voice Glow Composer, Progressive Reasoning Steps, Thinking Orb State Indicator
- Feedback, states and micro-trust: 4-State Action Button, Swipeable Toast Stack, Zero-Shift Skeleton Reveal, Inline Undo Confirmation, Magnetic File Dropzone, Live Sync & Presence Badge
- Data, media and storytelling: Before / After Proof Toggle, Mosaic Image Reveal, Continuous Media Lightbox, Specular Tilt Card, Interactive Cohort Heatmap, Scroll-Scrubbing Story Section

**SaaS Kits**

- AI Agent Control Room, Analytics & Metrics SaaS, Collaborative Workspace, Developer / API Platform, Futuristic Launch Landing, Workspace Settings, Customer Onboarding

**Motion & Render Engines**

- Interface and interpolation: Motion, Anime.js, Ola, Shifty, TweenJS
- Canvas, vectors and 3D: Konva, Two.js, Lume, Lottie Web
- Video and export: Motion Canvas, Remotion, Manim, gifenc
- Agent UI: affectui

**Skills**

- Design and motion: `accessible-journey-check`, `blender-to-web-asset`, `constrained-palette`, `dense-screen-hierarchy`, `empty-and-error-states`, `form-completion-audit`, `interface-from-subject`, `motion-audit`, `motion-tool-choice`, `shader-in-product`, `token-rescue`
- Video and rendering: `caption-timing`, `loop-export-weight`, `manim-system-diagram`, `motion-canvas-explainer`, `product-demo-capture`, `remotion-composition`, `video-scene-plan`
- Development: `agent-eval-set`, `agent-tool-contract`, `approval-gate-design`, `context-budget-plan`, `dependency-adoption-check`, `diff-risk-review`, `flaky-test-hunt`, `incident-first-hour`, `incident-review`, `security-boundary-review`, `slow-page-diagnosis`, `zero-downtime-migration`
- Marketing: `ad-angle-matrix`, `campaign-postmortem`, `customer-story-interview`, `email-sequence-audit`, `landing-proof-page`, `launch-sequence`, `positioning-by-alternatives`, `search-indexing-audit`, `search-intent-brief`
- Product: `cohort-retention-read`, `decision-spec`, `experiment-readout`, `feedback-synthesis`, `metric-contract`, `onboarding-first-value`, `scope-cut`, `switch-interview`, `usability-test-script`
- Sales: `discovery-call-plan`, `first-contact-message`, `negotiation-trade-plan`, `objection-diagnosis`, `pipeline-truth`, `proposal-one-page`, `renewal-risk-review`, `sales-to-cs-handoff`
- Data and finance: `cash-runway-forecast`, `chart-form-choice`, `invoice-chase`, `pricing-change`, `query-result-audit`
- Operations: `automation-candidate-pick`, `handover-note`, `meeting-to-decisions`, `process-runbook`, `vendor-renewal-review`, `weekly-status-from-evidence`
- Human resources: `difficult-feedback-prep`, `employee-offboarding`, `first-30-days-plan`, `structured-hiring-loop`, `yearly-review-prep`
- Legal: `contract-first-read`, `cookie-consent-audit`, `data-breach-first-day`, `data-subject-request`, `dpa-review`, `terms-change-notice`
- Support: `bug-report-from-customer`, `help-article-from-tickets`, `incident-status-message`, `public-review-reply`, `refund-decision`, `ticket-triage`

</details>
<!-- /catalogue -->

<!-- mesure -->
31 of the 84 skills have been measured, without and with, on the same requests: 358 criteria met out of 525 without, 501 with. The method, the failures and the limits are in [`bench/`](bench/README.en.md). The others have a procedure and test cases, no result yet.
<!-- /mesure -->

## What every piece guarantees

- React 19, strict TypeScript. A component has no other dependency; only `ModelStage` needs Three.js.
- Keyboard, visible focus and texts for screen readers.
- Right-to-left reading, and 320 px wide.
- Black background by default, light background available.
- Reduced motion respected, with a still image in place of the effects.
- No computing off screen, pixel density capped at 2.

Target browsers: Chrome and Edge 123, Firefox 128, Safari 17.5, or later. On Firefox 128, what opens appears at once: the entrance animation needs version 129. Anything newer that a piece relies on is written on its sheet, with what people see without it.

Not tried yet: a real iPhone, a real screen reader, and Windows for working on the repository.

## Run the site at home

```bash
pnpm install
pnpm dev:en
```

It opens on <http://localhost:4175/en/>. You need Node 22.18 or later, and pnpm. `pnpm dev` serves the French site, `pnpm build` builds both.

## In the repository

```
packages/ui/          the components, one file each, sorted by family
packages/saas-sites/  a hundred SaaS sites, from hero to footer, and the bricks they share
packages/pages/       the whole web pages, each with its own niche and art direction
packages/demos/       gestures explained: why they work, when to avoid them
packages/saas-kits/   starter applications, built with these components
packages/motion-hub/  animation engines, with recipes that run
packages/mcp/         the MCP server: the site's, and the same one on your machine
packages/telemetry/   the visitor counter, to connect if you want it
plugins/sillage/      the plugin for Claude Code and Codex: the server, and a skill
craft/                style variables, motion rules, CSS transitions
skills/               one folder per skill: SKILL.md and eval.json, in French
en/                   the English of the site, the sheets and the skills
registry/             generated manifest, compatible with the shadcn CLI
apps/showcase/        the site
bench/                skill trials, full answers included
scripts/              catalog generator and checks
docs/                 guides, and the decision log
```

The source is written in French, comments included; code, props and file names are in English. Everything a person reads or copies exists in both languages.

## Contribute, publish

- [CONTRIBUTING.md](CONTRIBUTING.md) explains how to add a piece or a skill, and what gets a proposal rejected.
- [Publish your copy](docs/guides/publier.en.md): the address of the repository, the site on free hosting, the GitHub settings.
- The repository: [GitHub](https://github.com/HediBannour/sillage-research) <!-- depot -->
- A question, an idea: [hello@sillageresearch.com](mailto:hello@sillageresearch.com), or [@BannourHedi](https://x.com/BannourHedi) on X.

## From the same author

- [Movepedia](https://github.com/HediBannour/movepedia): 2,000 exercises in 3D, free to use in your app.
- [CloneLab](https://github.com/HediBannour/clonelab): one HAR file in; an OpenAPI spec, a typed client and a mock server out.

## Inspirations

[libraries.dev](https://libraries.dev), [transitions.dev](https://transitions.dev), [AffectUI](https://affectui.com), [Kobra](https://kobra.systems), [Evil Charts](https://evilcharts.com), [Board UI](https://boardui.com), [Bencho](https://bencho.dev), [beUI](https://beui.dev) and [uiarc](https://uiarc.dev) made us want to build this project. No code, text or image was taken from them.

Each SaaS site starts from a well-known site in its field, named and linked on its page. It keeps three principles from it, and nothing else: no code, no text, no logo, no image. The names, customers, prices and reviews in them are made up. The brands mentioned belong to their owners and have no connection with this project.

## License

[MIT](LICENSE). Use it, change it, sell what you make with it.

What comes from elsewhere is listed in [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md). Two of the engines presented call for some reading before use: Remotion, paid beyond three employees, and Lume, which brings a package under the LGPL.

<!-- fr: dbeb79ba9c45 -->
