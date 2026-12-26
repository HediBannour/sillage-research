<!-- Généré par `pnpm catalog` : modifier les fiches, pas ce fichier. -->

# Agent UI

[Français](README.md)

What an agent is doing, what it is asking for, and where it got what it says.

## Talk with the agent

| Component | What it does | Tags |
|---|---|---|
| [`AgentComposer`](./agent-composer.tsx) | An agent's input: the message, the files it carries, what the agent is allowed to do, and the memory it has left. | Keyboard, Form, Human approval |
| [`AnswerFeedback`](./answer-feedback.tsx) | Feedback on an agent's answer. It is sent on the first click; the question “why?” comes after, and leaving it unanswered erases nothing. | Status, Form, Keyboard |
| [`CodeBlock`](./code-block.tsx) | A piece of code you read, unfold, and pick lines from. “Copy” takes only those. | Text, Keyboard, Pointer |
| [`MessageThread`](./message-thread.tsx) | A conversation with an agent. The question rises to the top, the answer is written below it, and your reading is never pushed around. | Text, Waiting, Scroll, Keyboard |
| [`ModelPicker`](./model-picker.tsx) | Choose a model for the job. The cost shown is that of the current request, not a rate to convert. | Form, Measure, Keyboard |
| [`PromptSuggestions`](./prompt-suggestions.tsx) | Ready-made questions, to start or carry on with an agent. A suggestion with a blank is not sent: it lands in the field, the blank already selected. | Text, List, Waiting |
| [`StreamingCitation`](./streaming-citation.tsx) | An answer that shows the source of each sentence as it is written, and flags the ones that have none. | Text |
| [`StreamingMarkdown`](./streaming-markdown.tsx) | A model's answer, formatted while it is being written: headings, lists, tables, code and links. | Text, Waiting |
| [`VoiceComposer`](./voice-composer.tsx) | Speak instead of writing, in the same field. The voice is visible while you talk, and nothing is sent before you have read it. | Microphone, Form, Keyboard |

## See what it does

| Component | What it does | Tags |
|---|---|---|
| [`AgentFlow`](./agent-flow.tsx) | The diagram of work shared by several agents, while it runs: who hands over to whom, what goes through, where it is stuck. | Keyboard, Gesture, Waiting, Status |
| [`AgentTree`](./agent-tree.tsx) | An agent and the ones it delegates to: who is working, who is done, who is waiting for an answer. | Keyboard, Waiting |
| [`CallPlayer`](./call-player.tsx) | A voice agent call, heard and read at the same time, with one track per voice and the waits that ran too long. | Sound, Text, Measure, Keyboard |
| [`HandoffTimeline`](./handoff-timeline.tsx) | Who held the work, when, and what was passed on at each handoff, between agents and people. | Measure, Keyboard, Status |
| [`LogStream`](./log-stream.tsx) | A log that scrolls by itself, and stops dead as soon as you go up to read. | Scroll, List, Text, Keyboard |
| [`ReasoningSteps`](./reasoning-steps.tsx) | What a model does before it answers, on a single line that keeps renewing itself. Once done, it becomes a summary you can open. | Waiting, Status, Keyboard |
| [`TerminalSession`](./terminal-session.tsx) | The commands an agent runs, with their output in color, their duration and their verdict. | Text, Waiting, Status, Keyboard |
| [`ToolCallCard`](./tool-call-card.tsx) | A tool call summed up in one line, with its arguments and its result one click away. | Waiting |
| [`TraceWaterfall`](./trace-waterfall.tsx) | The course of an agent run, step by step, with the path that really set its duration. | Measure, Keyboard |

## Stay in control

| Component | What it does | Tags |
|---|---|---|
| [`AgentInbox`](./agent-inbox.tsx) | Messages from several agents, the blocked ones first. You answer without opening the conversation. | Human approval, List, Keyboard, Status |
| [`ApprovalCard`](./approval-card.tsx) | The human checkpoint: what the agent is about to touch, then approve, widen, or refuse and say why. | Human approval, Form |
| [`ConnectorList`](./connector-list.tsx) | The tools connected to an agent and what it is allowed to do there. You connect in read-only; the right to write is asked separately. | Human approval, List, Status |
| [`ContextWindowMeter`](./context-window-meter.tsx) | What fills an agent's memory, and the room left before it summarizes on its own. | Measure, Status |
| [`DiffReview`](./diff-review.tsx) | Review what an agent changed, one piece at a time. Each piece says why it exists before it shows its lines. | Human approval, Keyboard, Text |
| [`MemoryList`](./memory-list.tsx) | What an assistant remembers about you, how it knows, and the means to correct it or make it forget. | Human approval, List, Status |
| [`PlanCard`](./plan-card.tsx) | An agent's plan before it acts: read it, move, rewrite or remove a step, then start it and follow it. | Human approval, Keyboard, Pointer |
| [`QuestionCard`](./question-card.tsx) | An agent that does not know asks its question, one at a time, with ready-made answers and a line to answer differently. | Human approval, Form, Keyboard |
| [`RunBudget`](./run-budget.tsx) | What an agent is allowed to spend, what it has spent, and where it will end at this pace. | Measure, Human approval, Status |
| [`RunCompare`](./run-compare.tsx) | Two runs of the same request. Read the answers, look at what they cost, keep one. | Measure, Human approval, Text |

Each component has its sheet in `<name>.meta.json`: when to use it, when to avoid it, accessibility, keyboard.
