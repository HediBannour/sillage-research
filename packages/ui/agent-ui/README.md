<!-- Généré par `pnpm catalog` : modifier les fiches, pas ce fichier. -->

# Agent UI

[English](README.en.md)

Ce qu'un agent fait, ce qu'il demande, et d'où il tient ce qu'il dit.

## Parler avec l'agent

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`AgentComposer`](./agent-composer.tsx) | La saisie d'un agent : le message, les pièces qu'il emporte, ce que l'agent a le droit de faire, et la mémoire qu'il reste. | Clavier, Formulaire, Accord humain |
| [`AnswerFeedback`](./answer-feedback.tsx) | L'avis sur une réponse d'agent. Il part au premier clic ; la question « pourquoi ? » vient après, et ne pas y répondre n'efface rien. | Statut, Formulaire, Clavier |
| [`CodeBlock`](./code-block.tsx) | Un extrait de code que l'on lit, que l'on déplie et dont on choisit les lignes. « Copier » n'emporte qu'elles. | Texte, Clavier, Pointeur |
| [`MessageThread`](./message-thread.tsx) | Une conversation avec un agent. La question monte en haut, la réponse s'écrit dessous, et la lecture n'est jamais bousculée. | Texte, Attente, Défilement, Clavier |
| [`ModelPicker`](./model-picker.tsx) | Choisir un modèle selon le travail. Le coût affiché est celui de la demande en cours, pas un tarif à convertir. | Formulaire, Mesure, Clavier |
| [`PromptSuggestions`](./prompt-suggestions.tsx) | Des questions prêtes, pour commencer ou continuer avec un agent. Une suggestion à trou ne part pas : elle se pose dans le champ, le trou déjà sélectionné. | Texte, Liste, Attente |
| [`StreamingCitation`](./streaming-citation.tsx) | Une réponse qui s'écrit en montrant la source de chaque phrase, et signale celles qui n'en ont pas. | Texte |
| [`StreamingMarkdown`](./streaming-markdown.tsx) | La réponse d'un modèle, mise en forme pendant qu'elle s'écrit : titres, listes, tableaux, code et liens. | Texte, Attente |
| [`VoiceComposer`](./voice-composer.tsx) | Parler au lieu d'écrire, dans le même champ. La voix se voit pendant qu'on parle, et rien ne part avant relecture. | Micro, Formulaire, Clavier |

## Voir ce qu'il fait

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`AgentFlow`](./agent-flow.tsx) | Le schéma d'un travail à plusieurs agents, pendant qu'il tourne : qui transmet à qui, ce qui passe, où ça bloque. | Clavier, Geste, Attente, Statut |
| [`AgentTree`](./agent-tree.tsx) | Un agent et ceux à qui il délègue : qui travaille, qui a fini, qui attend une réponse. | Clavier, Attente |
| [`CallPlayer`](./call-player.tsx) | Un appel d'agent vocal, écouté et lu en même temps, avec une piste par voix et les attentes trop longues. | Son, Texte, Mesure, Clavier |
| [`HandoffTimeline`](./handoff-timeline.tsx) | Qui a tenu le travail, quand, et ce qui s'est transmis à chaque passage, entre agents et personnes. | Mesure, Clavier, Statut |
| [`LogStream`](./log-stream.tsx) | Un journal qui défile tout seul, et qui s'arrête net dès que l'on remonte lire. | Défilement, Liste, Texte, Clavier |
| [`ReasoningSteps`](./reasoning-steps.tsx) | Ce que fait un modèle avant de répondre, sur une seule ligne qui se renouvelle. Une fois fini, elle devient un résumé que l'on ouvre. | Attente, Statut, Clavier |
| [`TerminalSession`](./terminal-session.tsx) | Les commandes lancées par un agent, avec leur sortie en couleurs, leur durée et leur verdict. | Texte, Attente, Statut, Clavier |
| [`ToolCallCard`](./tool-call-card.tsx) | Un appel d'outil résumé en une ligne, avec ses arguments et son résultat à portée de clic. | Attente |
| [`TraceWaterfall`](./trace-waterfall.tsx) | Le déroulé d'une exécution d'agent, étape par étape, avec le chemin qui a réellement fixé la durée. | Mesure, Clavier |

## Garder la main

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`AgentInbox`](./agent-inbox.tsx) | Les messages de plusieurs agents, ceux qui les bloquent d'abord. On répond sans ouvrir la conversation. | Accord humain, Liste, Clavier, Statut |
| [`ApprovalCard`](./approval-card.tsx) | Le point de contrôle humain : ce que l'agent va toucher, puis approuver, élargir ou refuser en expliquant. | Accord humain, Formulaire |
| [`ConnectorList`](./connector-list.tsx) | Les outils branchés sur un agent et ce qu'il a le droit d'y faire. On branche en lecture seule ; le droit d'écrire se demande à part. | Accord humain, Liste, Statut |
| [`ContextWindowMeter`](./context-window-meter.tsx) | Ce qui remplit la mémoire d'un agent, et la marge avant qu'il ne résume de lui-même. | Mesure, Statut |
| [`DiffReview`](./diff-review.tsx) | Relire ce qu'un agent a changé, morceau par morceau. Chacun dit pourquoi il existe avant de montrer ses lignes. | Accord humain, Clavier, Texte |
| [`MemoryList`](./memory-list.tsx) | Ce qu'un assistant retient de vous, d'où il le tient, et de quoi le corriger ou le lui faire oublier. | Accord humain, Liste, Statut |
| [`PlanCard`](./plan-card.tsx) | Le plan d'un agent avant qu'il n'agisse : on le lit, on déplace, réécrit ou retire une étape, puis on le lance et on le suit. | Accord humain, Clavier, Pointeur |
| [`QuestionCard`](./question-card.tsx) | Un agent qui ne sait pas pose sa question, une à la fois, avec des réponses toutes prêtes et une ligne pour répondre autrement. | Accord humain, Formulaire, Clavier |
| [`RunBudget`](./run-budget.tsx) | Ce qu'un agent a le droit de dépenser, ce qu'il a dépensé, et où il finira à ce rythme. | Mesure, Accord humain, Statut |
| [`RunCompare`](./run-compare.tsx) | Deux essais de la même demande. On lit les réponses, on regarde ce qu'elles ont coûté, on en garde une. | Mesure, Accord humain, Texte |

Chaque composant a sa fiche dans `<nom>.meta.json` : quand l'employer, quand l'éviter, accessibilité, clavier.
