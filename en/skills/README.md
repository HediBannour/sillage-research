<!-- Généré par `pnpm catalog` : modifier les fiches, pas ce fichier. -->

# Skills

Working methods for agents, each with its evaluation cases.

To use one, copy its folder into `.claude/skills/` (or whatever your agent uses).

## Design and motion

| Skill | What it is for |
|---|---|
| [`accessible-journey-check`](./accessible-journey-check/SKILL.md) | Checks that a person can finish a given journey (buying, signing up, asking for help) with the keyboard, a screen reader, large text and a small screen, then ranks the defects by their effect on the person and fixes them at the root. |
| [`blender-to-web-asset`](./blender-to-web-asset/SKILL.md) | Prepares a Blender object for a web page with a budget of weight, triangles and textures set in advance, a controlled glTF export and a check in the real page. |
| [`constrained-palette`](./constrained-palette/SKILL.md) | Builds a short interface palette where each color has a job, then proves it by calculation (WCAG contrast on every background, separation of series for color-blind people, day and night). |
| [`dense-screen-hierarchy`](./dense-screen-hierarchy/SKILL.md) | Restores hierarchy in a crowded screen (dashboard, customer record, settings) by starting from the decisions made in front of it, then ranking, grouping and removing, with a five-second reading test. |
| [`empty-and-error-states`](./empty-and-error-states/SKILL.md) | Draws up the full list of the states of a screen (empty, partial, waiting, error, forbidden, offline, overfull) and writes for each one what is seen, what is said and what can be done. |
| [`form-completion-audit`](./form-completion-audit/SKILL.md) | Reworks a form that people abandon or fill in badly, by removing the questions nobody uses, finding the field where people leave, then settling the order, typing on a phone, errors and resuming. |
| [`interface-from-subject`](./interface-from-subject/SKILL.md) | Designs or reworks a web page starting from the world of its subject (its objects, its documents, its vocabulary) so that it does not look like a generated demo. |
| [`motion-audit`](./motion-audit/SKILL.md) | Audits and fixes the animations of a web interface, from the code and then in the browser. |
| [`motion-tool-choice`](./motion-tool-choice/SKILL.md) | Chooses the right animation tool (CSS, Web Animations, Motion, anime.js, Lottie, canvas, Remotion, Motion Canvas, Manim, GIF) from the expected output, the person who will animate it and the acceptable weight, instead of taking the best-known library. |
| [`shader-in-product`](./shader-in-product/SKILL.md) | Puts a shader or a canvas scene into production in an interface without slowing it down or emptying it of meaning. |
| [`token-rescue`](./token-rescue/SKILL.md) | Puts scattered colors, sizes and spacings back in order, by measuring real use, merging what the eye cannot tell apart and migrating in small batches checked by image. |

## Video and rendering

| Skill | What it is for |
|---|---|
| [`caption-timing`](./caption-timing/SKILL.md) | Writes, splits and times readable captions from a transcript, with rules for speed, line breaks and placement, and a check with figures line by line. |
| [`loop-export-weight`](./loop-export-weight/SKILL.md) | Chooses between CSS, SVG, WebM, MP4, animated WebP and GIF for a short loop, then tunes size, frame rate and compression until a measured weight budget is met. |
| [`manim-system-diagram`](./manim-system-diagram/SKILL.md) | Writes a Manim scene (Python) to animate a curve, a queue, a threshold or a line of reasoning with figures, with values calculated in the script, a named font and a render checked frame by frame. |
| [`motion-canvas-explainer`](./motion-canvas-explainer/SKILL.md) | Builds an explanatory film with Motion Canvas (code that changes, the path of a request, architecture) where each movement matches an idea and is tied to the voice by named events, not by guessed seconds. |
| [`product-demo-capture`](./product-demo-capture/SKILL.md) | Prepares and cuts a filmed demo of a real product, with a clean demo account, a single journey, visible clicks and honest waits. |
| [`remotion-composition`](./remotion-composition/SKILL.md) | Writes or fixes a Remotion composition that renders the same video every time, with data passed as props, a calculated duration, fonts and media loaded in time, and the license question settled first. |
| [`video-scene-plan`](./video-scene-plan/SKILL.md) | Turns a message into a timed video plan, scene by scene, before writing a line of code or recording. |

## Development

