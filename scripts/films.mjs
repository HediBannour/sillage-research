/**
 * Les tours que filme scripts/make-films.mjs : huit à onze secondes où chaque page fait ce qu'elle a de propre.
 * Des rangs et des rôles, jamais un texte : le même tour sert aux deux langues. Un rang se compte parmi ce qui est à l'écran.
 */
import { siteNames } from "./lib-sites.mjs";

const page = (name, tour, more) => [`page-${name}`, { path: `/preview/pages/${name}?bare`, tour, ...more }];
/** Une application se lit : son film est plus grand, et la caméra s'approche de ce que fait la main. */
const kit = (name, state, tour, more) => [`kit-${name}`, { path: `/preview/kits/${name}?state=${state}`, out: [1200, 750], crf: 36, rate: 560, camera: true, tour, ...more }];
/** Une recette, serrée de plus près que sur sa page. `still` : la seconde qui fait son affiche. `zoom` : de combien la caméra s'en approche. */
const recipe = (engine, id, still, zoom, tour) => [`${engine}-${id}`, { path: `/preview/recipes/${engine}/${id}?mode=dark`, size: [960, 540], out: [960, 540], crf: 34, rate: 380, camera: true, still, tour: async (f) => (await f.look([0.5, 0.5], zoom, { now: true }), tour(f)) }];
const RANGE = "input[type=range]";
/** Un site : son hero, sa démonstration, qui se joue seule dès qu'elle arrive à l'écran, puis ce qu'il montre ensuite. Le film tient dans une carte : il est petit. */
const site = (name) => [`saas-${name}`, { path: `/preview/saas/${name}?bare`, out: [640, 400], crf: 41, rate: 230, tour: async (f) => {
  await f.wait(1.5);
  await f.beatOf("[data-part=demo]", 0, 1.3);
  await f.wait(3.8);
  await f.onward("[data-part=extra], [data-part=features]", 1.4);
  await f.wait(1.4);
} }];

