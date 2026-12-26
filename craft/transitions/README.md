<!-- Généré par `pnpm catalog` : modifier les fiches, pas ce fichier. -->

# Transitions CSS

[English](README.en.md)

Du CSS seul, un fichier par transition. Chacune répond à une question que l'écran se pose.

## Entrées

| Transition | La question à laquelle elle répond | Lignes |
|---|---|---|
| [`blur-focus`](./blur-focus/transition.css) | Que dois-je faire maintenant ? | 31 |
| [`clip-reveal`](./clip-reveal/transition.css) | Quelle image vient de s'ouvrir ? | 39 |
| [`dialog-lift`](./dialog-lift/transition.css) | Que dois-je décider avant de continuer ? | 61 |
| [`fade-rise`](./fade-rise/transition.css) | Par où commencer dans ce qui vient d'arriver ? | 38 |
| [`popover-origin`](./popover-origin/transition.css) | D'où vient ce menu ? | 45 |
| [`row-insert`](./row-insert/transition.css) | Qu'est-ce qui vient d'apparaître dans cette liste ? | 51 |
| [`skeleton-pulse`](./skeleton-pulse/transition.css) | Est-ce que c'est bloqué ? | 35 |
| [`text-stagger-line`](./text-stagger-line/transition.css) | Quelle est la phrase à lire en premier ? | 34 |

## Sorties

| Transition | La question à laquelle elle répond | Lignes |
|---|---|---|
| [`curtain-slide`](./curtain-slide/transition.css) | Ai-je vraiment changé d'endroit ? | 73 |
| [`grain-fade`](./grain-fade/transition.css) | Est-ce la même série, une image plus loin ? | 57 |
| [`sheet-recede`](./sheet-recede/transition.css) | Ai-je quitté la page, ou suis-je toujours dessus ? | 74 |
| [`skeleton-resolve`](./skeleton-resolve/transition.css) | Est-ce que ça charge, ou est-ce vide ? | 54 |
| [`toast-glide`](./toast-glide/transition.css) | Est-ce que ça a marché ? | 66 |

## Changements d'état

| Transition | La question à laquelle elle répond | Lignes |
|---|---|---|
| [`accordion-unfold`](./accordion-unfold/transition.css) | Où se trouve la suite de cette question ? | 73 |
| [`digit-roll`](./digit-roll/transition.css) | De combien ce nombre a-t-il changé ? | 38 |
| [`icon-morph`](./icon-morph/transition.css) | Ce bouton fait-il encore la même chose ? | 65 |
| [`icon-swap`](./icon-swap/transition.css) | Mon clic a-t-il été pris en compte ? | 41 |
| [`indicator-stretch`](./indicator-stretch/transition.css) | Est-ce la même sélection qui s'est déplacée ? | 51 |
| [`label-swap`](./label-swap/transition.css) | Où en est l'action que je viens de lancer ? | 44 |
| [`mask-wipe`](./mask-wipe/transition.css) | Qu'est-ce qui a changé entre ces deux versions ? | 49 |
| [`reorder-flip`](./reorder-flip/transition.css) | Où est passée ma ligne ? | 37 |

## Survol

| Transition | La question à laquelle elle répond | Lignes |
|---|---|---|
| [`avatar-spread`](./avatar-spread/transition.css) | Qui est là, au juste ? | 48 |
| [`button-shimmer`](./button-shimmer/transition.css) | Lequel de ces boutons est le bon ? | 45 |
| [`image-zoom-in`](./image-zoom-in/transition.css) | Cette image s'ouvre-t-elle ? | 47 |
| [`magnetic-hover`](./magnetic-hover/transition.css) | Suis-je assez près pour cliquer ? | 66 |
| [`underline-glide`](./underline-glide/transition.css) | Est-ce que ces mots mènent quelque part ? | 31 |

## Défilement

| Transition | La question à laquelle elle répond | Lignes |
|---|---|---|
| [`parallax-depth`](./parallax-depth/transition.css) | Qu'est-ce qui est devant ? | 37 |
| [`scroll-progress`](./scroll-progress/transition.css) | Combien me reste-t-il à lire ? | 68 |
| [`sticky-reveal`](./sticky-reveal/transition.css) | Quelle page suis-je en train de lire ? | 51 |

## Gestes

| Transition | La question à laquelle elle répond | Lignes |
|---|---|---|
| [`badge-pop`](./badge-pop/transition.css) | Est-ce nouveau depuis tout à l'heure ? | 36 |
| [`check-draw`](./check-draw/transition.css) | Cette tâche est-elle vraiment terminée ? | 79 |
| [`error-nudge`](./error-nudge/transition.css) | Pourquoi mon envoi n'est-il pas passé ? | 50 |
| [`scale-settle`](./scale-settle/transition.css) | Ma carte est-elle bien posée ? | 37 |

Un dossier par transition : `transition.css` (à copier), `markup.html` (la structure attendue), `fiche.md` (quand, pas quand, le détail qui compte). Les variables sont sur `:root`, préfixées par le nom de la transition ; les `--sr-*` sont facultatives, une valeur de repli les suit.