| Skill | What it is for |
|---|---|
| [`agent-eval-set`](./agent-eval-set/SKILL.md) | Builds a small evaluation set for an agent or a prompt from real requests, with checkable criteria, traps and a decision rule, to know whether a change really improves the result. |
| [`agent-tool-contract`](./agent-tool-contract/SKILL.md) | Designs or fixes the tools an AI agent calls (functions, MCP server, API) so that it chooses them well, does not repeat an action and knows what to do with an error. |
| [`approval-gate-design`](./approval-gate-design/SKILL.md) | Decides which actions of an agent need human approval, what the request must show, who answers, and what happens without an answer, avoiding both the accident and approval fatigue. |
| [`context-budget-plan`](./context-budget-plan/SKILL.md) | Decides what an agent must have in mind, in what order and at what moment, with a budget in tokens, documents loaded on demand and notes to resume from, instead of giving it everything. |
| [`dependency-adoption-check`](./dependency-adoption-check/SKILL.md) | Assesses a library before adopting it, with verified facts (license, upkeep, real weight, attack surface, cost of leaving) and a comparison with “writing it yourself” and “doing nothing”. |
| [`diff-risk-review`](./diff-risk-review/SKILL.md) | Rereads a diff in the order of risk and not of files. |
| [`flaky-test-hunt`](./flaky-test-hunt/SKILL.md) | Finds why a test fails intermittently, and proves that it is fixed by calculating the number of runs needed instead of running it again three times. |
| [`incident-first-hour`](./incident-first-hour/SKILL.md) | Leads the first hour of a production incident. |
| [`incident-review`](./incident-review/SKILL.md) | Writes the review of a finished incident, with a sourced timeline, the time lost at each phase, several causes rather than a culprit, and at most three actions that would have changed how it went. |
| [`security-boundary-review`](./security-boundary-review/SKILL.md) | Checks, for a feature or a service, who is allowed to read and do what, and which line of code controls it. |
| [`slow-page-diagnosis`](./slow-page-diagnosis/SKILL.md) | Finds why a page feels slow by separating network, server, script and rendering, from field measurements and then a trace, and fixes the first cause before measuring again. |
| [`zero-downtime-migration`](./zero-downtime-migration/SKILL.md) | Splits a PostgreSQL schema change into steps that can be deployed without downtime (add, write twice, backfill, switch, stop writing, remove) and spots the dangerous locks in the SQL. |

## Marketing

| Skill | What it is for |
|---|---|
| [`ad-angle-matrix`](./ad-angle-matrix/SKILL.md) | Builds a batch of ads that teaches something, by crossing angles that are really different (pain, objection, comparison, proof, moment) with how much the audience knows, instead of rephrasing the same sentence ten times. |
| [`campaign-postmortem`](./campaign-postmortem/SKILL.md) | Analyzes a finished campaign to draw a decision from it, by separating what it caused from what would have happened without it. |
| [`customer-story-interview`](./customer-story-interview/SKILL.md) | Prepares the interview of a happy customer, then draws a verifiable case study from it, with the situation before, the moment of the choice, a measured result, a reservation and a written agreement to publish. |
| [`email-sequence-audit`](./email-sequence-audit/SKILL.md) | Rereads a series of automated emails as the person who receives it, checks triggers, overlaps, consent and unsubscribing, removes the messages without a reason and rewrites the others. |
| [`landing-proof-page`](./landing-proof-page/SKILL.md) | Writes or fixes a conversion page from the proof available and the real objections, in the order in which the visitor doubts. |
| [`launch-sequence`](./launch-sequence/SKILL.md) | Organizes a launch in reverse order, from the expected result and the real capacity, with one priority audience, one message per channel, rehearsals, a plan if everything goes down and a measurement on day 7. |
| [`positioning-by-alternatives`](./positioning-by-alternatives/SKILL.md) | Finds the positioning of a product by starting from what customers would do without it (spreadsheet, hiring, competitor, nothing), not from a list of qualities. |
| [`search-indexing-audit`](./search-indexing-audit/SKILL.md) | Finds why a page does not appear in a search engine, by opening five doors in order (found, read, allowed, chosen, kept) and stopping at the first closed one, then groups the pages by cause instead of handling them one by one. |
| [`search-intent-brief`](./search-intent-brief/SKILL.md) | Prepares the plan of a page meant for search by starting from the task the person wants to finish, from what the current results do not give and from what only the company knows. |

## Product

