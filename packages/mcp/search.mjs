/**
 * Chercher dans le catalogue. Le site et le serveur MCP emploient ce même fichier : une demande y reçoit la même réponse.
 * Rien ici ne connaît React ni le registre. Une pièce arrive avec ses textes, chacun avec son poids.
 */

/**
 * Ce que les gens tapent, et ce qu'il faut leur montrer d'abord.
 * À gauche, des noms de pièces ou des mots du catalogue, du plus attendu au moins attendu. À droite, les demandes : mots ou expressions, en français et en anglais.
 * Une pièce nouvelle se trouve déjà par son nom, sa ligne et ses étiquettes : n'ajouter ici que les mots qu'elle n'emploie pas.
 */
export const ASKED = {
  // Saisir et choisir
  "text-field": "input, champ, textarea, zone de texte, champ de texte, saisie, password, mot de passe",
  "sign-in otp-input": "login, connexion, authentification, auth, sign in, signin, se connecter, page de connexion, login page",
  "kit-customer-onboarding sign-in": "inscription, s'inscrire, créer un compte, sign up, signup, create account",
  "sign-in": "passkey, clé d'accès, webauthn, sso, magic link, lien magique, sans mot de passe, passwordless, oauth",
  "text-field choice-list combo-box formulaire": "form, forms, formulaire",
  "state-button label-swap copy-agent-prompt-button": "button, bouton, cta, submit",
  "choice-list data-grid check-draw": "checkbox, case à cocher, choix multiple, cocher, multi select, multiselect",
  "choice-cards": "radio, bouton radio, radio button, choix unique",
  "toggle-switch": "switch, toggle, interrupteur, bascule, commutateur",
  "snap-range-slider": "slider, curseur, range, réglette, glissière, intervalle",
  "number-stepper": "stepper, quantité, quantity, incrément",
  "combo-box choice-cards": "select, combobox, autocomplete, autocomplétion, typeahead, liste déroulante, sélecteur, pays, country",
  "calendar-picker": "date, calendar, calendrier, datepicker, date picker, agenda, échéance",
  "otp-input": "otp, 2fa, mfa, code de vérification, double authentification, sms, pin",
  "magnetic-dropzone": "upload, téléverser, glisser déposer, drag and drop, drag drop, dépôt, déposer, pièce jointe, import, importer",
  "magnetic-dropzone file-tree": "file, fichier",
  "color-picker constrained-palette": "color, colour, couleur, nuancier, pipette, eyedropper, colorpicker, hex, hsl, teinte",
  "color-picker accessible-journey-check": "contrast, contraste, wcag",
  "image-cropper": "crop, cropper, recadrer, rogner, cadrer, photo de profil, profile picture, avatar upload, changer sa photo",
  "inline-edit": "inline edit, edit in place, modifier sur place, renommer, rename, contenteditable, éditer, edit",
  "tag-token-input filter-chips": "tag, étiquette, chips, chip",
  "marquee-select choice-list": "lasso, rubber band, sélection multiple, multiple selection, sélectionner plusieurs, drag select",
  "filter-chips data-grid": "filter, filtre, filtrer, facette",

  // S'orienter
  "pill-nav sticky-reveal": "navbar, header, en-tête, barre de navigation, menu principal, navigation bar",
  "action-menu popover-origin pill-nav": "dropdown, menu, menu déroulant, menu contextuel, context menu, popover",
  "morphing-tabs fluid-segmented-control indicator-stretch": "tab, onglet",
  "morphing-breadcrumb": "breadcrumb, fil d'ariane, ariane",
  "page-nav": "pagination, paginer, page suivante",
  "command-palette combo-box": "search, recherche, chercher",
  "command-palette": "cmdk, cmd k, ctrl k, spotlight, palette de commandes, raccourci, shortcut",
  "file-tree agent-tree": "tree, arbre, arborescence, dossier, folder, explorateur, explorer",
  "split-view": "resize, resizable, redimensionner, séparateur, splitter, panneaux, panels",
  "fluid-accordion accordion-unfold": "accordion, accordéon, faq, questions fréquentes, collapse, collapsible, disclosure, déplier",
  "sheet-drawer sheet-recede": "drawer, tiroir, bottom sheet, feuille, offcanvas, panneau latéral, side panel",
  "scroll-story parallax-depth scroll-progress sticky-reveal": "scroll, défilement, défiler, scrollytelling, storytelling, sticky",
  "parallax-depth scroll-story": "parallax, parallaxe",

  // Dire ce qui se passe
  "modal-dialog dialog-lift": "modal, modale, dialog, dialogue, popup, pop up, fenêtre, boîte de dialogue",
  "toast-stack toast-glide badge-pop": "toast, notification, snackbar, alert, alerte",
  "hint-tooltip": "tooltip, infobulle, bulle, aide contextuelle, hint",
  "skeleton-reveal state-button border-beam skeleton-pulse skeleton-resolve": "loader, loading, chargement, spinner, attente, indicateur de chargement",
  "skeleton-reveal skeleton-pulse skeleton-resolve": "skeleton, squelette, placeholder, shimmer",
  "undo-bar toast-stack": "undo, annuler, rétablir",
  "presence-stack avatar-spread bot-avatars": "avatar, présence, en ligne, online, collaborateurs",
  "badge-pop presence-stack": "badge, pastille",
  "text-field error-nudge empty-and-error-states": "error, erreur, validation",
  "empty-state empty-and-error-states": "empty state, état vide, page vide, liste vide, aucun résultat, no results, accès refusé, access denied",
  "empty-and-error-states empty-state": "404, page introuvable",
  "notice-banner": "banner, bannière, bandeau, announcement, annonce, maintenance, service status",
  "consent-banner": "cookie, cookie banner, bandeau cookies, consentement, consent, traceurs, cmp",
  "setup-checklist onboarding-first-value first-30-days-plan": "onboarding, premiers pas, getting started, prise en main, bienvenue, welcome",

  // Listes, cartes, images
  "data-grid": "table, tableau, datatable, data table, tableur, spreadsheet, tri, trier, sort",
  "kanban-board": "kanban, trello, jira, tableau de tâches, tâche, task, board",
  "reorder-list kanban-board reorder-flip": "sortable, réordonner, réorganiser, drag, glisser, dnd, reorder",
  "swipe-row sheet-drawer": "swipe, balayer, balayage",
  "picker-carousel": "carousel, carrousel, diaporama, slideshow",
  "expanding-card interactive-card bento-grid": "card, carte, vignette, tuile, tile",
  "live-globe relief-globe": "globe, map, carte, monde, world, planète, terre, earth, géographie",
  "bento-grid data-grid": "grid, grille, masonry, bento",
  "media-lightbox mosaic-reveal clip-reveal image-zoom-in": "image, photo, galerie, gallery, lightbox, visionneuse, zoom",
  "before-after run-compare": "compare, comparer, comparateur, comparaison, avant après, before after",
  "quote-ticker": "testimonial, témoignage, marquee, ticker, bandeau défilant",
  "quote-ticker public-review-reply": "avis, avis client",
  "pricing-switcher kit-launch-landing pricing-change": "pricing, tarif, prix, abonnement, subscription",
  "theme-switcher": "theme, thème, dark mode, mode sombre, dark, sombre, light mode, mode clair",

  // Agents
  "message-thread agent-composer streaming-markdown": "chat, conversation, message, messagerie, chatbot, copilot, assistant, chatgpt, discussion",
  "agent-composer voice-composer": "composer, prompt input, zone de prompt",
  "streaming-markdown message-thread": "markdown, streaming, stream, réponse en direct",
  "code-block diff-review": "code, snippet, coloration syntaxique, syntax highlighting, code editor, éditeur de code",
  "terminal-session log-stream": "terminal, console, shell, bash, ligne de commande, logs, log, journal",
  "diff-review diff-risk-review": "diff, git, pull request, patch, code review, revue de code",
  "approval-card approval-gate-design demo-human-in-the-loop-approval-gate": "approval, approbation, approuver, accord, human in the loop, hitl, autorisation, permission, confirmation, confirmer",
  "tool-call-card agent-tool-contract": "tool, outil, function calling, tool call, appel d'outil",
  "reasoning-steps thinking-orb": "reasoning, raisonnement, réflexion, chain of thought, thinking, étapes, steps",
  "agent-flow handoff-timeline": "workflow, schéma, graphe, diagram, diagramme, flowchart, flow chart, dag, node, nœud, react flow",
  "agent-tree agent-flow handoff-timeline": "multi agent, sous agent, subagent, orchestration",
  "handoff-timeline trace-waterfall": "timeline, chronologie, frise, historique",
  "trace-waterfall": "trace, latence, latency, observability, observabilité, waterfall, cascade",
  "run-budget model-picker": "budget, coût, cost, dépense, spend",
  "context-window-meter context-budget-plan": "context window, fenêtre de contexte, contexte",
  "memory-list context-budget-plan": "memory, mémoire, souvenir, oublier, forget, ce qu'il sait de moi, personnalisation",
  "question-card": "question, clarification, ask user, ask the user, demander à l'utilisateur, poser une question, askuserquestion",
  "streaming-citation": "citation, source, rag, référence",
  "call-player voice-glow voice-sonar": "audio, lecteur audio, audio player, podcast",
  "call-player": "appel, téléphone, phone, enregistrement, transcription, transcript",
  "voice-composer voice-glow voice-sonar call-player": "voice, voix, micro, microphone, dictée, speech, parole, son, sound",
  "thinking-orb bot-avatars": "orb, orbe, robot, bot, mascotte",
  "copy-agent-prompt-button code-block": "copy, copier, clipboard, presse papiers",
  "agent-inbox": "inbox, boîte de réception, queue, file d'attente",
  "plan-card setup-checklist": "plan, todo, todo list, checklist, liste de tâches",
  "prompt-suggestions": "suggestion, prompt suggestions, conversation starter, exemple de question, question suggérée",
  "answer-feedback": "thumbs up, thumbs down, pouce, like, dislike, avis sur une réponse, rate answer, noter une réponse",
  "connector-list agent-tool-contract": "connector, connecteur, connectors, intégration, integration, mcp, outils branchés",
  "model-picker": "llm, choix du modèle, model selector",

  // Graphiques
  "bar-chart line-chart area-chart chart": "chart, graphique, graph, dataviz, data viz, plot, visualisation, recharts, d3",
  "share-bar stacked-bar-chart": "pie, donut, doughnut, camembert, anneau, secteur, répartition, proportion, pie chart, donut chart",
  "bar-chart spread-chart stacked-bar-chart": "histogram, histogramme, barre, colonne, bâton",
  "line-chart area-chart sparkline-metric": "courbe, line, ligne",
  "scatter-chart": "scatter, nuage de points, corrélation, pareto, bubble",
  "spread-chart": "distribution, percentile, médiane, median, quantile, p95",
  "gauge-meter bullet-chart": "gauge, jauge, cadran, speedometer, compteur de vitesse, thermomètre",
  "radar-chart": "radar, toile d'araignée, spider",
  "funnel-chart": "funnel, entonnoir, conversion, tunnel",
  "activity-heatmap cohort-retention-chart": "heatmap, carte de chaleur, contributions",
  "cohort-retention-chart cohort-retention-read renewal-risk-review": "retention, rétention, cohorte, churn, attrition, fidélité",
  "forecast-chart": "forecast, prévision, projection, prédiction, trend, tendance",
  "sankey-chart": "sankey, alluvial, flux, répartition d'un flux, energy flow",
  "uptime-strip": "uptime, status page, page d'état, page de statut, disponibilité, availability, sla, incident history, historique des pannes",
  "stat-strip sparkline-metric gauge-meter": "kpi, indicateur, metric, métrique, statistique, stat, chiffres clés",
  "bullet-chart run-budget scroll-progress": "progress, progression, avancement, progress bar, barre de progression",
  "rolling-number digit-roll": "counter, compteur, odometer, nombre animé, count up, number ticker, chiffre",
  "word-morph rolling-number weight-wave text-stagger-line": "text animation, texte animé, animated text, animation de texte, typographie, typography, split text, typewriter, titre animé",

  // Effets et mouvement
  "aurora-ribbon-shader signal-grid shader": "background, fond animé, arrière plan, webgl, glsl, webgpu",
  "aurora-ribbon-shader": "gradient, dégradé, aurore, mesh gradient",
  "optical-glass-prism": "glass, verre, glassmorphism, liquid glass, réfraction, prisme",
  "brushed-metal liquid-chrome-sphere": "metal, métal, chrome, acier",
  "liquid-gooey liquid-chrome-sphere": "liquid, liquide, fluide, metaball, gooey",
  "kinetic-dot-matrix signal-grid": "particle, particule, dots, grille de points",
  "particle-text": "particle text, texte en particules, texte en points, text particles, titre en particules",
  "dither-image": "dither, dithering, halftone, demi-teinte, trame, ascii, ascii art, gravure, engraving, bayer",
  "contour-field": "topographie, topography, topographic, contour, courbes de niveau, relief, terrain, isoligne",
  "pixel-noise-dissolve grain-fade": "noise, grain, bruit, pixel, dissolve",
  "blur-focus": "blur, flou",
  "border-beam": "beam, glow, lueur, halo, bordure animée, animated border",
  "holo-card-tilt interactive-card": "tilt, holographique, hologramme, inclinaison, 3d card",
  "model-stage blender-to-web-asset engine-lume": "blender, gltf, glb, modèle 3d, 3d model, three, threejs, three js",
  "magnetic-hover filter-chips magnetic-field-lines": "magnet, magnetic, aimant, magnétique",
  "wave-transition curtain-slide expanding-card": "page transition, transition de page, view transition, changement de page",
  "orbital-rings": "ring, anneaux, orbite, orbit",
  survol: "hover, survol, au survol",
  "fade-rise entrees": "entrance, entrée, apparition, fade in, fondu, reveal",
  sorties: "exit, disparition, fade out",
  "icon-morph icon-swap": "icon, icône",
  geste: "gesture, touch, tactile, mobile, smartphone",
  pointeur: "cursor, pointer, souris, mouse",
  clavier: "keyboard, raccourcis clavier",

  // Moteurs
  "engine-motion engine-anime motion-tool-choice": "framer, framer motion, gsap, spring, ressort, animation library, bibliothèque d'animation, animation, motion",
  "engine-lottie": "lottie, after effects, bodymovin",
  "engine-gifenc loop-export-weight": "gif",
  "engine-remotion engine-motion-canvas video-scene-plan product-demo-capture": "video, vidéo, mp4, film",
  "engine-manim manim-system-diagram": "manim, python, mathématiques, math",
  "engine-konva engine-two": "canvas 2d, dessin, drawing",

  // Pages entières
  "pages saas": "page web, site web, web page, website",
  "dark saas": "site sombre, dark website, dark landing page, dark site",
  "light saas": "site clair, light website, light landing page, light site",
  "saas": "site saas, sites saas, saas site, saas website, saas template, saas landing page, startup, start-up, site de startup, startup website, site marketing, marketing site, marketing website, site de logiciel, software website",
  "pages": "webgl, three.js, 3d site, site 3d, page 3d, futuriste, futuristic, immersive, scrollytelling",
  "page-frontier-lab": "research lab, laboratoire, ai lab, loupe, magnifier",
  "page-watch-atelier": "montre, horlogerie, horloger, watch, watchmaking, luxe, luxury, bijou, jewelry",
  "page-agent-os": "site d'agents ia, ai agent website, ascenseur, elevator, béton, concrete, brutalisme, brutalist",
  "page-ar-headset": "lunettes, lunettes connectées, smart glasses, eyewear, opticien, réalité augmentée, augmented reality, ar, xr, wearable",
  "page-architecture-monograph": "architecture, architecte, architect, cabinet d'architecture, immobilier, real estate, urbanisme",
  "page-biotech-lab": "biotech, biologie, biology, microscope, adn, dna, pharma, médical, medical, healthcare",
  "page-climate-observatory": "climat, climate, nasa, température, écologie, ecology, météo, weather, open data",
  "page-data-documentary": "journalisme, journalism, data story, documentaire, documentary, minard, napoléon, frise historique",
  "page-design-tool": "design tool, outil de design, cao, cad, modélisation, céramique, ceramics, poterie, pottery",
  "page-digital-fashion": "fashion, maison de mode, vêtement, clothing, robe, dress, couture, textile, tissu, cloth",
  "page-drone-launch": "drone, robotique, robotics, titane, titanium",
  "page-edge-cloud": "hébergement, hébergeur, hosting, cloud, edge computing, cdn, infrastructure, carte du monde, world map",
  "page-hypercar-configurator": "voiture, car, automobile, automotive, véhicule, vehicle, configurateur, configurator, concessionnaire",
  "page-modular-synth": "synthétiseur, synthesizer, synth, instrument de musique, musical instrument, web audio",
  "page-motion-studio": "motion studio, studio de création, agence, agency, agence créative, creative agency, showreel, montage vidéo, video editing",
  "page-music-label": "musique, music, label de musique, record label, vinyle, vinyl, disque, platine, turntable, festival, concert, dj",
  "page-neural-audio": "synthèse vocale, text to speech, tts, voice synthesis, chant, singing",
  "page-night-exhibition": "musée, museum, exposition, exhibition, galerie d'art, art gallery, billetterie, lampe torche, flashlight",
  "page-orbital-mission": "fusée, rocket, lanceur, satellite, aérospatial, aerospace, astronomie, ciel, sky, atmosphère",
  "page-product-teardown": "vue éclatée, exploded view, teardown, objectif photo, camera lens, optique, optics, page produit, product page",
  "page-quant-fund": "hedge fund, fonds d'investissement, investment fund, gestion d'actifs, asset management, trading, bourse, stock market, banque, bank",
  "page-shader-playground": "creative coding, raymarching, shadertoy, sdf",
  "page-spatial-ide": "ide, éditeur de code, code editor, outil de développement, developer tool, devtools, debugger, débogueur, papier découpé",
  "page-spatial-marketplace": "marketplace, place de marché, boutique, shop, e-commerce, ecommerce, magasin, panier, cart",

  // Applications complètes
  "kits saas": "template, starter, boilerplate, application, app, modèle de site",
  "kit-analytics-metrics kit-agent-control-room": "dashboard, tableau de bord, analytics, admin",
  "kit-launch-landing landing-proof-page saas": "landing, landing page, hero, page d'accueil, page de vente, site vitrine, homepage",
  "kit-developer-platform": "api, clé api, api key, developer, webhook",
  "kit-developer-platform kit-workspace-settings": "billing, facturation",
  "kit-workspace-settings": "settings, réglages, paramètres, compte, account, membres, members, team, équipe, rôles, roles, rbac, gestion des droits, inviter, invitation, invite members, résilier, résiliation, danger zone",
  "kit-customer-onboarding": "signup flow, sign-up flow, parcours d'inscription, première visite, first run, first visit, user onboarding, activation, booking, booking page, réservation, prise de rendez-vous, calendly, mad libs",
  "kit-collaborative-workspace": "editor, éditeur, notion, document, wiki, rich text, collaboration",
  "kit-agent-control-room": "monitoring, supervision, salle de contrôle",

  // Méthodes de travail
  "data-breach-first-day data-subject-request dpa-review": "rgpd, gdpr, données personnelles, confidentialité, privacy, cnil",
  "data-subject-request": "droit d'accès, effacement, droit à l'oubli, dsar, supprimer mes données",
  "security-boundary-review dependency-adoption-check approval-gate-design": "security, sécurité, owasp, faille, vulnérabilité, vulnerability, contrôle d'accès, access control, audit de sécurité",
  "accessible-journey-check": "accessibilité, accessibility, a11y, wcag, rgaa, lecteur d'écran, screen reader, handicap",
  "form-completion-audit": "checkout, tunnel d'achat, tunnel de commande, abandon de formulaire",
  "contract-first-read dpa-review": "contrat, contract, juridique, legal, clause, avocat",
  "cookie-consent-audit consent-banner": "audit cookies, cookie audit, cookies conformes, cookie compliance, traceur, tracker, eprivacy, har",
  "terms-change-notice": "conditions générales, cgv, cgu, terms of service, terms and conditions, hausse de prix, hausse de tarif, price increase, augmentation de prix",
  "vendor-renewal-review": "fournisseur, supplier, vendor, reconduction, tacite reconduction, préavis, notice period, contract renewal",
  "invoice-chase cash-runway-forecast": "facture, invoice, impayé, relance, paiement, payment",
  "cash-runway-forecast": "trésorerie, cash, runway, comptabilité",
  "structured-hiring-loop first-30-days-plan": "recrutement, recruter, hiring, embauche, candidat",
  "yearly-review-prep difficult-feedback-prep": "entretien annuel, évaluation annuelle, performance review, annual review",
  "employee-offboarding": "offboarding, départ, démission, retraite, solde de tout compte, fin de contrat",
  "search-intent-brief search-indexing-audit": "seo, référencement, article de blog, mots clés, keyword",
  "search-indexing-audit": "indexation, indexing, search console, google, sitemap, plan du site, noindex, canonical, canonique, robots txt, hreflang",
  "public-review-reply": "avis google, avis négatif, trustpilot, réputation, online review",
  "ad-angle-matrix campaign-postmortem": "publicité, ads, annonce, campagne, campaign",
  "email-sequence-audit": "email, courriel, newsletter, emailing",
  "experiment-readout": "ab test, a b test, test a b, expérience, experiment",
  "switch-interview customer-story-interview usability-test-script": "interview, entretien, test utilisateur, user research, recherche utilisateur",
  "incident-first-hour incident-review": "incident, panne, outage",
  "incident-review": "post mortem, postmortem, retour d'expérience, retex, blameless, root cause, cause racine",
  "zero-downtime-migration": "migration, base de données, database, postgres",
  "query-result-audit zero-downtime-migration": "sql, requête, query",
  "dependency-adoption-check": "dépendance, dependency, npm, package, librairie, library",
  "slow-page-diagnosis": "performance, web vitals, lighthouse, lenteur, lent, slow",
  "flaky-test-hunt": "test, flaky",
  "agent-eval-set skill-benchmark-chart": "eval, évaluation, benchmark",
  "meeting-to-decisions": "meeting, réunion, compte rendu",
  "weekly-status-from-evidence": "point hebdomadaire, point de la semaine, rapport d'avancement, avancement, weekly report, weekly update, status report",
  "handover-note employee-offboarding": "passation, passage de relais, relais, relève, congés, vacances, handover, handoff, out of office",
  "process-runbook": "procédure, runbook, sop, process, processus",
  "automation-candidate-pick": "automation, automatisation, automatiser",
  "discovery-call-plan proposal-one-page objection-diagnosis pipeline-truth": "sales, vente, crm, devis, proposition, closing",
  "first-contact-message discovery-call-plan": "prospection, prospecter, prospect, cold email, cold call, outreach, démarchage",
  "negotiation-trade-plan pricing-change": "négociation, négocier, negotiation, remise, rabais, discount",
  "feedback-synthesis difficult-feedback-prep": "feedback, retour client, nps, sondage, survey",
  "positioning-by-alternatives": "positionnement, positioning, concurrence, concurrent",
  "launch-sequence kit-launch-landing": "launch, lancement, product hunt",
  "scope-cut decision-spec": "roadmap, mvp, prd, spec, spécification, cahier des charges",
  "onboarding-first-value first-30-days-plan": "onboarding, activation",
  "refund-decision": "refund, remboursement",
  "ticket-triage help-article-from-tickets": "support, ticket, sav, helpdesk, service client",
  "bug-report-from-customer": "bug, bug report, rapport de bug, bogue",
  "incident-status-message": "message d'incident, message de panne, incident message, outage message, incident communication, panne, outage",
  "constrained-palette theme-switcher token-rescue": "color, couleur, palette, design token, variables css",
  "interface-from-subject dense-screen-hierarchy": "design, maquette, direction artistique",
  "caption-timing": "sous titre, subtitle, caption",
};

