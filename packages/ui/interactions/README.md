<!-- Généré par `pnpm catalog` : modifier les fiches, pas ce fichier. -->

# Interactions & Primitives

[English](README.en.md)

Les gestes de tous les jours, au doigt, à la souris et au clavier.

## Remplir un champ

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`CalendarPicker`](./calendar-picker.tsx) | Une date se tape comme on la dit, « lundi » ou « 12/3 », ou se prend dans un calendrier dont les semaines défilent. | Formulaire, Clavier, Texte |
| [`ColorPicker`](./color-picker.tsx) | Une couleur qui se tape, se colle, se prend à l'écran ou dans un nuancier. Une ligne y montre jusqu'où elle reste lisible. | Formulaire, Geste, Clavier |
| [`ComboBox`](./combo-box.tsx) | Une liste où l'on tape au lieu de dérouler. Le début d'un mot suffit, avec ou sans accents. | Formulaire, Clavier, Liste |
| [`ImageCropper`](./image-cropper.tsx) | Cadrer une photo dans une forme imposée : la glisser, la grossir, la tourner, et voir ce qu'elle donne à sa vraie taille. | Formulaire, Image, Geste, Clavier |
| [`InlineEdit`](./inline-edit.tsx) | Un texte que l'on corrige où il est, titre ou paragraphe. Il ne change ni de taille, ni de place, ni de lignes. | Formulaire, Texte, Clavier |
| [`MagneticDropzone`](./magnetic-dropzone.tsx) | Une zone de dépôt qui s'ouvre vers le fichier qu'on approche et refuse avant le lâcher. | Pointeur, Formulaire |
| [`NumberStepper`](./number-stepper.tsx) | Un nombre que l'on monte, que l'on tient, ou que l'on tape. Maintenu, il accélère ; en butée, il résiste. | Formulaire, Clavier, Son |
| [`OtpInput`](./otp-input.tsx) | La saisie d'un code reçu par SMS ou par mail : des cases à l'écran, un seul vrai champ dessous. | Formulaire, Clavier |
| [`TagTokenInput`](./tag-token-input.tsx) | Un champ qui range ce qu'on tape en éléments, découpe une liste collée et refuse les doublons sans rien perdre. | Formulaire, Clavier, Texte |
| [`TextField`](./text-field.tsx) | Un champ de saisie. L'erreur attend que l'on ait fini, dit ce qui manque, et s'en va dès que c'est corrigé. | Formulaire, Clavier, Texte |

## Choisir et régler

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`ChoiceCards`](./choice-cards.tsx) | Un choix parmi quelques-uns. Celui que l'on prend s'ouvre sur ce qu'il demande : une adresse, un créneau. | Formulaire, Clavier, CSS seul |
| [`ChoiceList`](./choice-list.tsx) | Des cases à cocher. On en coche dix comme une, en glissant le long de la liste. | Formulaire, Liste, Geste, Clavier |
| [`FilterChips`](./filter-chips.tsx) | Des filtres qui se rassemblent en tête quand on les active, et penchent légèrement vers le pointeur. | Formulaire, Pointeur, Liste |
| [`FluidSegmentedControl`](./fluid-segmented-control.tsx) | Un choix exclusif dont la sélection s'étire vers sa cible, au clic, au clavier ou au doigt. | Clavier, Pointeur, Formulaire |
| [`PickerCarousel`](./picker-carousel.tsx) | Un choix qui se fait en faisant défiler : la carte arrêtée au centre est la réponse. | Geste, Clavier, Formulaire |
| [`SnapRangeSlider`](./snap-range-slider.tsx) | Un ou deux curseurs sur une règle graduée : elle se soulève sous la main et retient aux valeurs rondes. | Formulaire, Geste, Clavier, Mesure |
| [`ToggleSwitch`](./toggle-switch.tsx) | Un interrupteur qui se pousse du doigt, attend une vraie réponse, et revient en place si elle est non. | Geste, Clavier, Son, Formulaire |

