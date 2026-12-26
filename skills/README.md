<!-- Généré par `pnpm catalog` : modifier les fiches, pas ce fichier. -->

# Skills

Des méthodes de travail pour agents, chacune avec ses cas d'évaluation.

Pour en utiliser un, copier son dossier dans `.claude/skills/` (ou l'équivalent de votre agent).

## Design et motion

| Skill | À quoi il sert |
|---|---|
| [`accessible-journey-check`](./design/accessible-journey-check/SKILL.md) | Vérifie qu'une personne peut finir un parcours précis (acheter, s'inscrire, demander de l'aide) au clavier, au lecteur d'écran, en gros caractères et sur un petit écran, puis classe les défauts par effet sur la personne et corrige à la racine. |
| [`blender-to-web-asset`](./design/blender-to-web-asset/SKILL.md) | Prépare un objet Blender pour une page web avec un budget de poids, de triangles et de textures fixé d'avance, un export glTF contrôlé et une vérification dans la page réelle. |
| [`constrained-palette`](./design/constrained-palette/SKILL.md) | Construit une palette d'interface courte où chaque couleur a un emploi, puis la prouve par le calcul (contraste WCAG sur chaque fond, séparation des séries pour les daltoniens, jour et nuit). |
| [`dense-screen-hierarchy`](./design/dense-screen-hierarchy/SKILL.md) | Remet de la hiérarchie dans un écran chargé (tableau de bord, fiche client, réglages) en partant des décisions prises devant lui, puis en classant, regroupant et retirant, avec un test de lecture en cinq secondes. |
| [`empty-and-error-states`](./design/empty-and-error-states/SKILL.md) | Dresse la liste complète des états d'un écran (vide, partiel, en attente, erreur, interdit, hors ligne, trop plein) et écrit pour chacun ce que l'on voit, ce que l'on dit et ce que l'on peut faire. |
| [`form-completion-audit`](./design/form-completion-audit/SKILL.md) | Reprend un formulaire que les gens abandonnent ou remplissent mal, en retirant les questions que personne n'utilise, en trouvant le champ où l'on part, puis en réglant l'ordre, la saisie au téléphone, les erreurs et la reprise. |
| [`interface-from-subject`](./design/interface-from-subject/SKILL.md) | Conçoit ou reprend une page web en partant du monde du sujet (ses objets, ses documents, son vocabulaire) pour qu'elle ne ressemble pas à une démo générée. |
| [`motion-audit`](./design/motion-audit/SKILL.md) | Audite et corrige les animations d'une interface web, à partir du code puis du navigateur. |
| [`motion-tool-choice`](./design/motion-tool-choice/SKILL.md) | Choisit l'outil d'animation adapté (CSS, Web Animations, Motion, anime.js, Lottie, canvas, Remotion, Motion Canvas, Manim, GIF) d'après la sortie attendue, la personne qui l'animera et le poids acceptable, au lieu de prendre la bibliothèque la plus connue. |
| [`shader-in-product`](./design/shader-in-product/SKILL.md) | Met un shader ou une scène canvas en production dans une interface sans la ralentir ni la vider de son sens. |
| [`token-rescue`](./design/token-rescue/SKILL.md) | Remet de l'ordre dans des couleurs, tailles et espacements éparpillés, en mesurant l'usage réel, en fusionnant ce que l'œil ne distingue pas et en migrant par petits lots vérifiés à l'image. |

## Vidéo et rendu

| Skill | À quoi il sert |
|---|---|
| [`caption-timing`](./video-motion/caption-timing/SKILL.md) | Écrit, découpe et cale des sous-titres lisibles à partir d'une transcription, avec des règles de vitesse, de coupe et de placement, et une vérification chiffrée ligne par ligne. |
| [`loop-export-weight`](./video-motion/loop-export-weight/SKILL.md) | Choisit entre CSS, SVG, WebM, MP4, WebP animé et GIF pour une boucle courte, puis règle taille, cadence et compression jusqu'à tenir un budget de poids mesuré. |
| [`manim-system-diagram`](./video-motion/manim-system-diagram/SKILL.md) | Écrit une scène Manim (Python) pour animer une courbe, une file d'attente, un seuil ou un raisonnement chiffré, avec des valeurs calculées dans le script, une police nommée et un rendu vérifié image par image. |
| [`motion-canvas-explainer`](./video-motion/motion-canvas-explainer/SKILL.md) | Construit un film explicatif avec Motion Canvas (code qui change, trajet d'une requête, architecture) où chaque mouvement correspond à une idée et se cale sur la voix par des événements nommés, pas par des secondes devinées. |
| [`product-demo-capture`](./video-motion/product-demo-capture/SKILL.md) | Prépare et coupe une démonstration filmée d'un vrai produit, avec un compte de démonstration propre, un seul parcours, des clics visibles et des attentes honnêtes. |
| [`remotion-composition`](./video-motion/remotion-composition/SKILL.md) | Écrit ou corrige une composition Remotion qui rend la même vidéo à chaque fois, avec des données passées en props, une durée calculée, des polices et médias chargés à temps, et la question de la licence réglée d'abord. |
| [`video-scene-plan`](./video-motion/video-scene-plan/SKILL.md) | Transforme un message en plan de vidéo minuté, scène par scène, avant d'écrire une ligne de code ou d'enregistrer. |

## Développement

| Skill | À quoi il sert |
|---|---|
| [`agent-eval-set`](./dev/agent-eval-set/SKILL.md) | Construit un petit jeu d'évaluation pour un agent ou un prompt à partir de demandes réelles, avec des critères vérifiables, des pièges et une règle de décision, pour savoir si une modification améliore vraiment le résultat. |
| [`agent-tool-contract`](./dev/agent-tool-contract/SKILL.md) | Conçoit ou corrige les outils qu'un agent IA appelle (fonctions, serveur MCP, API) pour qu'il les choisisse bien, ne répète pas une action et sache quoi faire d'une erreur. |
| [`approval-gate-design`](./dev/approval-gate-design/SKILL.md) | Décide quelles actions d'un agent demandent un accord humain, ce que la demande doit montrer, qui répond, et ce qui se passe sans réponse, en évitant à la fois l'accident et la fatigue des validations. |
| [`context-budget-plan`](./dev/context-budget-plan/SKILL.md) | Décide ce qu'un agent doit avoir en tête, dans quel ordre et à quel moment, avec un budget de jetons chiffré, des documents chargés à la demande et des notes de reprise, au lieu de tout lui donner. |
| [`dependency-adoption-check`](./dev/dependency-adoption-check/SKILL.md) | Évalue une bibliothèque avant de l'adopter, avec des faits vérifiés (licence, entretien, poids réel, surface d'attaque, coût de sortie) et une comparaison avec « l'écrire soi-même » et « ne rien faire ». |
| [`diff-risk-review`](./dev/diff-risk-review/SKILL.md) | Relit un diff dans l'ordre du risque et non des fichiers. |
| [`flaky-test-hunt`](./dev/flaky-test-hunt/SKILL.md) | Trouve pourquoi un test échoue par intermittence, et prouve qu'il est réparé en calculant le nombre de passages nécessaires au lieu de relancer trois fois. |
| [`incident-first-hour`](./dev/incident-first-hour/SKILL.md) | Conduit la première heure d'un incident de production. |
| [`incident-review`](./dev/incident-review/SKILL.md) | Écrit le bilan d'un incident terminé, avec une chronologie sourcée, le temps perdu à chaque phase, plusieurs causes plutôt qu'un coupable, et trois actions au plus qui auraient changé le déroulement. |
| [`security-boundary-review`](./dev/security-boundary-review/SKILL.md) | Vérifie, pour une fonction ou un service, qui a le droit de lire et de faire quoi, et quelle ligne du code le contrôle. |
| [`slow-page-diagnosis`](./dev/slow-page-diagnosis/SKILL.md) | Trouve pourquoi une page paraît lente en séparant réseau, serveur, script et affichage, à partir de mesures de terrain puis d'une trace, et corrige la première cause avant de mesurer à nouveau. |
| [`zero-downtime-migration`](./dev/zero-downtime-migration/SKILL.md) | Découpe un changement de schéma PostgreSQL en étapes déployables sans coupure (ajouter, écrire en double, remplir, basculer, cesser d'écrire, retirer) et repère les verrous dangereux dans le SQL. |

## Marketing

| Skill | À quoi il sert |
|---|---|
| [`ad-angle-matrix`](./marketing/ad-angle-matrix/SKILL.md) | Construit un lot d'annonces qui apprend quelque chose, en croisant des angles réellement différents (douleur, objection, comparaison, preuve, moment) avec le degré de connaissance du public, au lieu de décliner dix fois la même phrase. |
| [`campaign-postmortem`](./marketing/campaign-postmortem/SKILL.md) | Analyse une campagne terminée pour en tirer une décision, en séparant ce qu'elle a causé de ce qui serait arrivé sans elle. |
| [`customer-story-interview`](./marketing/customer-story-interview/SKILL.md) | Prépare l'entretien d'un client content, puis en tire une étude de cas vérifiable, avec la situation d'avant, le moment du choix, un résultat mesuré, une réserve et un accord écrit de publication. |
| [`email-sequence-audit`](./marketing/email-sequence-audit/SKILL.md) | Relit une suite de courriels automatiques comme la personne qui la reçoit, vérifie déclencheurs, chevauchements, consentement et désinscription, retire les messages sans raison et réécrit les autres. |
| [`landing-proof-page`](./marketing/landing-proof-page/SKILL.md) | Écrit ou corrige une page de conversion à partir des preuves disponibles et des objections réelles, dans l'ordre où le visiteur doute. |
| [`launch-sequence`](./marketing/launch-sequence/SKILL.md) | Organise un lancement en ordre inverse, à partir du résultat attendu et de la capacité réelle, avec un public prioritaire, un message par canal, des répétitions, un plan si tout tombe et une mesure à J+7. |
| [`positioning-by-alternatives`](./marketing/positioning-by-alternatives/SKILL.md) | Trouve le positionnement d'un produit en partant de ce que les clients feraient sans lui (tableur, embauche, concurrent, rien), pas d'une liste de qualités. |
| [`search-indexing-audit`](./marketing/search-indexing-audit/SKILL.md) | Trouve pourquoi une page n'apparaît pas dans un moteur de recherche, en ouvrant cinq portes dans l'ordre (trouvée, lue, autorisée, choisie, gardée) et en s'arrêtant à la première fermée, puis groupe les pages par cause au lieu de les traiter une à une. |
| [`search-intent-brief`](./marketing/search-intent-brief/SKILL.md) | Prépare le plan d'une page destinée à la recherche en partant de la tâche que la personne veut finir, de ce que les résultats actuels ne donnent pas et de ce que l'entreprise est seule à savoir. |

## Produit

| Skill | À quoi il sert |
|---|---|
| [`cohort-retention-read`](./produit/cohort-retention-read/SKILL.md) | Construit et lit une table de rétention par cohorte sans se faire piéger par les périodes incomplètes, les petits effectifs et le mélange des segments, puis dit où agir. |
| [`decision-spec`](./produit/decision-spec/SKILL.md) | Écrit une spécification courte qui prend les décisions difficiles au lieu de décrire des écrans. |
| [`experiment-readout`](./produit/experiment-readout/SKILL.md) | Lit un test A/B dans le bon ordre (validité, puis écart et incertitude, puis utilité, puis décision) avec un script qui contrôle la répartition et donne l'intervalle. |
| [`feedback-synthesis`](./produit/feedback-synthesis/SKILL.md) | Transforme un tas de retours clients (tickets, avis, appels, messages) en problèmes classés, avec citations traçables, poids réel et ce que les retours ne disent pas. |
| [`metric-contract`](./produit/metric-contract/SKILL.md) | Fixe la définition d'un indicateur (question, formule, population, moment, source, responsable) pour que deux équipes obtiennent le même nombre, et enquête quand elles ne l'obtiennent pas. |
| [`onboarding-first-value`](./produit/onboarding-first-value/SKILL.md) | Raccourcit le chemin entre l'inscription et le premier résultat utile, en mesurant où les gens s'arrêtent, en repoussant ce qui peut l'être et en partant de leurs vraies données. |
| [`scope-cut`](./produit/scope-cut/SKILL.md) | Réduit un projet trop grand à une première version livrable, en gardant un parcours entier pour une seule personne, en remplaçant le reste par du manuel, et en écrivant ce qui est refusé et quand on y reviendra. |
| [`switch-interview`](./produit/switch-interview/SKILL.md) | Prépare, mène et dépouille un entretien sur un changement réel (achat, abandon, départ) en reconstituant la chronologie et les forces en jeu, sans demander d'avis ni de prédiction. |
| [`usability-test-script`](./produit/usability-test-script/SKILL.md) | Prépare et mène un test d'utilisation avec cinq personnes, à partir de tâches écrites sans vendre la mèche, d'une observation notée par faits et d'un tri par gravité, pour décider quoi corriger cette semaine. |

## Ventes

| Skill | À quoi il sert |
|---|---|
| [`discovery-call-plan`](./ventes/discovery-call-plan/SKILL.md) | Prépare un premier rendez-vous commercial qui aboutit à une décision, même négative. |
| [`first-contact-message`](./ventes/first-contact-message/SKILL.md) | Écrit un premier message à une personne qui n'a rien demandé, à partir d'un fait daté qui la concerne, en cinq phrases, avec une question facile et un moyen de refuser, après avoir vérifié que l'on a le droit de lui écrire. |
| [`negotiation-trade-plan`](./ventes/negotiation-trade-plan/SKILL.md) | Prépare une négociation de prix ou de conditions avec une solution de repli, trois nombres fixés d'avance, l'effet réel d'une remise sur la marge et une liste d'échanges où chaque concession a sa contrepartie. |
| [`objection-diagnosis`](./ventes/objection-diagnosis/SKILL.md) | Trouve ce que veut dire une objection commerciale avant d'y répondre. |
| [`pipeline-truth`](./ventes/pipeline-truth/SKILL.md) | Passe en revue un portefeuille d'affaires et en tire une prévision honnête, en jugeant chaque affaire sur ce que l'acheteur a fait et non sur ce que le vendeur ressent. |
| [`proposal-one-page`](./ventes/proposal-one-page/SKILL.md) | Rédige une proposition commerciale d'une page à partir de ce que le client a réellement dit, avec sa situation, le résultat visé, deux options comparables, ce qui n'est pas compris et la prochaine étape datée. |
| [`renewal-risk-review`](./ventes/renewal-risk-review/SKILL.md) | Repère quatre mois avant l'échéance les clients qui risquent de partir, à partir de signes observables plutôt que d'un score opaque, et prépare pour chacun la conversation utile. |
| [`sales-to-cs-handoff`](./ventes/sales-to-cs-handoff/SKILL.md) | Transmet un client de la vente au suivi sans lui faire répéter son histoire. |

## Données et finance

| Skill | À quoi il sert |
|---|---|
| [`cash-runway-forecast`](./finance/cash-runway-forecast/SKILL.md) | Construit une prévision de trésorerie sur 13 semaines à partir des dates réelles d'encaissement et de paiement, trouve le jour du creux dans trois scénarios, et classe les décisions selon leur délai d'effet. |
| [`chart-form-choice`](./finance/chart-form-choice/SKILL.md) | Choisit la forme juste pour montrer un chiffre (nombre seul, phrase, tableau, barres, ligne, nuage) à partir de la question du lecteur, puis fixe échelle, tri, repère et titre pour ne pas tromper. |
| [`invoice-chase`](./finance/invoice-chase/SKILL.md) | Organise la relance de factures impayées en France, du rappel courtois à la mise en demeure, avec vérification préalable, ton progressif, dates exactes et décision d'arrêter les frais. |
| [`pricing-change`](./finance/pricing-change/SKILL.md) | Prépare un changement de prix ou de formule sans perdre les clients existants. |
| [`query-result-audit`](./finance/query-result-audit/SKILL.md) | Vérifie un chiffre issu d'une requête ou d'un tableur avant qu'il ne parte en réunion, par des recoupements rapides (total connu, doublons, période, jointures, valeurs absentes), et dit ce qui est sûr. |

## Opérations

| Skill | À quoi il sert |
|---|---|
| [`automation-candidate-pick`](./ops/automation-candidate-pick/SKILL.md) | Choisit quelle tâche répétitive automatiser en premier, en mesurant le temps réel, les exceptions et le coût d'une erreur, puis en simplifiant avant d'outiller et en gardant une sortie manuelle. |
| [`handover-note`](./ops/handover-note/SKILL.md) | Passe un sujet à quelqu'un pour une absence, une relève ou un changement de projet, en triant ce qui continue, ce qui attend et ce qui s'arrête, avec les dates qui tomberont entre-temps, ce qui peut mal tourner, ce que la personne peut décider seule et où tout se trouve. |
| [`meeting-to-decisions`](./ops/meeting-to-decisions/SKILL.md) | Transforme des notes ou une transcription de réunion en décisions, tâches avec responsable et date, questions ouvertes et désaccords, en citant la source et sans combler les trous. |
| [`process-runbook`](./ops/process-runbook/SKILL.md) | Transforme un savoir-faire tenu par une personne en procédure qu'une autre exécute sans aide, avec déclencheur, vérifications observables, cas d'arrêt et retour arrière. |
| [`vendor-renewal-review`](./ops/vendor-renewal-review/SKILL.md) | Prépare la décision sur un contrat de fournisseur ou un abonnement avant qu'il ne se reconduise tout seul, avec le dernier jour du préavis calculé, l'usage réel en face des factures, le coût d'un départ, trois choix chiffrés et la lettre prête. |
| [`weekly-status-from-evidence`](./ops/weekly-status-from-evidence/SKILL.md) | Écrit le point de la semaine d'un projet à partir de traces (tickets, livraisons, courriels, chiffres datés), en face de ce qui avait été annoncé, avec les retards dits dès la première semaine, des risques datés et une demande claire à la personne qui lit. |

## Ressources humaines

| Skill | À quoi il sert |
|---|---|
| [`difficult-feedback-prep`](./rh/difficult-feedback-prep/SKILL.md) | Prépare une conversation difficile avec une personne de l'équipe, à partir de faits observés, avec l'effet, une demande claire, l'écoute de sa version et une suite datée, sans piège ni sandwich. |
| [`employee-offboarding`](./rh/employee-offboarding/SKILL.md) | Organise le départ d'une personne, du jour où il est connu jusqu'à trente jours après, avec les dates réelles, la transmission du savoir faite à deux, l'inventaire des accès à transférer puis à couper, le matériel et les papiers de fin de contrat. |
| [`first-30-days-plan`](./rh/first-30-days-plan/SKILL.md) | Prépare l'arrivée d'une nouvelle personne avec les accès avant le premier jour, une première contribution réelle la première semaine, des rendez-vous utiles, des attentes écrites à 30 jours et des questions pour corriger l'accueil. |
| [`structured-hiring-loop`](./rh/structured-hiring-loop/SKILL.md) | Construit un recrutement structuré (résultats attendus, trois ou quatre critères, preuves, échelle décrite, décision séparée de la note) pour comparer des candidats équitablement. |
| [`yearly-review-prep`](./rh/yearly-review-prep/SKILL.md) | Prépare un entretien annuel d'évaluation à partir de faits répartis sur toute l'année, comparés à ce qui avait été demandé par écrit, sans rien découvrir à la personne ce jour-là, puis rédige des objectifs vérifiables et les engagements du manager. |

## Juridique

| Skill | À quoi il sert |
|---|---|
| [`contract-first-read`](./juridique/contract-first-read/SKILL.md) | Fait une première lecture d'un contrat commercial pour une personne non juriste, avec les engagements, l'argent, la durée, la sortie, la responsabilité et les données, en citant chaque article, puis liste les questions à poser à un avocat. |
| [`cookie-consent-audit`](./juridique/cookie-consent-audit/SKILL.md) | Contrôle les cookies et autres traceurs d'un site et la fenêtre qui demande l'accord, en observant ce qui est posé avant tout choix, après un refus, après un accord et après un retrait, puis sépare ce que la règle française exige de ce que la CNIL conseille. |
| [`data-breach-first-day`](./juridique/data-breach-first-day/SKILL.md) | Guide les premières heures après une fuite possible de données personnelles dans l'Union européenne, en contenant sans effacer les preuves, en établissant les faits, en évaluant le risque pour les personnes et en préparant la notification dans les 72 heures. |
| [`data-subject-request`](./juridique/data-subject-request/SKILL.md) | Traite la demande d'une personne qui veut voir, corriger ou faire effacer ses données, avec la date limite calculée, une vérification d'identité mesurée, la recherche partout où les données se trouvent, ce qui se communique, ce qui se garde et pourquoi, et la lettre de réponse. |
| [`dpa-review`](./juridique/dpa-review/SKILL.md) | Relit un accord de sous-traitance de données personnelles (DPA) face à l'article 28 du RGPD, clause par clause avec citation, distingue ce que la loi impose de ce qui se négocie, et propose le texte de remplacement. |
| [`terms-change-notice`](./juridique/terms-change-notice/SKILL.md) | Prépare l'annonce d'un changement de conditions, de prix ou de service à des clients, en cherchant d'abord si le contrat le permet et quelle règle protège ces clients, puis en fixant les dates, le droit de partir et un message qui dit le changement dès la première ligne. |

## Support

| Skill | À quoi il sert |
|---|---|
| [`bug-report-from-customer`](./support/bug-report-from-customer/SKILL.md) | Transforme le récit d'un client (« ça ne marche plus ») en un rapport que l'équipe technique peut reproduire, en séparant ce qui a été vu de ce qui est supposé, avec trois questions au plus, un essai, l'effet réel et la réponse au client. |
| [`help-article-from-tickets`](./support/help-article-from-tickets/SKILL.md) | Écrit un article d'aide à partir de vraies demandes, avec les mots des clients, une réponse dès la première ligne, des étapes essayées, les cas où cela ne marche pas, et une mesure pour savoir s'il a évité des demandes. |
| [`incident-status-message`](./support/incident-status-message/SKILL.md) | Écrit les messages destinés aux clients pendant une panne, du premier au dernier, avec qui est touché, ce qui marche encore, quoi faire en attendant et l'heure du prochain message, sans cause supposée ni retour promis. |
| [`public-review-reply`](./support/public-review-reply/SKILL.md) | Répond à un avis publié, bon ou mauvais, en quatre phrases destinées à ceux qui liront plus tard, après avoir vérifié les faits en privé, sans révéler que l'auteur est client, sans se défendre et sans rien offrir contre un retrait. |
| [`refund-decision`](./support/refund-decision/SKILL.md) | Aide à décider vite et de façon égale d'un remboursement, d'un avoir, d'un échange ou d'un refus, en séparant le droit, la règle de la maison et le geste, puis rédige une réponse claire. |
| [`ticket-triage`](./support/ticket-triage/SKILL.md) | Trie des tickets de support par conséquence et par délai réel plutôt que par ton, repère les incidents cachés derrière plusieurs messages, et rédige une première réponse qui fait avancer. |

Chaque dossier contient `SKILL.md` (la méthode) et `eval.json` (5 demandes, leurs critères, dont un piège). Certains ajoutent un script exécutable. En anglais : [`en/skills`](../en/skills/README.md).