/** Une démo reprend un composant, un site emploie ce que d'autres pièces font seules : à égalité, la pièce passe devant. */
export const BOOST = { demos: 0.8, saas: 0.9 };

/** Sans accents, ni majuscules, ni apostrophes. */
export const plain = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/gi, "oe")
    .replace(/[’']/g, " ")
    .toLowerCase();

/** « modales » et « modale » sont un même mot. « focus » et « status » restent entiers. */
const root = (word) => (word.length > 3 ? word.replace(/(?<=[^su])s$/, "").replace(/(?<=au|eu)x$/, "") : word);
const wordsOf = (text) => plain(text).split(/[^a-z0-9]+/).filter(Boolean).map(root);
/** « son » n'y est pas : c'est aussi ce que l'on entend. */
const SMALL = new Set("a an and au aux avec by ce d dans de des du en et est for from in is l la le les mon my of on ou par pour qu que qui sans sur the to un une votre with your".split(" "));

/** Lettres à changer pour passer d'un mot à l'autre. Deux lettres voisines inversées comptent pour une. */
function distance(a, b, most) {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let before = [];
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (same ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    [before, row] = [row, next];
  }
  return row[b.length];
}

/** Les demandes connues, par mot ou par expression : chacune mène à ses cibles, dans l'ordre. */
const known = new Map();
for (const [targets, asked] of Object.entries(ASKED))
  for (const demand of asked.split(",")) {
    const key = wordsOf(demand).join(" ");
    known.set(key, [...(known.get(key) ?? []), ...targets.split(" ")]);
  }
const phrases = [...known.keys()].filter((key) => key.includes(" ")).sort((a, b) => b.length - a.length);

/** Une réponse choisie à la main passe devant un mot du nom. La deuxième, un peu derrière la première. */
const CHOSEN = 12;
/** Sous cette part de la meilleure note, ce n'est plus une réponse, c'est du bruit. */
const NOISE = 0.36;

/**
 * Prépare la recherche dans ces pièces. `parts` : [poids, texte], le nom d'abord. `boost` départage deux pièces aussi proches.
 * La réponse : les pièces de la plus proche à la plus lointaine, les mots corrigés, et ceux dont rien n'approche.
 */
export function createSearch(entries) {
  const pool = entries.map((entry) => {
    const weights = new Map();
    for (const [weight, text] of entry.parts) for (const word of wordsOf(text)) weights.set(word, Math.max(weight, weights.get(word) ?? 0));
    return { entry, weights, direct: 1 / Math.max(1, wordsOf(entry.parts[0]?.[1] ?? "").length) };
  });
  const vocabulary = new Set(pool.flatMap(({ weights }) => [...weights.keys()]));
  const names = new Set(entries.map((entry) => entry.name));
  const titled = new Set(entries.flatMap((entry) => wordsOf(entry.parts[0]?.[1] ?? "")));
  // Les mots que l'on peut proposer à la place d'un mot mal tapé : ceux des noms et des lignes, et ceux que les gens emploient.
  const spelled = [...new Set([...pool.flatMap(({ weights }) => [...weights].filter(([, weight]) => weight >= 6).map(([word]) => word)), ...[...known.keys()].filter((key) => !key.includes(" "))])];

  /** Où mène un mot : des noms de pièces et des mots du catalogue, chacun avec sa part. */
  const lead = (word, share = 1) => {
    const [pieces, tokens] = [new Map(), new Map([[word, share]])];
    for (const [i, target] of (known.get(word) ?? []).entries())
      if (names.has(target)) pieces.set(target, Math.max(pieces.get(target) ?? 0, (CHOSEN - i / 2) * share));
      else for (const token of wordsOf(target)) tokens.set(token, Math.max(tokens.get(token) ?? 0, 0.9 * share));
    return { pieces, tokens };
  };
  const together = (leads) => {
    const [pieces, tokens] = [new Map(), new Map()];
    for (const one of leads) {
      for (const [name, score] of one.pieces) pieces.set(name, Math.max(score, pieces.get(name) ?? 0));
      for (const [token, share] of one.tokens) tokens.set(token, Math.max(share, tokens.get(token) ?? 0));
    }
    return { pieces, tokens };
  };
  /** Un mot connu se lit tel quel. Sinon il est en train de s'écrire : ses suites possibles. Sinon il est mal tapé : le plus proche. */
  const read = (word) => {
    if (word.length > 1 && (vocabulary.has(word) || known.has(word))) return lead(word);
    // Une ou deux lettres ne disent presque rien : seuls les noms répondent.
    const started = (word.length > 2 ? [...new Set([...vocabulary, ...known.keys()])] : [...titled]).filter((w) => w.startsWith(word));
    if (started.length) return together(started.map((w) => (known.has(w) ? lead(w, 0.7) : { pieces: new Map(), tokens: new Map([[w, 0.8]]) })));
    const inside = word.length > 3 ? spelled.filter((w) => w.includes(word)) : [];
    if (inside.length) return together(inside.map((w) => ({ pieces: new Map(), tokens: new Map([[w, 0.5]]) })));
    // On se trompe rarement sur la première lettre, et un mot de quatre lettres ressemble à trop d'autres.
    const most = word.length > 7 ? 2 : word.length > 4 ? 1 : 0;
    const near = most ? spelled.filter((w) => w[0] === word[0]).map((w) => [distance(word, w, most), w]).filter(([n]) => n <= most).sort((a, b) => a[0] - b[0]) : [];
    const best = near.filter(([n]) => n === near[0][0]).map(([, w]) => w);
    return best.length ? { ...together(best.map((w) => lead(w, 0.8))), meant: best[0] } : { pieces: new Map(), tokens: new Map(), missed: word };
  };

  return (query) => {
    let text = ` ${wordsOf(query).join(" ")} `;
    const reads = [];
    for (const phrase of phrases)
      if (text.includes(` ${phrase} `)) {
        text = text.replace(` ${phrase} `, " ");
        reads.push(lead(phrase));
      }
    const rest = text.split(" ").filter(Boolean);
    const words = rest.filter((w) => (w.length > 1 || /\d/.test(w)) && !SMALL.has(w));
    // Une seule lettre, ou un petit mot tout seul : c'est le début d'un mot.
    for (const word of words.length || reads.length ? words : rest) reads.push(read(word));
    if (reads.length === 0) return { hits: [], corrected: [], missed: [] };
    const hits = pool
      .map(({ entry, weights, direct }) => {
        const scores = reads.map(({ pieces, tokens }) => {
          let best = pieces.get(entry.name) ?? 0;
          for (const [token, share] of tokens) best = Math.max(best, share * (weights.get(token) ?? 0));
          return best;
        });
        const found = scores.filter((s) => s > 0).length;
        // Une pièce qui répond à tous les mots passe devant celle qui n'en a qu'un, même dans son nom.
        // Entre deux noms qui contiennent la demande, le plus court est le plus direct.
        return { entry, score: found && (scores.reduce((a, b) => a + b, 0) * (entry.boost ?? 1) + direct) * (found / reads.length) ** 2 };
      })
      .filter((hit) => hit.score > 0)
      .sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name));
    const floor = (hits[0]?.score ?? 0) * NOISE;
    const told = (key) => reads.flatMap((r) => (r[key] ? [r[key]] : []));
    return { hits: hits.filter((hit) => hit.score >= floor).map((hit) => hit.entry), corrected: told("meant"), missed: told("missed") };
  };
}
