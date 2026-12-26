/** La recherche, telle que les gens s'en servent : leurs mots, en français et en anglais, avec leurs fautes. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { pathToFileURL } from "node:url";
import { root } from "../lib-catalog.mjs";
import { find } from "../../packages/mcp/catalog.mjs";
import { openRegistry } from "../../packages/mcp/disk.mjs";
import { ASKED } from "../../packages/mcp/search.mjs";

const items = await openRegistry().items();
const ask = (query) => find(items, query);
const names = (query) => ask(query).items.map((i) => i.name);

/** La demande, et ce qui doit venir en premier. */
const FIRST = `
  modale modal-dialog | boîte de dialogue modal-dialog | tiroir mobile sheet-drawer | menu déroulant action-menu | liste déroulante combo-box | infobulle hint-tooltip
  interrupteur toggle-switch | case à cocher choice-list | champ de texte text-field | formulaire text-field | date picker calendar-picker | fil d'ariane morphing-breadcrumb
  accordéon fluid-accordion | faq fluid-accordion | carrousel picker-carousel | glisser déposer magnetic-dropzone | upload magnetic-dropzone | chargement skeleton-reveal
  tableau data-grid | table avec tri data-grid | kanban kanban-board | arbre file-tree | recherche command-palette | dark mode theme-switcher | tarif pricing-switcher
  graphique bar-chart | camembert share-bar | donut share-bar | courbe line-chart | jauge gauge-meter | nuage de points scatter-chart | entonnoir funnel-chart
  chat message-thread | markdown streaming-markdown | terminal terminal-session | approval card approval-card | thinking orb thinking-orb | workflow agent-flow
  verre optical-glass-prism | dégradé aurora-ribbon-shader | particules kinetic-dot-matrix | flou blur-focus | texte animé word-morph | compteur rolling-number | globe live-globe
  gsap engine-motion | lottie engine-lottie | tableau de bord kit-analytics-metrics | dashboard metrics kit-analytics-metrics | landing page kit-launch-landing | paramètres kit-workspace-settings | membres et rôles kit-workspace-settings | résilier kit-workspace-settings | inscription kit-customer-onboarding | s'inscrire kit-customer-onboarding | sign up kit-customer-onboarding | prise de rendez-vous kit-customer-onboarding | booking page kit-customer-onboarding | sign-up flow kit-customer-onboarding | otp code otp-input
  login sign-in | se connecter sign-in | passkey sign-in | bandeau cookies consent-banner | cookie consent-banner | annonce notice-banner | bannière notice-banner
  recadrer une photo image-cropper | crop image-cropper | photo de profil image-cropper | couleur color-picker | color picker color-picker | pipette color-picker
  renommer inline-edit | edit in place inline-edit | sélection multiple marquee-select | lasso marquee-select | question question-card | clarification question-card
  mémoire memory-list | oublier memory-list | sankey sankey-chart | uptime uptime-strip | page d'état uptime-strip | sla uptime-strip
  halftone dither-image | ascii dither-image | courbes de niveau contour-field | texte en particules particle-text
  état vide empty-state | aucun résultat empty-state | onboarding setup-checklist | thumbs up answer-feedback | prompt suggestions prompt-suggestions | connecteur connector-list
  rgpd data-breach-first-day | facture invoice-chase | recrutement structured-hiring-loop | seo search-intent-brief | ab test experiment-readout | shadcn sillage-shadcn
  accessibilité accessible-journey-check | sécurité security-boundary-review | post-mortem incident-review | indexation search-indexing-audit | checkout form-completion-audit
  prospection first-contact-message | remise negotiation-trade-plan | entretien annuel yearly-review-prep | offboarding employee-offboarding
  horlogerie page-watch-atelier | montre de luxe page-watch-atelier | research lab website page-frontier-lab
  voiture électrique page-hypercar-configurator | car page-hypercar-configurator | fusée page-orbital-mission | musée page-night-exhibition | museum page-night-exhibition | vinyle page-music-label
  architecte page-architecture-monograph | réalité augmentée page-ar-headset | hébergeur page-edge-cloud | marketplace page-spatial-marketplace | vue éclatée page-product-teardown
  fashion page-digital-fashion | climat page-climate-observatory | agence créative page-motion-studio | hedge fund page-quant-fund | adn page-biotech-lab | shadertoy page-shader-playground
  droit d'accès data-subject-request | avis google public-review-reply | avis client quote-ticker
  passation handover-note | handover handover-note | rapport d'avancement weekly-status-from-evidence | weekly report weekly-status-from-evidence | préavis vendor-renewal-review | reconduction vendor-renewal-review
  bug bug-report-from-customer | message de panne incident-status-message | cgv terms-change-notice | price increase terms-change-notice | audit cookies cookie-consent-audit
  un graphique qui montre où les gens partent funnel-chart | liste que l'on réordonne au doigt reorder-list`
  .split(/[|\n]/)
  .map((row) => row.trim())
  .filter(Boolean)
  .map((row) => [row.slice(0, row.lastIndexOf(" ")), row.slice(row.lastIndexOf(" ") + 1)]);