## S'orienter

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`CommandPalette`](./command-palette.tsx) | Chercher une page ou lancer une action sans quitter le clavier, accents et fautes d'ordre compris. | Clavier, Navigation |
| [`FileTree`](./file-tree.tsx) | Une arborescence de fichiers. Replier un dossier ne perd pas le fichier ouvert : le dossier le signale à sa place. | Liste, Navigation, Clavier |
| [`MorphingBreadcrumb`](./morphing-breadcrumb.tsx) | Un fil d'Ariane qui glisse quand on change de niveau, et qui ouvre les voisins de chaque étape. | Navigation, Clavier |
| [`MorphingTabs`](./morphing-tabs.tsx) | Des onglets dont le panneau s'ouvre autour du choix : un seul trait dessine l'ensemble, glisse et s'étire vers l'onglet visé. | Clavier, Navigation, SVG |
| [`PageNav`](./page-nav.tsx) | Les pages d'une longue liste. Les points de suspension sont un champ : on y tape le numéro. | Navigation, Clavier |
| [`PillNav`](./pill-nav.tsx) | Une navigation dont la surbrillance glisse, avec un panneau qui change de taille au lieu de se rouvrir. | Navigation, Pointeur, Clavier |
| [`SplitView`](./split-view.tsx) | Deux panneaux et une poignée : elle accroche le milieu, et replie le panneau qu'on pousse trop loin. | Geste, Clavier |

## Ouvrir et refermer

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`ActionMenu`](./action-menu.tsx) | Un menu que l'on ouvre d'un clic, ou que l'on traverse d'un seul geste : appuyer, glisser, relâcher. | Pointeur, Clavier, Geste, Liste |
| [`ExpandingCard`](./expanding-card.tsx) | Une carte qui grandit jusqu'à devenir la page. L'image et le titre restent à l'écran pendant tout le trajet. | Image, Navigation |
| [`FluidAccordion`](./fluid-accordion.tsx) | Des lignes qui s'ouvrent à la hauteur exacte de leur contenu, sans une ligne de JavaScript. | CSS seul, Texte, Clavier |
| [`HintTooltip`](./hint-tooltip.tsx) | L'aide au survol d'un bouton. La première attend, les suivantes viennent tout de suite. | Pointeur, Clavier, Texte |
| [`MediaLightbox`](./media-lightbox.tsx) | Chaque vignette grandit en place. On passe d'une image à l'autre du doigt, on referme en tirant vers le bas. | Image, Geste, Clavier |
| [`ModalDialog`](./modal-dialog.tsx) | Une fenêtre qui naît du bouton qui l'ouvre et y retourne. Le reste de la page attend, sans bouger. | Clavier, CSS seul, Formulaire |
| [`SheetDrawer`](./sheet-drawer.tsx) | Une feuille qui monte du bas, se pose à plusieurs hauteurs et garde l'élan du doigt. | Geste, Clavier, Navigation |

## Dire ce qui se passe

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`CopyAgentPromptButton`](./copy-agent-prompt-button.tsx) | Copie un prompt complet pour un agent, avec les réglages affichés à l'écran, et le montre avant. | Texte |
| [`NoticeBanner`](./notice-banner.tsx) | Un message en haut de l'application : incident, paiement refusé, coupure prévue. Un seul à la fois, le plus grave devant. | Statut, Clavier |
| [`PresenceStack`](./presence-stack.tsx) | Qui est là, ce que chacun fait, et si le travail est enregistré. Hors ligne, les modifications gardées sont comptées. Après un échec, on relance d'ici. | Statut |
| [`SkeletonReveal`](./skeleton-reveal.tsx) | Un chargement dont rien ne bouge à l'arrivée : chaque barre occupe exactement la place du texte à venir. | Attente, Texte |
| [`StateButton`](./state-button.tsx) | Un bouton qui raconte son action : prêt, en cours, fait, puis annulable pendant quelques secondes. | Attente, Statut, Formulaire |
| [`ToastStack`](./toast-stack.tsx) | Des messages brefs, empilés dans un coin. La pile s'écarte quand on s'en approche, et le temps s'arrête. | Attente, Pointeur, Clavier |
| [`UndoBar`](./undo-bar.tsx) | La ligne retirée laisse place, au même endroit, à « Annuler ». Un trait montre le temps qui reste. | Liste, Statut |