export const FILMS = Object.fromEntries([
  ...siteNames().map(site),
  page("agent-os", async (f) => {
    await f.wait(1.2);
    await f.beat(1, 1.6);
    await f.wait(0.5);
    await f.beat(3, 1.8);
    await f.wait(0.5);
    await f.beat(4, 1.5);
    await f.press("button", { after: 1.1 });
  }),
  page("ar-headset", async (f) => {
    await f.wait(0.5);
    await f.over([0.74, 0.4], { ms: 800 });
    await f.over([0.6, 0.62], { ms: 700 });
    await f.beat(1, 1.5);
    await f.wait(0.3);
    await f.beat(2, 1.3);
    await f.slide(RANGE, [0.12, 0.88], { seconds: 1.6 });
    await f.beat(3, 1.2);
    await f.press("button", { rank: 2, after: 0.8 });
  }),
  page("architecture-monograph", async (f) => {
    await f.wait(0.4);
    await f.slide(RANGE, [0.1, 0.92], { seconds: 2.4 });
    await f.beat(1, 1.6);
    await f.wait(0.5);
    await f.beat(2, 1.5);
    await f.wait(0.5);
    await f.beat(3, 1.4);
    await f.wait(0.6);
  }),
  page("biotech-lab", async (f) => {
    await f.wait(0.9);
    await f.beat(1, 1.6);
    await f.wait(0.2);
    await f.beat(2, 1.6);
    await f.press("button", { after: 1.7 });
    await f.beat(3, 1.4);
    await f.wait(0.8);
  }),
  page("climate-observatory", async (f) => {
    await f.wait(1);
    await f.beat(1, 1.6);
    await f.wait(0.3);
    await f.beat(3, 1.8);
    await f.beat(4, 1.3);
    await f.beat(5, 1.3);
    await f.slide(RANGE, [0.3, 0.95], { seconds: 1.8 });
    await f.wait(0.4);
  }, { settle: 2800 }), // Les lames mettent 2,6 secondes à pousser.
  page("data-documentary", async (f) => {
    await f.wait(1);
    await f.beat(1, 1.5);
    await f.wait(0.3);
    await f.beat(2, 1.5);
    await f.beat(4, 1.8);
    await f.beat(6, 1.8);
    await f.beat(8, 1.6);
    await f.wait(0.6);
  }),
  page("design-tool", async (f) => {
    await f.wait(0.5);
    await f.drag("[data-part^='at-']", [[70, 0], [-40, 0]], { rank: 2, seconds: 1.8 });
    await f.beat(1, 1.6);
    await f.wait(0.4);
    await f.beat(2, 1.4);
    await f.wait(0.4);
    await f.beat(3, 1.6);
    await f.wait(1);
  }),
  page("digital-fashion", async (f) => {
    await f.wait(1);
    await f.beat(1, 1.7);
    await f.wait(0.4);
    await f.beat(2, 1.5);
    await f.press("button", { after: 1.5 });
    await f.beat(4, 1.6);
    await f.wait(0.7);
    await f.press("label:has([name=fabric])", { rank: 4, after: 1.3 });
  }),
  page("drone-launch", async (f) => {
    await f.wait(1);
    await f.beat(1, 1.5);
    await f.slide(RANGE, 0.66, { seconds: 1.3 });
    await f.wait(0.6);
    await f.beat(2, 1.5);
    await f.wait(0.5);
    await f.beat(3, 1.7);
    await f.wait(1);
  }),
  page("edge-cloud", async (f) => {
    await f.wait(0.9);
    await f.beat(1, 1.6);
    await f.press("button", { rank: 4, after: 0.9 });
    await f.beat(2, 1.3);
    await f.slide(RANGE, 0.7, { seconds: 1.4 });
    await f.beat(3, 1.3);
    await f.wait(1.2);
  }),
  page("frontier-lab", async (f) => {
    await f.wait(1.6);
    await f.scroll(800, 1.4);
    await f.press("#work button", { after: 1.2 });
    await f.beatOf("section", 2, 1.4);
    await f.press("button", { rank: -1, after: 1.4 });
  }),
  page("hypercar-configurator", async (f) => {
    await f.wait(0.9);
    await f.beat(1, 1.4);
    await f.slide(RANGE, 0.92, { seconds: 0.9 });
    await f.wait(0.2);
    await f.beat(2, 1.2);
    await f.press("#color button", { rank: 1, after: 0.6 });
    await f.press("#color button", { rank: 0, ms: 300, after: 0.3 });
    await f.slide(RANGE, 0.72, { seconds: 1.2 });
    await f.beat(3, 1.3);
    await f.wait(0.5);
  }),
  page("modular-synth", async (f) => {
    await f.press("[data-lamp]", { after: 0.5 });
    await f.drag("[data-socket='rest.in']", ["[data-socket='source.note']"], { seconds: 1.1 });
    await f.wait(0.5);
    await f.beat(1, 1.4);
    await f.drag("[role=slider]", [[0, -70]], { rank: 2, seconds: 0.6 });
    await f.beat(2, 1.4);
    await f.across("button[data-cap]:not([data-lamp])", 1, 2);
    await f.press("button[data-cap]:not([data-lamp])", { rank: 1, after: 1.6 });
  }),
  page("motion-studio", async (f) => {
    await f.wait(1.5);
    await f.beat(1, 1.5);
    await f.wait(0.4);
    await f.beat(2, 1.5);
    await f.wait(0.4);
    await f.beat(3, 1.5);
    await f.wait(0.4);
    await f.beat(4, 1.5);
    await f.wait(0.6);
  }),
  page("music-label", async (f) => {
    await f.wait(1.2);
    await f.beat(1, 1.5);
    await f.wait(0.4);
    await f.beat(2, 1.4);
    await f.wait(0.3);
    await f.beat(3, 1.4);
    await f.wait(0.3);
    await f.beat(4, 1.4);
    await f.wait(0.3);
    await f.beat(7, 1.8);
    await f.wait(0.6);
  }),
  page("neural-audio", async (f) => {
    await f.press("button", { after: 1.5 });
    await f.beat(1, 1.6);
    await f.press("button", { rank: 2, after: 1.1 });
    await f.beat(2, 1.6);
    await f.press("button", { rank: 0, after: 0.6 });
    await f.press("button", { rank: 2, after: 0.6 });
    await f.press("button", { rank: 4, after: 0.6 });
  }),
  page("night-exhibition", async (f) => {
    await f.over([0.22, 0.3], { ms: 900 });
    await f.over([0.82, 0.46], { ms: 1500 });
    await f.beat(1, 1.4);
    await f.slide(RANGE, [0.05, 0.9], { seconds: 1.8 });
    await f.beat(2, 1.4);
    await f.press("main button", { after: 1.4 });
  }),
  page("orbital-mission", async (f) => {
    await f.wait(1);
    await f.beat(1, 1.6);
    await f.wait(0.2);
    await f.beat(2, 1.6);
    await f.wait(0.2);
    await f.beat(3, 1.6);
    await f.wait(0.3);
    await f.beat(4, 1.5);
    await f.wait(0.2);
    await f.beat(5, 1.4);
    await f.slide(RANGE, 0.9, { seconds: 1 });
  }),
  page("product-teardown", async (f) => {
    await f.wait(0.8);
    await f.beat(1, 1.8);
    await f.wait(0.5);
    await f.beat(2, 1.6);
    await f.slide(RANGE, 0.85, { seconds: 1 });
    await f.beat(3, 1.5);
    await f.press("button", { rank: 6, after: 0.6 });
    await f.press("button", { rank: 1, after: 0.6 });
  }),
  page("quant-fund", async (f) => {
    await f.wait(0.9);
    await f.beat(1, 1.6);
    await f.slide(RANGE, 0.9, { seconds: 1 });
    await f.slide(RANGE, 0.12, { rank: 1, seconds: 1 });
    await f.beat(2, 1.4);
    await f.wait(0.7);
    await f.beat(3, 1.4);
    await f.wait(0.8);
  }),
  page("shader-playground", async (f) => {
    await f.wait(0.4);
    await f.drag("[role=slider]", [[150, 0], [-90, 0]], { seconds: 2 });
    await f.beat(2, 1.7);
    await f.drag("[role=slider]", [[130, 0]], { seconds: 1.1 });
    await f.beat(5, 2);
    await f.press("button", { rank: 1, after: 0.8 });
    await f.press("button", { rank: 3, after: 0.8 });
  }),
  page("spatial-ide", async (f) => {
    await f.wait(1);
    await f.beat(1, 1.5);
    await f.wait(0.4);
    await f.beat(2, 1.5);
    await f.wait(0.2);
    await f.beat(3, 1.4);
    await f.beat(4, 1.4);
    await f.press("button", { after: 0.8 });
    await f.beat(5, 1.6);
    await f.wait(0.8);
  }),
  page("spatial-marketplace", async (f) => {
    await f.wait(0.9);
    await f.beat(1, 1.5);
    await f.press("section button", { after: 1.2 });
    await f.beat(2, 1.4);
    await f.press("section button", { rank: 1, after: 1 });
    await f.beat(3, 1.3);
    await f.beat(5, 1.8);
    await f.wait(0.7);
  }),
  page("watch-atelier", async (f) => {
    await f.wait(1.3);
    await f.beat(1, 1.7);
    await f.wait(0.5);
    await f.beat(2, 1.6);
    await f.wait(0.5);
    await f.beat(3, 1.5);
    await f.press("button", { after: 1.2 });
    await f.beat(4, 1.3);
    await f.slide(RANGE, 0.1, { seconds: 1 });
  }),
  kit("agent-control-room", "live", async (f) => {
    await f.wait(0.5);
    await f.look([0.5, 0.29], 1.85);
    await f.press("button", { rank: 6, ms: 800, held: 1.45, after: 0.5 });
    await f.look([0.5, 0.38], 1.7);
    await f.hide();
    await f.wait(1.6);
    await f.look();
    await f.press("button", { rank: 2, ms: 800, after: 0.4 });
    await f.look([0.5, 0.3], 1.7);
    await f.wait(1.2);
    await f.look();
    await f.wait(0.5);
  }),
  kit("analytics-metrics", "live", async (f) => {
    await f.wait(0.4);
    await f.look([0.36, 0.74], 1.7);
    await f.over("[role=slider]", { at: [0.1, 0.5], ms: 700 });
    await f.look([0.72, 0.74], 1.7);
    await f.over("[role=slider]", { at: [0.86, 0.45], ms: 1500 });
    await f.look([0.72, 0.3], 1.7);
    await f.press("[data-chip=ads]", { ms: 700, after: 1.2 });
    await f.look();
    await f.press("button", { rank: 1, ms: 800, after: 0.3 });
    await f.look([0.48, 0.4], 1.6);
    await f.over([0.42, 0.33], { ms: 700 });
    await f.over([0.66, 0.36], { ms: 1100 });
    await f.look();
    await f.wait(0.6);
  }),
  kit("collaborative-workspace", "live", async (f) => {
    await f.wait(0.5);
    await f.look([0.84, 0.3], 2);
    await f.drag("[data-handle]", [[0, -132]], { rank: 3, ms: 800, seconds: 1 });
    await f.wait(0.3);
    await f.look([0.55, 0.34], 1.5);
    await f.press("textarea", { rank: 4, at: [0.98, 0.5], ms: 700 });
    await f.key("End");
    await f.key("Enter", 0.2);
    await f.type(f.say("Prévenir le gardien", "Tell the caretaker"));
    await f.wait(0.6);
    await f.look([0.5, 0.26], 1.8);
    await f.key("Control+k", 0.7);
    await f.type("budg", 0.1);
    await f.wait(0.3);
    await f.look();
    await f.key("Enter", 1.1);
  }),
  kit("customer-onboarding", "draft", async (f) => {
    await f.wait(0.4);
    await f.look([0.3, 0.32], 1.7);
    await f.press("input[name=service]", { ms: 700 });
    await f.type(f.say("un réglage de freins", "a brake check"), 0.05);
    await f.press("label:has([type=checkbox])", { rank: 1, after: 0.4 });
    await f.press("button[type=submit]", { after: 0.5 });
    await f.type("elise@velos.example", 0.04);
    await f.key("Enter", 0.7);
    await f.type("482913", 0.09);
    await f.wait(0.5);
    await f.hide();
    await f.look();
    await f.wait(1.7);
  }),
  kit("developer-platform", "live", async (f) => {
    await f.look([0.4, 0.36], 1.7);
    await f.wait(1.1);
    await f.look([0.6, 0.3], 1.6);
    await f.press("button", { rank: 4, ms: 700, after: 0.9 });
    await f.look();
    await f.press("button", { rank: 2, ms: 800, after: 0.2 });
    await f.look([0.46, 0.4], 1.6);
    await f.over("[role=slider]", { at: [0.2, 0.6], ms: 700 });
    await f.over("[role=slider]", { at: [0.86, 0.5], ms: 1200 });
    await f.look([0.84, 0.3], 1.9);
    await f.press("button", { rank: -1, ms: 700, after: 1.1 });
    await f.look();
    await f.wait(0.6);
  }),
  kit("launch-landing", "live", async (f) => {
    await f.wait(1.3);
    await f.beatOf("#principle", 0, 2.2, 0.25);
    await f.beatOf("#principle", 0, 2.4, 0.9);
    await f.wait(0.4);
    await f.beatOf("#proof", 0, 1.6);
    await f.wait(0.4);
    await f.beatOf("#pricing", 0, 1.4);
    await f.wait(0.8);
  }, { camera: false }),
  kit("workspace-settings", "owner", async (f) => {
    await f.wait(0.4);
    await f.roll("main", 400, 0.9);
    await f.look([0.53, 0.64], 1.75);
    await f.press("button[aria-expanded]", { ms: 700, after: 0.3 });
    await f.slide(RANGE, [0.36, 0.62, 0.86], { seconds: 2.6 });
    await f.drag("[role=slider]", [[-70, 40]], { at: [0.7, 0.3], seconds: 0.7 });
    await f.press("button[aria-expanded]", { after: 0.1 });
    await f.look();
    await f.press("a[href]", { rank: 1, ms: 800, after: 1.3 });
  }),
  recipe("motion", "spring-tray", 1.9, 1.7, async (f) => {
    await f.wait(0.6);
    await f.press("button", { after: 1.6 });
    await f.press("button", { ms: 200, after: 0.35 });
    await f.press("button", { ms: 100, after: 1.4 });
    await f.press("button", { ms: 200, after: 1 });
  }),
  recipe("anime", "blueprint-draw", 3.6, 1.6, async (f) => {
    await f.press("button", { at: [0.62, 0.7], ms: 60 });
    await f.hide();
    await f.wait(4.6);
  }),
  recipe("tweenjs", "parcel-queue", 2.4, 1.45, async (f) => {
    await f.wait(6.4);
  }),
  recipe("lottie", "wait-then-check", 3.3, 2.1, async (f) => {
    await f.wait(1.8);
    await f.press("button", { after: 2.4 });
  }),
  recipe("gifenc", "loop-to-gif", 3.2, 1.9, async (f) => {
    await f.wait(0.8);
    await f.press("button", { after: 3.6 });
  }),
  recipe("konva", "seating-plan", 2.2, 1, async (f) => {
    await f.wait(0.2);
    await f.look([0.72, 0.36], 1.9);
    await f.drag([0.84, 0.294], [[-192, 10]], { seconds: 1 });
    await f.wait(0.3);
    for (let n = 0; n < 2; n++) await f.press([0.64, 0.312], { ms: 60, held: 0.06 });
    await f.wait(0.5);
    await f.look();
    await f.drag([0.566, 0.561], [[-62, 112]], { seconds: 0.9 });
    await f.wait(1);
  }),
  recipe("affectui", "approval-in-run", 0.4, 1.12, async (f) => {
    await f.look([0.3, 0.5], 1.75, { now: true });
    await f.wait(0.5);
    await f.press("button", { held: 1.45, after: 0.3 });
    await f.look([0.5, 0.36], 1.12);
    await f.wait(1.3);
  }),
  recipe("lume", "card-space", 1.1, 1.7, async (f) => {
    await f.over([0.28, 0.36], { ms: 900 });
    await f.over([0.72, 0.4], { ms: 1500 });
    await f.over([0.6, 0.68], { ms: 900 });
    await f.over([0.36, 0.5], { ms: 900 });
  }),
  recipe("ola", "pointer-tail", 1.3, 1.25, async (f) => {
    await f.over([0.24, 0.3], { ms: 700 });
    await f.over([0.76, 0.34], { ms: 900 });
    await f.over([0.34, 0.7], { ms: 900 });
    await f.over([0.7, 0.72], { ms: 700 });
    await f.over([0.5, 0.4], { ms: 700 });
    await f.wait(0.5);
  }),
  recipe("shifty", "counter-tween", 0.4, 2, async (f) => {
    await f.wait(0.4);
    await f.press("button", { rank: 1, after: 1.2 });
    await f.press("button", { rank: 2, ms: 300, after: 1.2 });
    await f.press("button", { rank: 0, ms: 300, after: 1.2 });
  }),
  recipe("two", "emblem", 0.4, 1.12, async (f) => {
    await f.wait(0.5);
    for (let n = 0; n < 4; n++) await f.press("button", { ms: n ? 80 : 450, after: 1 });
  }),
]);