| Skill | What it is for |
|---|---|
| [`cohort-retention-read`](./cohort-retention-read/SKILL.md) | Builds and reads a cohort retention table without being trapped by incomplete periods, small numbers and mixed segments, then says where to act. |
| [`decision-spec`](./decision-spec/SKILL.md) | Writes a short specification that makes the difficult decisions instead of describing screens. |
| [`experiment-readout`](./experiment-readout/SKILL.md) | Reads an A/B test in the right order (validity, then difference and uncertainty, then usefulness, then decision) with a script that checks the split and gives the interval. |
| [`feedback-synthesis`](./feedback-synthesis/SKILL.md) | Turns a pile of customer feedback (tickets, reviews, calls, messages) into ranked problems, with traceable quotes, real weight and what the feedback does not say. |
| [`metric-contract`](./metric-contract/SKILL.md) | Sets the definition of an indicator (question, formula, population, moment, source, owner) so that two teams get the same number, and investigates when they do not. |
| [`onboarding-first-value`](./onboarding-first-value/SKILL.md) | Shortens the path between signup and the first useful result, by measuring where people stop, postponing what can be postponed and starting from their real data. |
| [`scope-cut`](./scope-cut/SKILL.md) | Reduces a project that is too big to a first version that can ship, by keeping one whole journey for a single person, replacing the rest with manual work, and writing what is refused and when it will be looked at again. |
| [`switch-interview`](./switch-interview/SKILL.md) | Prepares, runs and analyzes an interview about a real change (purchase, abandonment, departure) by rebuilding the timeline and the forces at play, without asking for opinions or predictions. |
| [`usability-test-script`](./usability-test-script/SKILL.md) | Prepares and runs a usability test with five people, from tasks written without giving the answer away, an observation noted as facts and a sorting by severity, to decide what to fix this week. |

## Sales

| Skill | What it is for |
|---|---|
| [`discovery-call-plan`](./discovery-call-plan/SKILL.md) | Prepares a first sales meeting that ends in a decision, even a negative one. |
| [`first-contact-message`](./first-contact-message/SKILL.md) | Writes a first message to a person who asked for nothing, from a dated fact that concerns them, in five sentences, with an easy question and a way to refuse, after checking that you are allowed to write to them. |
| [`negotiation-trade-plan`](./negotiation-trade-plan/SKILL.md) | Prepares a negotiation of price or terms with a fallback, three numbers set in advance, the real effect of a discount on the margin and a list of trades where every concession gets something back. |
| [`objection-diagnosis`](./objection-diagnosis/SKILL.md) | Finds what a sales objection means before answering it. |
| [`pipeline-truth`](./pipeline-truth/SKILL.md) | Goes through a portfolio of deals and draws an honest forecast from it, by judging each deal on what the buyer has done and not on what the seller feels. |
| [`proposal-one-page`](./proposal-one-page/SKILL.md) | Writes a one-page sales proposal from what the customer really said, with their situation, the intended result, two comparable options, what is not included and the next step with its date. |
| [`renewal-risk-review`](./renewal-risk-review/SKILL.md) | Spots, four months before the deadline, the customers who may leave, from observable signs rather than an opaque score, and prepares the useful conversation for each one. |
| [`sales-to-cs-handoff`](./sales-to-cs-handoff/SKILL.md) | Hands a customer over from sales to follow-up without making them repeat their story. |

## Data and finance

| Skill | What it is for |
|---|---|
| [`cash-runway-forecast`](./cash-runway-forecast/SKILL.md) | Builds a 13-week cash forecast from the real dates of collection and payment, finds the day of the low point in three scenarios, and ranks the decisions by how long they take to act. |
| [`chart-form-choice`](./chart-form-choice/SKILL.md) | Chooses the right form to show a figure (a single number, a sentence, a table, bars, a line, a scatter) from the reader's question, then sets scale, sorting, reference and title so as not to mislead. |
| [`invoice-chase`](./invoice-chase/SKILL.md) | Organizes the chasing of unpaid invoices in France, from the polite reminder to formal notice, with a check first, a tone that rises step by step, exact dates and a decision to stop the costs. |
| [`pricing-change`](./pricing-change/SKILL.md) | Prepares a change of price or plan without losing existing customers. |
| [`query-result-audit`](./query-result-audit/SKILL.md) | Checks a figure from a query or a spreadsheet before it goes to a meeting, with quick cross-checks (known total, duplicates, period, joins, missing values), and says what is certain. |

## Operations

| Skill | What it is for |
|---|---|
| [`automation-candidate-pick`](./automation-candidate-pick/SKILL.md) | Chooses which repetitive task to automate first, by measuring the real time, the exceptions and the cost of a mistake, then simplifying before adding tools and keeping a manual way out. |
| [`handover-note`](./handover-note/SKILL.md) | Passes a subject on to someone for an absence, a shift change or a change of project, by sorting what continues, what waits and what stops, with the dates that will fall in the meantime, what may go wrong, what the person can decide alone and where everything is. |
| [`meeting-to-decisions`](./meeting-to-decisions/SKILL.md) | Turns meeting notes or a transcript into decisions, tasks with an owner and a date, open questions and disagreements, quoting the source and without filling the gaps. |
| [`process-runbook`](./process-runbook/SKILL.md) | Turns know-how held by one person into a procedure another can run without help, with a trigger, observable checks, cases to stop and a way back. |
| [`vendor-renewal-review`](./vendor-renewal-review/SKILL.md) | Prepares the decision on a supplier contract or a subscription before it renews by itself, with the last day to give notice calculated, the real usage set against the invoices, the cost of leaving, three options with figures and the letter ready. |
| [`weekly-status-from-evidence`](./weekly-status-from-evidence/SKILL.md) | Writes the weekly status of a project from evidence (tickets, deliveries, emails, dated figures), set against what had been announced, with delays stated from the first week, dated risks and a clear request to the person reading. |

