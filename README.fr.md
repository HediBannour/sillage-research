# Sillage Research

[English](README.md) · [中文](README.zh-CN.md)

L'alternative gratuite et open source aux bibliothèques d'interface payantes. Cent sites SaaS complets, des pages web en WebGL, des composants React, des effets, des transitions CSS, des kits d'application et des skills pour agents. Tout se copie, en code ou en prompt prêt pour Claude Code, Cursor ou Codex, et un serveur MCP est inclus. Licence MIT, aucune version payante.

Le site, où tout tourne pour de vrai : **[sillageresearch.com](https://sillageresearch.com)**

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/pages-still.webp">
  <img src="docs/images/pages.webp" alt="Douze pages du catalogue, en marche : un objectif de cinéma, un observatoire du climat, une montre, une maison de mode, une voiture, un label de musique, une exposition, un fonds d'investissement, un synthétiseur, une maison d'architecte, un drone et un récit de données">
</picture>

## Brancher un agent

Le serveur MCP donne le catalogue à Claude, ChatGPT, Codex ou Cursor : chercher par besoin, lire une fiche, recevoir le code. Sans compte ni clé, et en lecture seule.

```bash
claude mcp add --transport http sillage --scope user https://sillageresearch.com/mcp
```

Dans un éditeur, en un clic : [<img src="https://cursor.com/deeplink/mcp-install-dark.svg" alt="Ajouter à Cursor" height="28">](https://cursor.com/install-mcp?name=sillage&config=eyJ1cmwiOiJodHRwczovL3NpbGxhZ2VyZXNlYXJjaC5jb20vbWNwIn0%3D) [<img src="https://img.shields.io/badge/VS_Code-Install_Server-0098FF?style=flat-square&logo=visualstudiocode&logoColor=white" alt="Installer dans VS Code" height="28">](https://vscode.dev/redirect/mcp/install?name=sillage&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fsillageresearch.com%2Fmcp%22%7D)

Le plugin apporte le même serveur, et un skill qui dit à l'agent comment choisir une pièce et l'adapter. Dans Claude Code : `/plugin install sillage --marketplace HediBannour/sillage-research`. Dans Codex : `codex plugin marketplace add HediBannour/sillage-research`, puis `codex plugin add sillage@sillage`.

Les autres clients, et le même serveur sur votre machine, sont dans [`packages/mcp`](packages/mcp/README.md). Sans serveur, trois fichiers suffisent :

- [`llms.txt`](llms.txt) : l'index, une ligne par pièce. [`llms-full.txt`](llms-full.txt) : les fiches complètes.
- [`registry/index.json`](registry/index.json) : la liste pour un programme. Code, props, types, exemple et prompt sont dans `registry/r/<nom>.json`.
- [`craft/tokens.css`](craft/tokens.css) : toutes les variables. À lire avant d'adapter un style.

## Prendre une pièce

Chaque pièce a sa page, avec ses réglages. Ce que vous copiez porte les réglages affichés.

![La page d'une pièce : elle tourne, à côté de ses réglages, sous les deux boutons de copie](docs/images/studio.webp)

1. **Copy Code** : un seul fichier TSX (ou CSS), sans autre dépendance que React et Tailwind CSS v4.
2. **Copy Prompt** : le même fichier, avec les props, les réglages choisis et les consignes pour votre agent.
3. **La CLI shadcn**, pour partager les mêmes variables entre plusieurs pièces, ou installer un kit entier avec ses composants :

<!-- installer -->
```bash
npx shadcn@latest add HediBannour/sillage-research/border-beam
```
<!-- /installer -->

`sillage-shadcn` donne à toutes les pièces les couleurs de votre projet. `en/border-beam` installe la version anglaise, textes et commentaires compris. Le reste est dans le guide [Installer une pièce](docs/guides/installer.md).

Un site SaaS se prend de la même façon, sous le nom `saas-estacade` par exemple, et une page entière aussi : `page-watch-atelier`. Ils demandent leurs polices ; une page, Three.js en plus quand sa scène est en volume.

Trois de ces sites sont aussi des modèles, chacun dans son dépôt, avec ses textes dans un fichier et ses couleurs dans un autre, en anglais : [page de présentation d'un SaaS](https://github.com/HediBannour/saas-landing-page-template), [site d'un produit d'IA](https://github.com/HediBannour/ai-website-template) et [site d'un outil pour développeurs](https://github.com/HediBannour/developer-tool-website-template).

## Le catalogue

[![Les cent sites SaaS du catalogue, côte à côte](apps/showcase/public/renders/wall-saas.webp)](packages/saas-sites/README.md)

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/pieces-still.webp">
  <img src="docs/images/pieces.webp" alt="Neuf pièces du catalogue, en marche">
</picture>

<!-- catalogue -->
| Famille | Pièces | Ce qu'on y trouve |
|---|---|---|
| [100 SaaS Sites](packages/saas-sites/README.md) | 100 | Cent sites d'éditeurs de logiciels, du hero au pied de page. Chacun part d'une référence du métier, et dit ce qu'il en a retenu. |
| [Futuristic Pages](packages/pages/README.md) | 24 | Des pages web entières, chacune avec sa niche et sa direction artistique. À parcourir en plein écran, à copier en un fichier. |
| [Web Sections](packages/ui/sections/README.md) | 14 | Des morceaux de page entiers, qui répondent au défilement, au survol et au doigt. Et de quoi montrer des projets. |
| [CTA Gallery](packages/ui/cta/README.md) | 6 | Des appels à l'action, du premier écran au bas de page. Chacun dit pourquoi il aide à décider, et ce qu'il ne faut pas lui faire dire. |
| [Effects & 3D Shaders](packages/ui/effects/README.md) | 32 | Lumière, matière et volume, calculés à l'écran. Chaque effet se met en pause hors champ. |
| [Agent UI](packages/ui/agent-ui/README.md) | 28 | Ce qu'un agent fait, ce qu'il demande, et d'où il tient ce qu'il dit. |
| [Charts & Data](packages/ui/charts/README.md) | 22 | Des chiffres lisibles sur fond noir, sans bibliothèque de graphiques. |
| [Interactions & Primitives](packages/ui/interactions/README.md) | 53 | Les gestes de tous les jours, au doigt, à la souris et au clavier. |
| [Transitions CSS](craft/transitions/README.md) | 33 | Du CSS seul, un fichier par transition. Chacune répond à une question que l'écran se pose. |
| [UI/UX Demos](packages/demos/README.md) | 30 | Des gestes d'interface à essayer, chacun avec ce qui le rend bon et ce qui le rendrait mauvais. |
| [SaaS Kits](packages/saas-kits/README.md) | 7 | Des applications complètes, montées avec les composants du dépôt. À lancer, puis à remplir. |
| [Motion & Render Engines](packages/motion-hub/README.md) | 14 | Les moteurs open source qui valent le détour, leurs recettes, et quand ne pas les prendre. |
| [Skills](skills/README.md) | 84 | Des méthodes de travail pour agents, chacune avec ses cas d'évaluation. |

<details>
<summary>Toutes les pièces, par nom</summary>

**100 SaaS Sites**

- Outils de développement et cloud : Estacade, Rabot, Citerne, Aiguillage, Moraine, Embarcadère, Gousset, Margelle, Guichet, Pli
- IA, agents et modèles : Scrupule, Oriel, Affluent, Rature, Ébauche, Fourneau, Herbier, Timbre, Travelling, Chaînon
- Design, création et prototypage : Calque, Enseigne, Parpaing, Volute, Pantin, Marbre, Estrade, Dépliant, Loupe, Aparté
- Productivité, documents et agenda : Classeur, Palan, Vélin, Rhizome, Estafette, Semainier, Quantième, Sténo, Trêve, Belvédère
- Finance, banque et dépenses : Péage, Serein, Économat, Escarcelle, Octroi, Comptoir, Trousseau, Souche, Cordon, Grand livre
- Vente, relation client et croissance : Entregent, Glaise, Bouture, Tamis, Perron, Répit, Capharnaüm, Ficelle, Créneau, Ritournelle
- Données, mesure et outils internes : Estran, Loupiote, Servante, Palimpseste, Raffinerie, Névé, Pinson, Greffier, Accroc, Vigie
- Automatisation, sans code et opérations : Ricochet, Manège, Épissure, Casier, Fascicule, Façade, Pointage, Tête-à-tête, Veilleuse, Reprise
- Collaboration, audio et vidéo : Palabre, Chahut, Ciseaux, Cabine, Fresque, Esquisse, Crayonne, Pas perdus, Sourdine, Florilège
- Commerce, création et marques : Devanture, Obole, Franc-port, Vide-grenier, Gazette, Feuillet, Essaim, Mécénat, Tandem, Perchoir

**Futuristic Pages**

- Tech et IA : AI Lab Frontier, Autonomous Agent OS, Developer Cloud Edge, Spatial IDE, Neural Audio Engine
- Objets : Optical AR Headset, Mechanical Watch Atelier, Titanium Drone Launch, Modular Synth Instrument
- Création : 3D Motion Studio, Monograph Architecture Firm, Digital Fashion House, Night Exhibition
- Finance, santé et mobilité : Orbital Aerospace Mission, Electric Hypercar Configurator, Private Quant Fund, Biotech Precision Lab
- Commerce et culture : Next-Gen Design Tool, Spatial Marketplace, Editorial Music Label, Climate Telemetry Observatory
- Récits : Scroll-Scrubbed Product Teardown, Interactive Shader Playground, Data Journalism Documentary

**Web Sections**

- Au défilement : `ChapterStack`, `CurtainReveal`, `ExplodedView`, `ReadingLight`, `SidewaysTrack`, `ZoomThrough`
- Au survol et au doigt : `DepthHero`, `ExpandingPanels`, `ProjectDeck`, `XrayLens`
- Showreels et projets : `ProjectIndex`, `ReelPlayer`, `ReelWall`, `ScreenShowcase`

**CTA Gallery**

- Dans la page : `DownloadCta`, `SplitCta`, `StickyCta`, `UnfoldCta`
- Au moment de s'engager : `TrialCta`, `WaitlistTicket`

**Effects & 3D Shaders**

- Lumière et matière : `AuroraRibbonShader`, `BorderBeam`, `BrushedMetal`, `DitherImage`, `HoloCardTilt`, `LiquidChromeSphere`, `LiquidGooey`, `ModelStage`, `OpticalGlassPrism`
- Grain et dégradés : `DitherGradient`, `FlutedGlass`, `GrainVeil`, `MeshGradient`, `SilkFolds`, `WindowLight`
- Fonds et champs : `ContourField`, `KineticDotMatrix`, `MagneticFieldLines`, `ReliefGlobe`, `SignalGrid`
- Agents et voix : `BotAvatars`, `OrbitalRings`, `ThinkingOrb`, `VoiceGlow`, `VoiceSonar`
- Images et passages : `MosaicReveal`, `PixelNoiseDissolve`, `WaveTransition`
- Texte et chiffres : `ParticleText`, `RollingNumber`, `WeightWave`, `WordMorph`

**Agent UI**

- Parler avec l'agent : `AgentComposer`, `AnswerFeedback`, `CodeBlock`, `MessageThread`, `ModelPicker`, `PromptSuggestions`, `StreamingCitation`, `StreamingMarkdown`, `VoiceComposer`
- Voir ce qu'il fait : `AgentFlow`, `AgentTree`, `CallPlayer`, `HandoffTimeline`, `LogStream`, `ReasoningSteps`, `TerminalSession`, `ToolCallCard`, `TraceWaterfall`
- Garder la main : `AgentInbox`, `ApprovalCard`, `ConnectorList`, `ContextWindowMeter`, `DiffReview`, `MemoryList`, `PlanCard`, `QuestionCard`, `RunBudget`, `RunCompare`

**Charts & Data**

- Comparer et répartir : `BarChart`, `DeltaBarChart`, `FunnelChart`, `RadarChart`, `SankeyChart`, `ScatterChart`, `ShareBar`, `SkillBenchmarkChart`, `SpreadChart`, `StackedBarChart`
- Suivre dans le temps : `ActivityHeatmap`, `AreaChart`, `CohortRetentionChart`, `ForecastChart`, `LineChart`, `SparklineMetric`, `UptimeStrip`
- Faire le point : `BulletChart`, `DataGrid`, `GaugeMeter`, `LiveGlobe`, `StatStrip`

**Interactions & Primitives**

- Remplir un champ : `CalendarPicker`, `ColorPicker`, `ComboBox`, `ImageCropper`, `InlineEdit`, `MagneticDropzone`, `NumberStepper`, `OtpInput`, `TagTokenInput`, `TextField`
- Choisir et régler : `ChoiceCards`, `ChoiceList`, `FilterChips`, `FluidSegmentedControl`, `PickerCarousel`, `SnapRangeSlider`, `ToggleSwitch`
- S'orienter : `CommandPalette`, `FileTree`, `MorphingBreadcrumb`, `MorphingTabs`, `PageNav`, `PillNav`, `SplitView`
- Ouvrir et refermer : `ActionMenu`, `ExpandingCard`, `FluidAccordion`, `HintTooltip`, `MediaLightbox`, `ModalDialog`, `SheetDrawer`
- Dire ce qui se passe : `CopyAgentPromptButton`, `NoticeBanner`, `PresenceStack`, `SkeletonReveal`, `StateButton`, `ToastStack`, `UndoBar`
- Accueillir : `ConsentBanner`, `EmptyState`, `SetupChecklist`, `SignIn`
- Ranger et trier : `KanbanBoard`, `MarqueeSelect`, `ReorderList`, `SwipeRow`
- Montrer et convaincre : `BeforeAfter`, `BentoGrid`, `InteractiveCard`, `PricingSwitcher`, `QuoteTicker`, `ScrollStory`, `ThemeSwitcher`

**Transitions CSS**

- Entrées : `blur-focus`, `clip-reveal`, `dialog-lift`, `fade-rise`, `popover-origin`, `row-insert`, `skeleton-pulse`, `text-stagger-line`
- Sorties : `curtain-slide`, `grain-fade`, `sheet-recede`, `skeleton-resolve`, `toast-glide`
- Changements d'état : `accordion-unfold`, `digit-roll`, `icon-morph`, `icon-swap`, `indicator-stretch`, `label-swap`, `mask-wipe`, `reorder-flip`
- Survol : `avatar-spread`, `button-shimmer`, `image-zoom-in`, `magnetic-hover`, `underline-glide`
- Défilement : `parallax-depth`, `scroll-progress`, `sticky-reveal`
- Gestes : `badge-pop`, `check-draw`, `error-nudge`, `scale-settle`

**UI/UX Demos**

- Navigation et transitions ancrées : Fluid Pill Nav, Spring Sheet Drawer, Contextual Command Bar, Morphing Breadcrumb, Split-View Resizable, Shared-Element Card Expand
- Sélection et saisie tactile : Personality Picker Carousel, Snap Range Slider, Paste-Aware OTP Input, Magnetic Filter Chips, Smart Tag Token Input, Live Theme & Preset Switcher
- Interfaces IA et agents : Streaming Citations Drawer, Human-in-the-Loop Approval Gate, Collapsible Trace Waterfall, Live Voice Glow Composer, Progressive Reasoning Steps, Thinking Orb State Indicator
- Feedback, états et micro-confiance : 4-State Action Button, Swipeable Toast Stack, Zero-Shift Skeleton Reveal, Inline Undo Confirmation, Magnetic File Dropzone, Live Sync & Presence Badge
- Data, média et narration : Before / After Proof Toggle, Mosaic Image Reveal, Continuous Media Lightbox, Specular Tilt Card, Interactive Cohort Heatmap, Scroll-Scrubbing Story Section

**SaaS Kits**

- AI Agent Control Room, Analytics & Metrics SaaS, Collaborative Workspace, Developer / API Platform, Futuristic Launch Landing, Workspace Settings, Customer Onboarding

**Motion & Render Engines**

- Interface et interpolation : Motion, Anime.js, Ola, Shifty, TweenJS
- Canvas, vecteurs et 3D : Konva, Two.js, Lume, Lottie Web
- Vidéo et export : Motion Canvas, Remotion, Manim, gifenc
- Agent UI : affectui

**Skills**

- Design et motion : `accessible-journey-check`, `blender-to-web-asset`, `constrained-palette`, `dense-screen-hierarchy`, `empty-and-error-states`, `form-completion-audit`, `interface-from-subject`, `motion-audit`, `motion-tool-choice`, `shader-in-product`, `token-rescue`
- Vidéo et rendu : `caption-timing`, `loop-export-weight`, `manim-system-diagram`, `motion-canvas-explainer`, `product-demo-capture`, `remotion-composition`, `video-scene-plan`
- Développement : `agent-eval-set`, `agent-tool-contract`, `approval-gate-design`, `context-budget-plan`, `dependency-adoption-check`, `diff-risk-review`, `flaky-test-hunt`, `incident-first-hour`, `incident-review`, `security-boundary-review`, `slow-page-diagnosis`, `zero-downtime-migration`
- Marketing : `ad-angle-matrix`, `campaign-postmortem`, `customer-story-interview`, `email-sequence-audit`, `landing-proof-page`, `launch-sequence`, `positioning-by-alternatives`, `search-indexing-audit`, `search-intent-brief`
- Produit : `cohort-retention-read`, `decision-spec`, `experiment-readout`, `feedback-synthesis`, `metric-contract`, `onboarding-first-value`, `scope-cut`, `switch-interview`, `usability-test-script`
- Ventes : `discovery-call-plan`, `first-contact-message`, `negotiation-trade-plan`, `objection-diagnosis`, `pipeline-truth`, `proposal-one-page`, `renewal-risk-review`, `sales-to-cs-handoff`
- Données et finance : `cash-runway-forecast`, `chart-form-choice`, `invoice-chase`, `pricing-change`, `query-result-audit`
- Opérations : `automation-candidate-pick`, `handover-note`, `meeting-to-decisions`, `process-runbook`, `vendor-renewal-review`, `weekly-status-from-evidence`
- Ressources humaines : `difficult-feedback-prep`, `employee-offboarding`, `first-30-days-plan`, `structured-hiring-loop`, `yearly-review-prep`
- Juridique : `contract-first-read`, `cookie-consent-audit`, `data-breach-first-day`, `data-subject-request`, `dpa-review`, `terms-change-notice`
- Support : `bug-report-from-customer`, `help-article-from-tickets`, `incident-status-message`, `public-review-reply`, `refund-decision`, `ticket-triage`

</details>
<!-- /catalogue -->

<!-- mesure -->
31 skills sur 84 ont été mesurés, sans et avec, sur les mêmes demandes : 358 critères satisfaits sur 525 sans, 501 avec. La méthode, les ratés et les limites sont dans [`bench/`](bench/README.md). Les autres ont une procédure et des cas d'essai, pas encore de résultat.
<!-- /mesure -->

## Ce que chaque pièce garantit

- React 19, TypeScript strict. Un composant n'a aucune autre dépendance ; seul `ModelStage` demande Three.js.
- Clavier, focus visible et textes pour lecteurs d'écran.
- Lecture de droite à gauche, et 320 px de large.
- Fond noir par défaut, fond clair disponible.
- Mouvement réduit respecté, avec une image fixe à la place des effets.
- Aucun calcul hors de l'écran, densité de pixels plafonnée à 2.

Navigateurs visés : Chrome et Edge 123, Firefox 128, Safari 17.5, ou plus récents. Sur Firefox 128, ce qui s'ouvre apparaît d'un coup : l'entrée animée demande la version 129. Ce qu'une pièce emploie de plus récent est écrit sur sa fiche, avec ce que l'on voit sans.

Pas encore essayé : un vrai iPhone, un vrai lecteur d'écran, et Windows pour travailler sur le dépôt.

## Lancer le site chez soi

```bash
pnpm install
pnpm dev
```

Il s'ouvre sur <http://localhost:4173>. Il faut Node 22.18 ou plus récent, et pnpm.

## Dans le dépôt

```
packages/ui/          les composants, un fichier chacun, rangés par famille
packages/saas-sites/  cent sites SaaS, du hero au pied de page, et les briques qu'ils partagent
packages/pages/       les pages web entières, une niche et une direction artistique chacune
packages/demos/       des gestes expliqués : pourquoi ils marchent, quand les éviter
packages/saas-kits/   des applications de départ, montées avec ces composants
packages/motion-hub/  des moteurs d'animation, avec des recettes qui se lancent
packages/mcp/         le serveur MCP : celui du site, et le même sur votre machine
packages/telemetry/   le compteur de visiteurs, à brancher si vous le voulez
plugins/sillage/      le plugin pour Claude Code et Codex : le serveur, et un skill
craft/                variables de style, règles de mouvement, transitions CSS
skills/               un dossier par skill : SKILL.md et eval.json
en/                   l'anglais du site, des fiches et des skills
registry/             manifeste généré, compatible avec la CLI shadcn
apps/showcase/        le site
bench/                essais des skills, réponses complètes comprises
scripts/              générateur du catalogue et contrôles
docs/                 guides, et le journal des décisions
```

## Contribuer, publier

- [CONTRIBUTING.fr.md](CONTRIBUTING.fr.md) explique comment ajouter une pièce ou un skill, et ce qui fait rejeter une proposition.
- [Publier votre copie](docs/guides/publier.md) : l'adresse du dépôt, le site sur un hébergement gratuit, les réglages de GitHub.
- Le dépôt : [GitHub](https://github.com/HediBannour/sillage-research) <!-- depot -->
- Une question, une idée : [hello@sillageresearch.com](mailto:hello@sillageresearch.com), ou [@BannourHedi](https://x.com/BannourHedi) sur X.

## Du même auteur

- [Movepedia](https://github.com/HediBannour/movepedia) : 2 000 exercices en 3D, libres, à mettre dans votre application.
- [CloneLab](https://github.com/HediBannour/clonelab) : un fichier HAR en entrée ; une spécification OpenAPI, un client typé et un serveur d'essai en sortie.

## Inspirations

[libraries.dev](https://libraries.dev), [transitions.dev](https://transitions.dev), [AffectUI](https://affectui.com), [Kobra](https://kobra.systems), [Evil Charts](https://evilcharts.com), [Board UI](https://boardui.com), [Bencho](https://bencho.dev), [beUI](https://beui.dev) et [uiarc](https://uiarc.dev) ont donné envie de faire ce projet. Aucun code, texte ni image n'en a été repris.

Chaque site SaaS part d'un site connu de son métier, cité et lié sur sa page. Il en retient trois principes, et rien d'autre : ni code, ni texte, ni logo, ni image. Les noms, les clients, les prix et les avis y sont inventés. Les marques citées appartiennent à leurs propriétaires, sans lien avec ce projet.

## Licence

[MIT](LICENSE). Utilisez, modifiez, vendez ce que vous en faites.

Ce qui vient d'ailleurs est listé dans [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md). Deux moteurs présentés demandent une lecture avant usage : Remotion, payant au-delà de trois salariés, et Lume, qui amène un paquet sous LGPL.
