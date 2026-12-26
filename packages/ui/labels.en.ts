/**
 * Les textes anglais des composants, pièce par pièce. scripts/build-catalog.mjs les met à la place des français
 * dans la version anglaise de chaque fiche (registry/r/en) et dans le code que copie le site.
 *
 * Chaque objet reprend, dans le même ordre, le LABELS de son composant. « Full » fait échouer le typage si un texte manque.
 * Dans une application en deux langues : <AgentComposer labels={EN["agent-composer"]} locale="en-US" />.
 */
import type { AgentComposerProps } from "./agent-ui/agent-composer";
import type { AgentFlowProps } from "./agent-ui/agent-flow";
import type { AgentInboxProps } from "./agent-ui/agent-inbox";
import type { AgentTreeProps } from "./agent-ui/agent-tree";
import type { AnswerFeedbackProps } from "./agent-ui/answer-feedback";
import type { ApprovalCardProps } from "./agent-ui/approval-card";
import type { CallPlayerProps } from "./agent-ui/call-player";
import type { CodeBlockProps } from "./agent-ui/code-block";
import type { ConnectorListProps } from "./agent-ui/connector-list";
import type { ContextWindowMeterProps } from "./agent-ui/context-window-meter";
import type { DiffReviewProps } from "./agent-ui/diff-review";
import type { HandoffTimelineProps } from "./agent-ui/handoff-timeline";
import type { LogStreamProps } from "./agent-ui/log-stream";
import type { MemoryListProps } from "./agent-ui/memory-list";
import type { MessageThreadProps } from "./agent-ui/message-thread";
import type { ModelPickerProps } from "./agent-ui/model-picker";
import type { PlanCardProps } from "./agent-ui/plan-card";
import type { PromptSuggestionsProps } from "./agent-ui/prompt-suggestions";
import type { QuestionCardProps } from "./agent-ui/question-card";
import type { ReasoningStepsProps } from "./agent-ui/reasoning-steps";
import type { RunBudgetProps } from "./agent-ui/run-budget";
import type { RunCompareProps } from "./agent-ui/run-compare";
import type { StreamingCitationProps } from "./agent-ui/streaming-citation";
import type { StreamingMarkdownProps } from "./agent-ui/streaming-markdown";
import type { TerminalSessionProps } from "./agent-ui/terminal-session";
import type { ToolCallCardProps } from "./agent-ui/tool-call-card";
import type { TraceWaterfallProps } from "./agent-ui/trace-waterfall";
import type { VoiceComposerProps } from "./agent-ui/voice-composer";
import type { ActivityHeatmapProps } from "./charts/activity-heatmap";
import type { AreaChartProps } from "./charts/area-chart";
import type { BarChartProps } from "./charts/bar-chart";
import type { BulletChartProps } from "./charts/bullet-chart";
import type { CohortRetentionChartProps } from "./charts/cohort-retention-chart";
import type { DataGridProps } from "./charts/data-grid";
import type { DeltaBarChartProps } from "./charts/delta-bar-chart";
import type { ForecastChartProps } from "./charts/forecast-chart";
import type { FunnelChartProps } from "./charts/funnel-chart";
import type { GaugeMeterProps } from "./charts/gauge-meter";
import type { LineChartProps } from "./charts/line-chart";
import type { RadarChartProps } from "./charts/radar-chart";
import type { SankeyChartProps } from "./charts/sankey-chart";
import type { ScatterChartProps } from "./charts/scatter-chart";
import type { ShareBarProps } from "./charts/share-bar";
import type { SkillBenchmarkChartProps } from "./charts/skill-benchmark-chart";
import type { SparklineMetricProps } from "./charts/sparkline-metric";
import type { SpreadChartProps } from "./charts/spread-chart";
import type { StackedBarChartProps } from "./charts/stacked-bar-chart";
import type { StatStripProps } from "./charts/stat-strip";
import type { UptimeStripProps } from "./charts/uptime-strip";
import type { BotAvatarsProps } from "./effects/bot-avatars";
import type { MagneticFieldLinesProps } from "./effects/magnetic-field-lines";
import type { ModelStageProps } from "./effects/model-stage";
import type { MosaicRevealProps } from "./effects/mosaic-reveal";
import type { OrbitalRingsProps } from "./effects/orbital-rings";
import type { ThinkingOrbProps } from "./effects/thinking-orb";
import type { VoiceSonarProps } from "./effects/voice-sonar";
import type { BeforeAfterProps } from "./interactions/before-after";
import type { CalendarPickerProps } from "./interactions/calendar-picker";
import type { ChoiceListProps } from "./interactions/choice-list";
import type { ColorPickerProps } from "./interactions/color-picker";
import type { ComboBoxProps } from "./interactions/combo-box";
import type { CommandPaletteProps } from "./interactions/command-palette";
import type { ConsentBannerProps } from "./interactions/consent-banner";
import type { buildAgentPrompt, CopyAgentPromptButtonProps } from "./interactions/copy-agent-prompt-button";
import type { EmptyStateProps } from "./interactions/empty-state";
import type { ExpandingCardProps } from "./interactions/expanding-card";
import type { FilterChipsProps } from "./interactions/filter-chips";
import type { ImageCropperProps } from "./interactions/image-cropper";
import type { InlineEditProps } from "./interactions/inline-edit";
import type { InteractiveCardProps } from "./interactions/interactive-card";
import type { KanbanBoardProps } from "./interactions/kanban-board";
import type { MagneticDropzoneProps } from "./interactions/magnetic-dropzone";
import type { MarqueeSelectProps } from "./interactions/marquee-select";
import type { MediaLightboxProps } from "./interactions/media-lightbox";
import type { ModalDialogProps } from "./interactions/modal-dialog";
import type { MorphingBreadcrumbProps } from "./interactions/morphing-breadcrumb";
import type { NoticeBannerProps } from "./interactions/notice-banner";
import type { NumberStepperProps } from "./interactions/number-stepper";
import type { PageNavProps } from "./interactions/page-nav";
import type { PillNavProps } from "./interactions/pill-nav";
import type { PresenceStackProps } from "./interactions/presence-stack";
import type { PricingSwitcherProps } from "./interactions/pricing-switcher";
import type { QuoteTickerProps } from "./interactions/quote-ticker";
import type { ReorderListProps } from "./interactions/reorder-list";
import type { ScrollStoryProps } from "./interactions/scroll-story";
import type { SetupChecklistProps } from "./interactions/setup-checklist";
import type { SheetDrawerProps } from "./interactions/sheet-drawer";
import type { SignInProps } from "./interactions/sign-in";
import type { SkeletonRevealProps } from "./interactions/skeleton-reveal";
import type { SnapRangeSliderProps } from "./interactions/snap-range-slider";
import type { SplitViewProps } from "./interactions/split-view";
import type { StateButtonProps } from "./interactions/state-button";
import type { TagTokenInputProps } from "./interactions/tag-token-input";
import type { TextFieldProps } from "./interactions/text-field";
import type { ThemeSwitcherProps } from "./interactions/theme-switcher";
import type { ToastStackProps } from "./interactions/toast-stack";
import type { ToggleSwitchProps } from "./interactions/toggle-switch";
import type { UndoBarProps } from "./interactions/undo-bar";
import type { DownloadCtaProps } from "./cta/download-cta";
import type { StickyCtaProps } from "./cta/sticky-cta";
import type { TrialCtaProps } from "./cta/trial-cta";
import type { UnfoldCtaProps } from "./cta/unfold-cta";
import type { WaitlistTicketProps } from "./cta/waitlist-ticket";
import type { ProjectDeckProps } from "./sections/project-deck";
import type { ReelPlayerProps } from "./sections/reel-player";
import type { ReelWallProps } from "./sections/reel-wall";
import type { XrayLensProps } from "./sections/xray-lens";