test("les mots courants mènent à la bonne pièce, dans les deux langues", () => {
  const wrong = FIRST.filter(([query, name]) => names(query)[0] !== name).map(([query, name]) => `${query} : ${names(query)[0]} au lieu de ${name}`);
  assert.deepEqual(wrong, []);
});
test("singulier, pluriel, accents et majuscules : la même réponse", () => {
  for (const [a, b] of [["modale", "MODALES"], ["dégradé", "degrades"], ["tableau", "tableaux"], ["onglet", "Onglets"], ["métrique", "metriques"]]) assert.deepEqual(names(a), names(b), `${a}, ${b}`);
});
test("un mot en train de s'écrire répond déjà", () => {
  for (const [typed, name] of [["mod", "modal-dialog"], ["calen", "calendar-picker"], ["formu", "text-field"], ["kan", "kanban-board"]]) assert.ok(names(typed).slice(0, 3).includes(name), `${typed} : ${names(typed).slice(0, 3)}`);
});
test("une faute de frappe se corrige et se dit", () => {
  for (const [typed, read, name] of [["modlae", "modale", "modal-dialog"], ["aproval", "approval", "approval-card"], ["graphiqe", "graphique", "bar-chart"], ["calandrier", "calendrier", "calendar-picker"]]) {
    const { items: found, corrected } = ask(typed);
    assert.deepEqual([corrected, found[0]?.name], [[read], name], typed);
  }
});
test("pas de bruit : un mot contenu dans un autre n'est pas une réponse", () => {
  assert.ok(!names("son").includes("demo-personality-picker-carousel"));
  assert.ok(!names("form").some((n) => /transform|platform/.test(n)));
  // « Ne pas utiliser pour une image fixe » ne fait pas de ce skill une réponse à « image fixe ».
  assert.ok(!names("image fixe").includes("blender-to-web-asset"));
});
test("rien à répondre : une liste vide, jamais tout le catalogue", () => {
  for (const query of ["xyzzy plugh", "عربي", "???", "json xyzzy"]) assert.ok(names(query).length < 5, query);
  assert.deepEqual(ask("bouton qwzx").missed, ["qwzx"]);
  assert.equal(names("   ").length, items.length);
});
test("table des demandes : chaque cible existe", () => {
  const known = new Set(items.map((i) => i.name));
  const lost = Object.keys(ASKED).flatMap((targets) => targets.split(" ")).filter((t) => !known.has(t) && (t.includes("-") || names(t).length === 0));
  assert.deepEqual(lost, []);
});

// Le site n'a pas le registre sous la main : il cherche dans ses propres données. Les réponses doivent rester les mêmes.
const showcase = join(root, "apps/showcase");
let site;
before(async () => {
  const { createServer } = await import(pathToFileURL(createRequire(join(showcase, "package.json")).resolve("vite")).href);
  // Son propre cache : avec celui de `pnpm dev`, un site ouvert pendant les tests perdrait ses paquets préparés et répondrait 504.
  site = await createServer({ root: showcase, configFile: join(showcase, "vite.config.ts"), cacheDir: join(showcase, "node_modules/.vite-tests"), logLevel: "error", server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
});
after(() => site.close());
test("le site et le serveur MCP donnent la même première réponse", async () => {
  const { search } = await site.ssrLoadModule("/src/lib/search.ts");
  const other = FIRST.filter(([, name]) => !name.startsWith("sillage-")).filter(([query]) => search(query).hits[0]?.name !== names(query)[0]).map(([query]) => `${query} : ${search(query).hits[0]?.name} sur le site, ${names(query)[0]} par MCP`);
  assert.deepEqual(other, []);
});