## Accueillir

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`ConsentBanner`](./consent-banner.tsx) | Le choix des cookies en une seule page : chaque usage avec son interrupteur, éteint au départ, et deux boutons qui se valent. | Formulaire, Clavier |
| [`EmptyState`](./empty-state.tsx) | Une page vide qui dit pourquoi : rien n'existe encore, des filtres cachent tout, l'accès manque, ou le chargement a raté. | Statut, Liste, Attente |
| [`SetupChecklist`](./setup-checklist.tsx) | Les premiers pas dans un produit : une étape ouverte à la fois, cochée par ce qui est vraiment fait. | Liste, Attente, Clavier |
| [`SignIn`](./sign-in.tsx) | Entrer sans mot de passe : une adresse, un code reçu, ou la clé d'accès de l'appareil. La page ne dit jamais si un compte existe. | Formulaire, Clavier, Attente |

## Ranger et trier

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`KanbanBoard`](./kanban-board.tsx) | Des cartes que l'on fait avancer de colonne en colonne. Une colonne limitée montre ses places libres, et refuse avant que l'on lâche. | Geste, Liste, Clavier |
| [`MarqueeSelect`](./marquee-select.tsx) | Une grille où l'on prend plusieurs éléments d'un geste, comme sur un bureau : cadre à la souris, appuis au doigt, flèches au clavier. | Geste, Liste, Clavier, Image |
| [`ReorderList`](./reorder-list.tsx) | Une liste que l'on range à la main. La ligne tenue suit le doigt, les autres s'écartent pour lui faire la place. | Geste, Liste, Clavier |
| [`SwipeRow`](./swipe-row.tsx) | Une ligne que l'on pousse pour agir. L'action se nomme avant de partir, et rien ne part avant que le doigt se lève. | Geste, Liste, Clavier |

## Montrer et convaincre

| Composant | Ce qu'il fait | Étiquettes |
|---|---|---|
| [`BeforeAfter`](./before-after.tsx) | Deux versions superposées et une limite que l'on déplace, avec un bouton pour voir chacune en entier. | Geste, Clavier, Image |
| [`BentoGrid`](./bento-grid.tsx) | Une grille de cases inégales, sans trou à aucune largeur. L'ordre de lecture reste celui de la liste. | CSS seul, Texte, Image |
| [`InteractiveCard`](./interactive-card.tsx) | Une carte qui a une épaisseur : elle s'incline sous le pointeur, se fait tourner à la main et montre son verso. | Pointeur, Clavier, CSS seul |
| [`PricingSwitcher`](./pricing-switcher.tsx) | Des offres côte à côte, au mois ou à l'année. Au changement, seuls les chiffres bougent, et l'économie s'écrit en toutes lettres. | Formulaire, Texte, Clavier |
| [`QuoteTicker`](./quote-ticker.tsx) | Des témoignages, un à la fois, au rythme de la lecture. Ils s'arrêtent dès que l'on s'y intéresse. | Texte, Clavier |
| [`ScrollStory`](./scroll-story.tsx) | Une scène reste en place pendant que l'on défile : le doigt avance dans l'histoire, s'arrête, revient. | Défilement, Clavier |
| [`ThemeSwitcher`](./theme-switcher.tsx) | Thème, lumière et arrondi, réglés en direct. Chaque pastille est un vrai morceau d'interface, peint par ses propres variables. | CSS seul, Formulaire |

Chaque composant a sa fiche dans `<nom>.meta.json` : quand l'employer, quand l'éviter, accessibilité, clavier.