/** Tous les textes d'une pièce, aucun facultatif. */
type Full<P extends { labels?: object }> = Required<NonNullable<P["labels"]>>;

export const EN = {
  // --- Effets -----------------------------------------------------------------
  "uptime-strip": {
    up: "Operational",
    slow: "Degraded",
    down: "Down",
    browse: (label: string) => `Browse the days: ${label}`,
    available: (share: string) => `${share} uptime`,
    quiet: "No downtime",
    stopped: (time: string) => `${time} down`,
    slowed: (time: string) => `${time} slow`,
    unknown: "Not measured",
    days: (count: number) => (count > 1 ? `${count} days` : "1 day"),
    left: (time: string, target: string) => `${time} left before dropping below ${target}`,
    broken: (time: string, target: string) => `${time} too many to keep ${target}`,
    empty: "No day measured.",
  } satisfies Full<UptimeStripProps>,
  "bot-avatars": {
    calm: "Available",
    listening: "Listening",
    thinking: "Thinking",
    speaking: "Responding",
    glad: "Done",
    puzzled: "Stuck",
    asleep: "Asleep",
  } satisfies Full<BotAvatarsProps>,
  "magnetic-field-lines": {
    field: "Magnetic field",
    pole: (name: string, charge: string) => `${name}, charge ${charge}. Arrow keys to move it.`,
  } satisfies Full<MagneticFieldLinesProps>,
  "model-stage": {
    steer: (label: string) => `${label}. Arrow keys to look around it.`,
    failed: "The 3D model could not be loaded. Check your connection.",
    unable: "This browser cannot show 3D.",
    retry: "Retry",
  } satisfies Full<ModelStageProps>,
  "mosaic-reveal": { failed: "Image unavailable" } satisfies Full<MosaicRevealProps>,
  "orbital-rings": { waiting: "waiting", running: "running", done: "done", error: "failed" } satisfies Full<OrbitalRingsProps>,
  "thinking-orb": {
    idle: "Waiting",
    listening: "Listening",
    thinking: "Thinking",
    responding: "Responding",
    done: "Done",
    error: "Interrupted",
  } satisfies Full<ThinkingOrbProps>,
  "voice-sonar": { idle: "Microphone off", listening: "Listening", thinking: "Thinking", speaking: "Speaking" } satisfies Full<VoiceSonarProps>,

  // --- Interfaces d'agents ----------------------------------------------------
  "agent-composer": {
    field: "Message the agent",
    send: "Send",
    queue: "Queue",
    stop: "Stop the agent",
    attach: "Attach",
    remove: "Remove",
    waiting: "Queued",
    sources: "Attach a source",
    none: "Nothing goes by that name.",
    found: (count: number) => (count > 1 ? `${count} suggestions` : `${count} suggestion`),
    mode: "What the agent can do",
    room: (used: string, budget: string) => `${used} of ${budget} tokens`,
    over: "The context is larger than the model’s memory. Remove an attachment.",
    failed: "The message was not sent. It is back in the field.",
  } satisfies Full<AgentComposerProps>,
  "agent-flow": {
    waiting: "Waiting",
    working: "Working",
    blocked: "Blocked",
    done: "Done",
    failed: "Failed",
    skipped: "Skipped",
    progress: (done: number, total: number) => `${done} of ${total} done`,
    from: (names: string) => `Receives from ${names}`,
    to: (names: string) => `Passes on to ${names}`,
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    follow: "Follow the work",
    empty: "No steps yet. The diagram appears as soon as the work is split up.",
  } satisfies Full<AgentFlowProps>,
  "agent-inbox": {
    title: "Messages from agents",
    question: "question",
    approval: "needs approval",
    failed: "failed",
    done: "done",
    blocked: (count: number) => (count > 1 ? `${count} agents are waiting for you` : `${count} agent is waiting for you`),
    nobody: "No one is waiting",
    count: (count: number) => (count > 1 ? `${count} messages` : `${count} message`),
    archive: "Archive",
  } satisfies Full<AgentInboxProps>,
  "agent-tree": {
    waiting: "Waiting",
    working: "Working",
    blocked: "Blocked",
    done: "Done",
    failed: "Failed",
    /** Summary of a branch that is folded or running. */
    progress: (done: number, total: number) => `${done} of ${total} done`,
    attention: (count: number) => (count === 1 ? "1 agent is waiting for you" : `${count} agents are waiting for you`),
    show: "Show",
  } satisfies Full<AgentTreeProps>,
  "answer-feedback": {
    label: "Your feedback on this answer",
    up: "Helpful",
    down: "Needs work",
    why: "What was missing? (optional)",
    more: "Say why",
    detail: "Anything else to add",
    send: "Send",
    close: "Close",
    thanks: "Thanks, noted.",
    removed: "Feedback removed.",
    failed: "Your feedback was not sent. You can try again.",
  } satisfies Full<AnswerFeedbackProps>,
  "approval-card": {
    asks: "asks for your approval",
    approve: "Approve",
    hold: "Hold to approve",
    confirm: "Press again to confirm",
    session: "Approve for this session",
    deny: "Deny",
    irreversible: "This action cannot be undone.",
    reason: "What should it do instead? (optional)",
    sendDeny: "Deny and send",
    cancel: "Cancel",
    approved: "Approved",
    denied: "Denied",
    expired: "Request expired, nothing was run",
    sending: "Answer sent to the agent…",
    failed: "Your answer did not get through. Nothing was run, you can try again.",
  } satisfies Full<ApprovalCardProps>,
  "call-player": {
    play: "Play",
    pause: "Pause",
    track: "Seek through the call",
    speed: (rate: string) => `Speed ${rate}`,
    skip: "Skip silences",
    waited: (seconds: string) => `${seconds} s wait`,
    from: (time: string) => `Play from ${time}`,
    transcript: "Transcript",
    failed: "The recording will not load. You can still read the transcript.",
    now: "Back to the current line",
  } satisfies Full<CallPlayerProps>,
  "code-block": {
    code: "Code",
    copy: "Copy",
    copyLines: (count: number) => (count > 1 ? `Copy ${count} lines` : "Copy the line"),
    copied: "Copied",
    failed: "Copy blocked. The code is selected: press Ctrl + C or Cmd + C.",
    wrap: "Wrap lines",
    more: (count: number) => (count > 1 ? `Show ${count} more lines` : "Show 1 more line"),
    less: "Collapse",
    picked: (from: number, to: number) => (from === to ? `Line ${from} selected` : `Lines ${from} to ${to} selected`),
    hint: "Shift and the up or down arrow select lines.",
  } satisfies Full<CodeBlockProps>,
  "connector-list": {
    on: (n: number) => `${n} connected`,
    expiredCount: (n: number) => `${n} to reconnect`,
    connect: "Connect",
    again: "Reconnect",
    leave: "Disconnect",
    access: "What the agent can do there",
    read: "Read",
    write: "Read and write",
    used: (when: string) => `used ${when}`,
    expired: "Access has expired: the agent can no longer read anything there.",
    widen: (name: string) => `The agent will be able to create and edit in ${name}, without checking with you.`,
    allow: "Allow",
    stay: "Stay read-only",
    stops: (list: string, _n: number) => `${list} will stop.`,
    keep: "Keep",
    waiting: (name: string) => `${name}: in progress…`,
    failed: "Nothing changed: the service did not answer.",
  } satisfies Full<ConnectorListProps>,
  "context-window-meter": {
    title: "Agent memory",
    used: (budget: string) => `of ${budget} tokens`,
    left: (tokens: string) => `${tokens} left before the summary`,
    soon: "Summary with the next message",
    full: (percent: string) => `${percent} of the memory in use`,
    remove: "Remove",
    compact: "Summarize now",
  } satisfies Full<ContextWindowMeterProps>,
  "diff-review": {
    title: (file: string) => `Changes in ${file}`,
    left: (count: number) => `${count} to review`,
    result: (kept: number, count: number) => `${kept} of ${count} kept`,
    keep: "Keep",
    drop: "Drop",
    /** Keyboard keys, one letter each. */
    keepKey: "k",
    dropKey: "d",
    kept: "kept",
    dropped: "dropped",
    lines: "Lines",
    added: "added",
    removed: "removed",
    apply: "Apply",
    applySome: (count: number) => (count > 1 ? `Apply the ${count} kept` : "Apply the change you kept"),
    others: (count: number) => (count > 1 ? `The ${count} others will not be applied.` : "One change is still to be reviewed."),
  } satisfies Full<DiffReviewProps>,
  "handoff-timeline": {
    title: "Handoffs",
    starts: (who: string, when: string) => `${who} starts at ${when}`,
    passes: (from: string, to: string, when: string) => `${from} hands over to ${to} at ${when}`,
    carried: (what: string) => `Passed on: ${what}`,
  } satisfies Full<HandoffTimelineProps>,
  "log-stream": {
    filter: "Filter",
    filterWhat: "Filter the log",
    warns: "Warnings",
    errors: (count: number) => (count ? `Errors, ${count}` : "Errors"),
    warn: "warning",
    error: "error",
    none: "No line matches.",
    waiting: "Waiting for the first line.",
    missed: (count: number) => (count > 1 ? `${count} new lines` : `${count} new line`),
    resume: "Back to live",
  } satisfies Full<LogStreamProps>,
  "memory-list": {
    learn: "Remember new things",
    paused: "Paused: nothing new is remembered. What is written here is still used.",
    guessed: "Inferred, never stated",
    right: "That’s right",
    wrong: "That’s wrong",
    edit: "Correct",
    forget: "Forget",
    field: "The remembered sentence",
    save: "Save",
    cancel: "Cancel",
    forgotten: "Forgotten",
    restore: "Put back",
    busy: "One moment…",
    failed: "Nothing changed. You can try again.",
    still: "It could not be erased. It is still remembered.",
    empty: "Nothing is remembered yet.",
  } satisfies Full<MemoryListProps>,
  "message-thread": {
    you: "You",
    agent: "Agent",
    thinking: "Thinking…",
    sending: "Sending…",
    stopped: "Response stopped",
    failed: "The response was cut off.",
    unsent: "This message was not sent.",
    copy: "Copy",
    copied: "Copied",
    refused: "Copy blocked",
    retry: "Try again",
    resend: "Send again",
    edit: "Edit",
    editing: "Edit the message",
    rewrite: "Everything after it will be rewritten.",
    send: "Send",
    cancel: "Cancel",
    notSaved: "Your edit was not sent. Your text is still here.",
    end: "Go to the end",
    follow: "Follow the response",
    answered: (text: string) => `Response: ${text}`,
  } satisfies Full<MessageThreadProps>,
  "model-picker": {
    depth: "Reasoning",
    speed: "Speed",
    outOf: (value: number) => `${value} out of 5`,
    under: (smallest: string) => `under ${smallest}`,
    more: (times: string) => `${times} times the cost`,
    less: (times: string) => `${times} times cheaper`,
    here: "this request",
    empty: "No model available right now.",
  } satisfies Full<ModelPickerProps>,
  "plan-card": {
    start: "Run the plan",
    resume: "Resume",
    pause: "Pause",
    approval: "Will ask for your approval",
    move: "Move the step",
    remove: "Remove the step",
    edit: "Edit the step",
    restore: "Restore the proposed plan",
    changed: "Plan edited by you",
    moved: (title: string, at: number, count: number) => `${title}, position ${at} of ${count}`,
    progress: (done: number, count: number) => `${done} of ${count}`,
    empty: "No steps left. Restore the plan, or ask for another one.",
    states: { todo: "to do", doing: "in progress", done: "done", skipped: "skipped", failed: "failed" },
  } satisfies Full<PlanCardProps>,
  "prompt-suggestions": {
    more: "Other ideas",
    fresh: (n: number) => (n > 1 ? `${n} other ideas` : "One other idea"),
    blank: "to fill in",
    loading: "Ideas on their way",
  } satisfies Full<PromptSuggestionsProps>,
  "question-card": {
    asks: (agent: string, count: number) => (count > 1 ? `${agent} has ${count} questions before going on` : `${agent} has a question before going on`),
    place: (at: number, of: number) => `${at} of ${of}`,
    suggested: "its choice",
    many: "Pick as many as you like.",
    own: "Another answer",
    write: "Your answer",
    back: "Back",
    next: "Continue",
    send: "Send",
    defer: "Let the agent choose",
    missing: "Pick an answer, or write your own.",
    sending: "Answer sent to the agent…",
    failed: "Your answer did not get through. It is still here, you can try again.",
    answered: "You answered",
    deferred: (agent: string) => `You let ${agent} choose`,
  } satisfies Full<QuestionCardProps>,
  "reasoning-steps": {
    waiting: "Reading the request",
    done: (duration: string) => `Thought for ${duration}`,
    count: (n: number) => (n > 1 ? `${n} steps` : `${n} step`),
  } satisfies Full<ReasoningStepsProps>,
  "run-budget": {
    limits: "Run limits",
    of: (max: string) => `of ${max}`,
    expected: (value: string) => `${value} expected by the end`,
    beyond: (value: string) => `${value} expected, over the limit`,
    reached: "Limit reached",
    raise: "Raise",
    /** Rest of the button, for screen readers. */
    raiseWhat: (label: string) => `the ${label.toLowerCase()} limit`,
  } satisfies Full<RunBudgetProps>,
  "run-compare": {
    title: "Two runs compared",
    first: "Answer A",
    second: "Answer B",
    pick: "Pick this one",
    picked: "Picked",
    measures: "Measurements of both runs",
    measure: "Measurement",
    better: "better",
  } satisfies Full<RunCompareProps>,
  "streaming-citation": {
    sources: "Sources",
    source: "Source",
    pending: "Checking the source",
    unsourced: "Sentence without a source",
    writing: "Writing the answer",
    noSource: "No source cited. Check it before you rely on it.",
  } satisfies Full<StreamingCitationProps>,
  "streaming-markdown": {
    code: "Code",
    copy: "Copy",
    copied: "Copied",
    failed: "Copy blocked",
    table: "Table",
    done: "Done",
    todo: "To do",
    image: (alt: string) => (alt ? `Image: ${alt}` : "Image"),
  } satisfies Full<StreamingMarkdownProps>,
  "terminal-session": {
    earlier: (count: number) => (count > 1 ? `${count} lines above` : "1 line above"),
    fold: "Collapse",
    running: "Running",
    succeeded: "Succeeded",
    failed: (code: number) => `Exit code ${code}`,
    silent: "No output.",
    copy: "Copy the command and its output",
    copied: "Copied",
    refused: "Copy blocked",
    stop: "Stop",
    prompt: "Command to run",
    empty: "No command yet.",
    end: "Go to the end",
    ended: (command: string, code: number) => `${command}: ${code === 0 ? "succeeded" : `failed, exit code ${code}`}`,
  } satisfies Full<TerminalSessionProps>,
  "tool-call-card": {
    queued: "Queued",
    running: "Running",
    success: "Succeeded",
    error: "Failed",
    args: "Arguments",
    result: "Result",
    noArgs: "No arguments",
    noResult: "No result yet",
    retry: "Run again",
    more: (count: number) => ` and ${count} more`,
    absent: "undefined",
  } satisfies Full<ToolCallCardProps>,
  "trace-waterfall": {
    title: "Trace",
    model: "Model",
    tool: "Tool",
    human: "Human",
    wait: "Wait",
    critical: "Critical path",
    running: "running",
    failed: "failed",
    empty: "No steps recorded. The trace fills up from the agent’s first call.",
    startsAt: "starts at",
  } satisfies Full<TraceWaterfallProps>,
  "voice-composer": {
    field: "Message",
    placeholder: "Type or talk",
    speak: "Talk",
    send: "Send",
    cancel: "Discard",
    finish: "Finish",
    listening: "The microphone is on",
    simulated: "Simulated voice",
    writing: "Transcribing…",
    refused: "The browser blocked the microphone. You can type instead.",
    missing: "No microphone found. You can type instead.",
    unsent: "The message was not sent. It is back in the field.",
    keep: "Keep the recording",
    failed: "Transcription failed. The recording is attached.",
    play: "Listen again",
    pause: "Pause",
    remove: "Remove the recording",
  } satisfies Full<VoiceComposerProps>,

  // --- Graphiques -------------------------------------------------------------
  "activity-heatmap": {
    total: (count: string) => `${count} in total`,
    less: "Less",
    more: "More",
    empty: "No days recorded.",
  } satisfies Full<ActivityHeatmapProps>,
  "area-chart": {
    browse: (title: string) => `Browse the values: ${title}. Shift and the arrow keys select a range.`,
    sum: "in total",
    mean: "on average",
    whole: "over the whole period",
    between: (from: string, to: string) => `${from} to ${to}`,
    reset: "Show the whole period",
    empty: "No data for this period.",
  } satisfies Full<AreaChartProps>,
  "bar-chart": {
    browse: (title: string) => `Browse the columns: ${title}`,
    empty: "No data for this period.",
  } satisfies Full<BarChartProps>,
  "bullet-chart": {
    read: (value: string, target: string, met: boolean) => `${value}, target ${target}, ${met ? "met" : "not met"}`,
    exact: "right on target",
    met: "target met",
    short: (gap: string) => `${gap} short`,
    over: (gap: string) => `${gap} over`,
    empty: "No targets to track.",
  } satisfies Full<BulletChartProps>,
  "cohort-retention-chart": {
    cohort: "Joined",
    size: "Customers",
    period: "month",
    mean: "Weighted average",
    meanOf: (cohorts: number, clients: string) => `${cohorts} cohort${cohorts > 1 ? "s" : ""}, ${clients} customers`,
    read: (cohort: string, period: string, rate: string, active: string, size: string) => `${cohort}, ${period}: ${rate}, ${active} of ${size}`,
    partial: "Period still running, left out of the average",
    hint: "Hover a cell, or use the keyboard, to read it.",
    empty: "No cohorts yet. At least one full period of history is needed.",
  } satisfies Full<CohortRetentionChartProps>,
  "data-grid": {
    all: "Select all",
    choose: (name: string) => `Select ${name}`,
    rows: (count: number) => `${count} row${count === 1 ? "" : "s"}`,
    chosen: (count: number) => `${count} selected`,
    empty: "No rows.",
  } satisfies Full<DataGridProps<never>>,
  "delta-bar-chart": {
    better: "Better",
    worse: "Worse",
    steady: "steady",
    fresh: "from zero",
    span: (before: string, after: string) => `${before} to ${after}`,
    empty: "Nothing to compare. At least one value before and after is needed.",
  } satisfies Full<DeltaBarChartProps>,
  "forecast-chart": {
    browse: (title: string) => `Browse the values: ${title}`,
    today: "today",
    measured: (label: string, value: string) => `${label}: ${value}, measured`,
    expected: (label: string, low: string, high: string, value: string) => `${label}: between ${low} and ${high}, most likely ${value}`,
    bounds: (chance: string) => `The range has a ${chance} chance of holding.`,
    sure: (target: string, first: string, sure: string) => (first === sure ? `${target} almost certain from ${sure}.` : `${target} possible from ${first}, almost certain by ${sure}.`),
    maybe: (target: string, first: string) => `${target} possible from ${first}, not certain within this period.`,
    never: (target: string) => `${target}: out of reach in this period.`,
    empty: "No data for this period.",
  } satisfies Full<ForecastChartProps>,
  "funnel-chart": {
    base: "Percentages based on",
    previous: "the step before",
    start: "the start",
    lost: "leave here",
    worst: "the steepest drop",
    largest: "the biggest loss",
    empty: "No steps measured.",
  } satisfies Full<FunnelChartProps>,
  "gauge-meter": {
    calm: "Normal",
    warn: "Keep an eye on it",
    bad: "Critical",
    seen: (low: string, high: string) => `From ${low} to ${high}`,
    reset: "Reset the markers to the current value",
    read: (value: string, state: string, seen: string) => `${value}, ${state}. ${seen}`,
  } satisfies Full<GaugeMeterProps>,
  "line-chart": {
    browse: (title: string) => `Browse the values: ${title}`,
    indexed: "Same start, base 100",
    missing: "no data",
    empty: "No data for this period.",
  } satisfies Full<LineChartProps>,
  "radar-chart": { criterion: "Criterion", empty: "At least three criteria are needed." } satisfies Full<RadarChartProps>,
  "sankey-chart": {
    hint: "Point at a step to follow what goes in and what comes out.",
    from: "Comes from",
    to: "Goes to",
    lost: "stop here",
    start: "From",
    end: "To",
    value: "Amount",
    empty: "No flow to show.",
  } satisfies Full<SankeyChartProps>,
  "scatter-chart": {
    browse: (title: string) => `Browse the points: ${title}`,
    frontier: "Nothing beats these",
    kept: (count: number, total: number) => `${count} of ${total} are worth a look`,
    beaten: (name: string) => `${name} does better on both`,
    lower: "lower is better",
    higher: "higher is better",
    empty: "No points to place.",
  } satisfies Full<ScatterChartProps>,
  "share-bar": {
    view: "View",
    whole: "Whole",
    compare: "Compare",
    others: (count: number) => `Other (${count})`,
    total: (value: string) => `Total: ${value}`,
    tiny: "< 1",
    empty: "Nothing to share out yet.",
  } satisfies Full<ShareBarProps>,
  "skill-benchmark-chart": {
    without: "Without skill",
    with: "With skill",
    score: (passed: number, total: number) => `${passed} of ${total}`,
    overall: "criteria met",
    points: (gain: number) => `${gain > 0 ? "+" : "−"}${Math.abs(gain)} pts`,
    worse: "worse",
    same: "unchanged",
    empty: "No results. Run a test with and without the skill to fill this chart.",
  } satisfies Full<SkillBenchmarkChartProps>,
  "sparkline-metric": {
    steady: "steady",
    empty: "No data yet.",
    browse: (title: string) => `Browse the values: ${title}`,
  } satisfies Full<SparklineMetricProps>,
  "spread-chart": {
    noun: "readings",
    browse: (title: string) => `Browse the distribution: ${title}`,
    worst: (value: string) => `One in a hundred is over ${value}`,
    most: (share: string, value: string) => `${share} under ${value}`,
    between: (low: string, high: string) => `${low} to ${high}`,
    beyond: (low: string) => `${low} and over`,
    count: (count: string, noun: string, share: string) => `${count} ${noun}, ${share}`,
    limit: "Limit",
    passed: (share: string, limit: string) => `${share} stay under ${limit}`,
    over: (count: string, noun: string) => `${count} ${noun} over it`,
    none: "none over it",
    empty: "No data for this period.",
  } satisfies Full<SpreadChartProps>,
  "stacked-bar-chart": {
    browse: (title: string) => `Browse the columns: ${title}`,
    unit: "Unit",
    amount: "Amounts",
    share: "Shares",
    others: "Other",
    total: (value: string) => `total ${value}`,
    empty: "No data for this period.",
  } satisfies Full<StackedBarChartProps>,
  "stat-strip": {
    steady: "steady",
    before: (value: string) => `was ${value}`,
  } satisfies Full<StatStripProps>,

  // --- Interactions -----------------------------------------------------------
  "before-after": {
    shown: "Version shown",
    both: "Both",
    limit: (before: string, after: string) => `Divider between ${before} and ${after}`,
    share: (before: string, percent: number) => `${before} over ${percent}%`,
  } satisfies Full<BeforeAfterProps>,
  "calendar-picker": {
    placeholder: "“March 12”, “Monday”…",
    placeholderRange: "“March 12 to 18”…",
    open: "Open the calendar",
    previous: "Previous month",
    next: "Next month",
    previousYear: "Previous year",
    nextYear: "Next year",
    months: "Choose a month",
    today: "today",
    early: (day: string) => `Not before ${day}.`,
    late: (day: string) => `Not after ${day}.`,
    last: "Now choose the last day.",
    days: (count: number) => (count > 1 ? `${count} days` : "1 day"),
    across: (day: string, why: string) => `${day} is in the way: ${why}`,
    unread: (text: string) => `“${text}” is not a day I understand.`,
  } satisfies Full<CalendarPickerProps>,
  "choice-list": {
    all: "Select all",
    count: (count: number, total: number) => `${count} of ${total}`,
    room: (count: number, max: number) => `${count} of ${max} at most`,
    full: (max: number) => (max > 1 ? `No more than ${max}. Clear one to change.` : "Only one. Clear it to change."),
  } satisfies Full<ChoiceListProps>,
  "color-picker": {
    open: "Open the color picker",
    close: "Close the color picker",
    drop: "Pick a color from the screen",
    field: "Saturation and brightness",
    place: (saturation: string, bright: string) => `Saturation ${saturation}, brightness ${bright}`,
    hue: "Hue",
    wrong: "Write a six-digit color, from 0 to f.",
    swatches: "Suggested colors",
    legible: (ground: string) => `Readable on ${ground}`,
    faint: (ground: string) => `Hard to read on ${ground}`,
    fix: "Fix",
  } satisfies Full<ColorPickerProps>,
  "combo-box": {
    placeholder: "Choose",
    open: "Open the list",
    close: "Close the list",
    create: (text: string) => `Add “${text}”`,
    empty: (text: string) => (text ? `Nothing matches “${text}”.` : "The list is empty."),
    results: (count: number) => (count > 1 ? `${count} results` : `${count} result`),
  } satisfies Full<ComboBoxProps>,
  "command-palette": {
    title: "Search",
    placeholder: "Name, use or keyword",
    suggested: "Suggestions",
    results: (n: number) => (n === 1 ? "1 result" : `${n} results`),
    empty: (query: string) => `Nothing for “${query}”.`,
    emptyHint: "Try a shorter word, or what it does rather than its name.",
  } satisfies Full<CommandPaletteProps>,
  "consent-banner": {
    title: "What you allow, and what you don’t",
    refuse: "Reject all",
    accept: "Accept all",
    save: "Keep this choice",
    always: "Always on",
    close: "Close without changing anything",
  } satisfies Full<ConsentBannerProps>,
  "copy-agent-prompt-button": {
    copy: "Copy the agent prompt",
    copied: "Prompt copied",
    failed: "Copy blocked",
    show: "View",
    title: "Prompt sent to the agent",
    manual: "The browser blocked access to the clipboard. The text is selected: press Ctrl + C or Cmd + C.",
    close: "Close",
    size: (lines: string, tokens: string) => `${lines} lines, about ${tokens} tokens`,
  } satisfies Full<CopyAgentPromptButtonProps>,
  "empty-state": {
    filters: "Remove a filter",
    back: (n: number) => (n > 1 ? `${n} results without it` : n === 1 ? "1 result without it" : "still nothing without it"),
    working: "One moment…",
    refused: "That did not work. You can try again.",
  } satisfies Full<EmptyStateProps>,
  "expanding-card": { close: "Close" } satisfies Full<ExpandingCardProps>,
  "filter-chips": { clear: "Clear all" } satisfies Full<FilterChipsProps>,
  "image-cropper": {
    stage: (label: string) => `Frame: ${label}`,
    hint: "Drag the photo, or move it with the arrow keys.",
    zoom: "Zoom",
    times: (zoom: string) => `${zoom} times`,
    turn: "Rotate a quarter turn",
    small: (has: string, asked: string) => `Only ${has} pixels wide out of the ${asked} asked for. The photo will look a little soft.`,
    broken: "This photo will not open. Try another one.",
    done: "Use this photo",
    working: "Preparing…",
    cancel: "Cancel",
    failed: "The photo was not sent. Your framing is still here.",
  } satisfies Full<ImageCropperProps>,
  "inline-edit": {
    edit: (label: string) => `Edit: ${label}`,
    empty: "At least one word is needed.",
    saving: "Saving…",
    saved: "Saved",
    failed: "Not saved. Your text is still here.",
  } satisfies Full<InlineEditProps>,
  "interactive-card": { flip: "Flip the card" } satisfies Full<InteractiveCardProps>,
  "kanban-board": {
    move: (name: string) => `Move ${name}`,
    hint: "Up and down arrows change the position, left and right change the column.",
    moved: (name: string, column: string, rank: number, count: number) => `${name}, ${column}, position ${rank} of ${count}`,
    count: (count: number, limit: number | undefined) => (limit === undefined ? String(count) : `${count} / ${limit}`),
    full: (limit: number) => `Full: ${limit} at most`,
    refused: (name: string, column: string, why: string) => `${name} cannot go to ${column}. ${why}`,
  } satisfies Full<KanbanBoardProps<never>>,
  "magnetic-dropzone": {
    idle: "Drop files here",
    armed: (n: number) => (n > 1 ? `Drop ${n} files` : "Drop the file"),
    refused: "This type of file is not accepted",
    browse: "Browse",
    or: "or paste from the clipboard",
    cancel: "Cancel",
    retry: "Retry",
    remove: "Remove",
    done: "Uploaded",
    tooBig: (max: string) => `Too large: ${max} at most`,
    wrongType: "File type not accepted",
    failed: "Upload interrupted",
    units: ["B", "KB", "MB", "GB"] as readonly string[],
  } satisfies Full<MagneticDropzoneProps>,
  "marquee-select": {
    hint: "Drag a box to pick several.",
    taken: (count: number) => (count > 1 ? `${count} items selected` : "1 item selected"),
    all: "Select all",
    none: "Clear selection",
  } satisfies Full<MarqueeSelectProps<never>>,
  "media-lightbox": {
    open: (alt: string) => `Enlarge: ${alt}`,
    close: "Close",
    next: "Next",
    previous: "Previous",
    position: (at: number, count: number) => `${at} of ${count}`,
  } satisfies Full<MediaLightboxProps>,
  "modal-dialog": { close: "Close" } satisfies Full<ModalDialogProps>,
  "morphing-breadcrumb": {
    path: "Breadcrumb",
    hidden: (count: number) => (count > 1 ? `${count} hidden levels` : "One hidden level"),
    siblings: (name: string) => `Siblings of ${name}`,
  } satisfies Full<MorphingBreadcrumbProps>,
  "notice-banner": {
    region: "Service messages",
    bad: "Incident",
    warn: "Warning",
    info: "Information",
    good: "Resolved",
    place: (at: number, of: number) => `${at} of ${of}`,
    next: "next message",
    close: "Close this message",
  } satisfies Full<NoticeBannerProps>,
  "number-stepper": {
    less: (name: string) => `Decrease ${name}`,
    more: (name: string) => `Increase ${name}`,
  } satisfies Full<NumberStepperProps>,
  "page-nav": {
    previous: "Previous page",
    next: "Next page",
    page: (page: number) => `Page ${page}`,
    jump: (from: number, to: number) => `Go to a page, from ${from} to ${to}`,
    of: (pages: number) => `of ${pages}`,
    shown: (page: number, pages: number) => `Page ${page} of ${pages}`,
  } satisfies Full<PageNavProps>,
  "pill-nav": { main: "Main" } satisfies Full<PillNavProps>,
  "presence-stack": {
    present: (count: number) => `${count} here now`,
    others: (names: string) => `And ${names}`,
    saved: "Saved",
    savedNow: "Saved just now",
    savedMinutes: (minutes: number) => `Saved ${minutes} min ago`,
    savedAt: (time: string) => `Saved at ${time}`,
    savedOn: (day: string, time: string) => `Saved on ${day} at ${time}`,
    saving: "Saving",
    offline: "Offline",
    offlinePending: (count: number) => (count > 1 ? `Offline, ${count} changes kept here` : `Offline, ${count} change kept here`),
    failed: "Not saved",
    retry: "Try again",
  } satisfies Full<PresenceStackProps>,
  "pricing-switcher": {
    billing: "Billing",
    month: "Monthly",
    year: "Yearly",
    upTo: (percent: string) => `Save up to ${percent} with yearly billing`,
    perMonth: "per month",
    free: "forever",
    yearly: (total: string, saved: string | null) => (saved ? `${total} a year, ${saved} less` : `${total} a year`),
  } satisfies Full<PricingSwitcherProps>,
  "quote-ticker": {
    carousel: "carousel",
    position: (at: number, count: number) => `${at} of ${count}`,
    previous: "Previous",
    next: "Next",
    pause: "Stop the slides",
    play: "Resume the slides",
  } satisfies Full<QuoteTickerProps>,
  "reorder-list": {
    move: (name: string) => `Move ${name}`,
    hint: "Up and down arrows change the position.",
    moved: (name: string, rank: number, count: number) => `${name}, position ${rank} of ${count}`,
  } satisfies Full<ReorderListProps<never>>,
  "scroll-story": { steps: "Moments" } satisfies Full<ScrollStoryProps>,
  "setup-checklist": {
    progress: (done: number, total: number) => `${done} of ${total}`,
    done: "done",
    skipped: "skipped",
    optional: "optional",
    skip: "Skip this step",
    resume: "Take this step back",
    finished: "Everything is ready.",
    close: "Put this list away",
  } satisfies Full<SetupChecklistProps>,
  "sheet-drawer": { handle: "Change the height: up and down arrows" } satisfies Full<SheetDrawerProps>,
  "sign-in": {
    email: "Email address",
    next: "Send me a code",
    passkey: "Use this device",
    or: "or",
    invalid: "Part of the address is missing: it looks like name@example.com.",
    sent: (email: string) => `If there is an account for ${email}, a code is on its way.`,
    code: (digits: number) => `${digits}-digit code`,
    change: "Use another address",
    verify: "Sign in",
    resend: "Send another code",
    wait: (seconds: number) => `Send again in ${seconds} s`,
    again: "A new code is on its way. The previous one no longer works.",
    spam: "Nothing yet? Check your spam folder.",
    working: "One moment…",
    failed: "We could not reach the server. Try again.",
  } satisfies Full<SignInProps>,
  "skeleton-reveal": { loading: "Loading" } satisfies Full<SkeletonRevealProps>,
  "snap-range-slider": {
    range: (low: string, high: string) => `${low} to ${high}`,
    low: (name: string) => `${name}, minimum`,
    high: (name: string) => `${name}, maximum`,
  } satisfies Full<SnapRangeSliderProps>,
  "split-view": {
    first: "First pane",
    second: "Second pane",
    firstFolded: "First pane collapsed",
    secondFolded: "Second pane collapsed",
    share: (percent: number) => `${percent}%`,
  } satisfies Full<SplitViewProps>,
  "state-button": { undo: "Undo" } satisfies Partial<StateButtonProps["labels"]>,
  "tag-token-input": {
    remove: (token: string) => `Remove ${token}`,
    removeHint: (token: string) => `Remove ${token}: Backspace`,
    twice: "Already in the list",
    full: "The list is full",
    added: (count: number) => `${count} added`,
  } satisfies Full<TagTokenInputProps>,
  "text-field": {
    optional: "optional",
    missing: "Fill this in.",
    tooLong: (max: number) => `${max} characters at most. Nothing was cut.`,
    meant: (text: string) => `Did you mean ${text}?`,
    show: "Show",
    hide: "Hide",
    caps: "Caps Lock is on.",
  } satisfies Full<TextFieldProps>,
  "theme-switcher": { preset: "Theme", mode: "Appearance", radius: "Corners", dark: "Dark", light: "Light", auto: "System" } satisfies Full<ThemeSwitcherProps>,
  "toast-stack": { region: "Notifications", close: "Close" } satisfies Full<ToastStackProps>,
  "toggle-switch": { failure: "The setting was not saved." } satisfies Full<ToggleSwitchProps>,
  "undo-bar": { undo: "Undo" } satisfies Full<UndoBarProps>,
  // --- CTA -------------------------------------------------------------------
  "download-cta": {
    download: (name: string) => `Download for ${name}`,
    systems: "Your system",
    started: "The download is starting.",
    again: "Nothing yet? Start again",
  } satisfies Full<DownloadCtaProps>,
  "sticky-cta": { region: "Offer reminder", close: "Close this reminder" } satisfies Full<StickyCtaProps>,
  "trial-cta": {
    period: "Billing period",
    month: "Monthly",
    year: "Yearly",
    seats: "Seats",
    fewer: "One seat fewer",
    more: "One seat more",
    start: "Start the trial",
    buy: "Pay",
    now: (sum: string) => `${sum} today`,
    today: "Today",
    open: "Everything is open, and you pay nothing.",
    remind: "We write to tell you the trial is ending.",
    after: (days: number) => `Day ${days}`,
    first: (sum: string, period: "month" | "year") => `First payment: ${sum}, then every ${period}.`,
    cancel: "Until then, you can stop in one click.",
  } satisfies Full<TrialCtaProps>,
  "unfold-cta": {
    field: "Your email address",
    send: "Send",
    sending: "Sending",
    invalid: "Something is missing in this address. Example: name@domain.com",
    failed: "It did not go through. Your address is still here: try again.",
    done: "Done. A message is on its way to",
  } satisfies Full<UnfoldCtaProps>,
  "waitlist-ticket": {
    field: "Email address",
    join: "Take a ticket",
    joining: "Printing it",
    invalid: "Something is missing in this address. Example: name@domain.com",
    failed: "The ticket did not go through. Your address is still here: try again.",
    holder: "In the name of",
    place: "Place",
    code: "Reference",
    done: "You are on the list.",
  } satisfies Full<WaitlistTicketProps>,
  // --- Sections web ----------------------------------------------------------
  "project-deck": { carousel: "deck of cards", previous: "Previous card", next: "Next card", position: (at: number, count: number) => `${at} of ${count}` } satisfies Full<ProjectDeckProps>,
  "reel-player": { play: "Play", pause: "Pause", chapters: "Chapters", chapter: (title: string, at: number, count: number) => `${title}, ${at} of ${count}` } satisfies Full<ReelPlayerProps>,
  "reel-wall": { pause: "Stop the wall", play: "Let the wall scroll" } satisfies Full<ReelWallProps>,
  "xray-lens": { reveal: "See inside", cover: "Close it up" } satisfies Full<XrayLensProps>,
};

/** Les intertitres du prompt que construit buildAgentPrompt. */
export const EN_PROMPT = {
  install: "Installation:",
  usage: "Use exactly this configuration:",
  rules: "Constraints:",
  files: "Files to create without changing them:",
} satisfies Required<NonNullable<Parameters<typeof buildAgentPrompt>[1]>>;