## Human resources

| Skill | What it is for |
|---|---|
| [`difficult-feedback-prep`](./difficult-feedback-prep/SKILL.md) | Prepares a difficult conversation with someone on the team, from observed facts, with the effect, a clear request, listening to their version and a dated follow-up, without a trap or a feedback sandwich. |
| [`employee-offboarding`](./employee-offboarding/SKILL.md) | Organizes a person's departure, from the day it is known until thirty days after, with the real dates, the handover of knowledge done by two, the inventory of accesses to transfer and then cut, the equipment and the end-of-contract papers. |
| [`first-30-days-plan`](./first-30-days-plan/SKILL.md) | Prepares the arrival of a new person with the accesses before the first day, a first real contribution in the first week, useful meetings, written expectations at 30 days and questions to correct the welcome. |
| [`structured-hiring-loop`](./structured-hiring-loop/SKILL.md) | Builds a structured hiring process (expected results, three or four criteria, proof, a described scale, a decision kept apart from the score) to compare candidates fairly. |
| [`yearly-review-prep`](./yearly-review-prep/SKILL.md) | Prepares a yearly review from facts spread over the whole year, compared with what had been asked in writing, without the person discovering anything that day, then writes verifiable goals and the manager's commitments. |

## Legal

| Skill | What it is for |
|---|---|
| [`contract-first-read`](./contract-first-read/SKILL.md) | Gives a first reading of a commercial contract for someone who is not a lawyer, with the commitments, the money, the term, the way out, the liability and the data, quoting each article, then lists the questions to ask a lawyer. |
| [`cookie-consent-audit`](./cookie-consent-audit/SKILL.md) | Checks the cookies and other trackers of a website and the window that asks for consent, by observing what is set before any choice, after a refusal, after an acceptance and after a withdrawal, then separates what the French rule requires from what the CNIL advises. |
| [`data-breach-first-day`](./data-breach-first-day/SKILL.md) | Guides the first hours after a possible leak of personal data in the European Union, by containing without erasing the evidence, establishing the facts, assessing the risk for people and preparing the notification within 72 hours. |
| [`data-subject-request`](./data-subject-request/SKILL.md) | Handles the request of a person who wants to see, correct or erase their data, with the deadline calculated, a proportionate identity check, a search everywhere the data is kept, what is handed over, what is kept and why, and the reply letter. |
| [`dpa-review`](./dpa-review/SKILL.md) | Rereads a personal data processing agreement (DPA) against article 28 of the GDPR, clause by clause with quotes, separates what the law requires from what can be negotiated, and proposes the replacement text. |
| [`terms-change-notice`](./terms-change-notice/SKILL.md) | Prepares the announcement of a change of terms, price or service to customers, by first looking for whether the contract allows it and which rule protects those customers, then by setting the dates, the right to leave and a message that states the change from the first line. |

## Support

| Skill | What it is for |
|---|---|
| [`bug-report-from-customer`](./bug-report-from-customer/SKILL.md) | Turns a customer's story (“it does not work anymore”) into a report the technical team can reproduce, separating what was seen from what is assumed, with three questions at most, a trial, the real effect and the reply to the customer. |
| [`help-article-from-tickets`](./help-article-from-tickets/SKILL.md) | Writes a help article from real requests, with the customers' words, an answer from the first line, steps that were tried, the cases where it does not work, and a measure to know whether it avoided requests. |
| [`incident-status-message`](./incident-status-message/SKILL.md) | Writes the messages meant for customers during an outage, from the first to the last, with who is affected, what still works, what to do in the meantime and the time of the next message, without an assumed cause or a promised recovery. |
| [`public-review-reply`](./public-review-reply/SKILL.md) | Answers a published review, good or bad, in four sentences meant for those who will read it later, after checking the facts in private, without revealing that the author is a customer, without getting defensive and without offering anything for its removal. |
| [`refund-decision`](./refund-decision/SKILL.md) | Helps decide quickly and evenly on a refund, a credit note, an exchange or a refusal, by separating the law, the house rule and the gesture, then writes a clear answer. |
| [`ticket-triage`](./ticket-triage/SKILL.md) | Sorts support tickets by consequence and by real deadline rather than by tone, spots the incidents hidden behind several messages, and writes a first answer that moves things forward. |

Each folder holds `SKILL.md` (the method). Some add a script to run. The method was written and measured in French: that version, with its 5 evaluation cases, is in [`skills`](../../skills/README.md).
