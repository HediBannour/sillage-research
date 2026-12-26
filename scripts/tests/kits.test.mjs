/** La logique des kits : tâches d'agents, mesures, clés, factures, pages et couleurs. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { readKits, root } from "../lib-catalog.mjs";
import { load } from "./load-component.mjs";

const kit = (path) => load(`packages/saas-kits/${path}`);
const { budgetOf, logOf, sortRuns, traceOf } = await kit("agent-control-room/src/runs.ts");
const { PLAYS, advance, haltAt, sampleEngine, statusOf, totalOf, viewOf } = await kit("agent-control-room/src/sample.ts");
const { MEASURE_IDS, MEASURES, measure } = await kit("analytics-metrics/src/source.ts");
const { sampleDays } = await kit("analytics-metrics/src/sample.ts");
const { toCsv } = await kit("analytics-metrics/src/csv.ts");
const { PLANS, bestPlan, costOf, monthOf, projected } = await kit("developer-platform/src/billing.ts");
const { makeKey, partsOf } = await kit("developer-platform/src/keys.ts");
const { USAGE } = await kit("developer-platform/src/sample.ts");
const { receive } = await kit("developer-platform/src/use-traffic.ts");
const { snippet } = await kit("developer-platform/src/docs-page.tsx");
const { orderTasks, reduce } = await kit("collaborative-workspace/src/pages.ts");
const { createOutbox, fold } = await kit("collaborative-workspace/src/outbox.ts");
const { PLANS: OFFERS } = await kit("launch-landing/src/content.ts");
const { fromHsl, gapOf, labOf, meanGap, shownAs } = await kit("launch-landing/src/color.ts");
const { can, effectOf, holders, refusalOf } = await kit("workspace-settings/src/people.ts");
const { idleOf, SEAT, seatsOf, untilNext } = await kit("workspace-settings/src/plan.ts");
const { PAGES, placeOf, SETTINGS } = await kit("workspace-settings/src/settings.ts");
const { sampleSpace } = await kit("workspace-settings/src/sample.ts");
const { inkOn } = await kit("workspace-settings/src/space-page.tsx");
const { BLANK, change, closings, hour, LENGTHS, longDay, missingIn, openDays, OPENINGS, outside, perWeek, slotsOf, slugOf, WEEK } = await kit("customer-onboarding/src/slots.ts");
const { contrastOf } = await load("packages/ui/lib/color.ts");

const kits = readKits();
const sourcesOf = (name) => {
  const folder = join(root, "packages/saas-kits", name, "src");
  return readdirSync(folder).map((file) => ({ file, text: readFileSync(join(folder, file), "utf8") }));
};
test("mode d'emploi : tout ce qu'il cite existe, là où il le dit", () => {
  const wrong = kits.flatMap(({ name, launch }) => {
    const sources = sourcesOf(name);
    const all = sources.map((s) => s.text).join("\n");
    return launch.flatMap((step) => {
      const cited = [...step.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
      const files = cited.filter((c) => /^[\w-]+\.tsx?$/.test(c));
      const lost = files.filter((f) => !sources.some((s) => s.file === f)).map((f) => `${name} : pas de fichier ${f}`);
      // Une étape qui ne nomme qu'un fichier parle de lui : ses autres noms doivent s'y trouver, ou dans l'entrée du kit.
      const where = sources.filter((s) => s.file === "app.tsx" || (files.length === 1 && files[0] !== "sample.ts" ? s.file === files[0] : true)).map((s) => s.text).join("\n");
      const names = cited.filter((c) => !files.includes(c)).flatMap((c) => c.replace(/"[^"]*"/g, "").match(/[A-Za-z_]\w+/g) ?? []);
      return [...lost, ...names.filter((n) => !new RegExp(`\\b${n}\\b`).test(where)).map((n) => `${name} : « ${n} » n'est pas dans ${files.join(", ") || "le kit"}${new RegExp(`\\b${n}\\b`).test(all) ? ", mais ailleurs dans le kit" : ""}`)];
    });
  });
  assert.deepEqual(wrong, []);
});
test("données d'exemple : un seul fichier à supprimer, que seule l'entrée du kit importe", () => {
  const wrong = kits.flatMap(({ name }) => sourcesOf(name).filter(({ file, text }) => file !== "app.tsx" && /from "\.\/sample"/.test(text)).map(({ file }) => `${name}/${file}`));
  assert.deepEqual(wrong, []);
  assert.ok(kits.every(({ name }) => sourcesOf(name).some((s) => s.file === "sample.ts")));
});
test("page de lancement : aucun mot de vente hors de content.ts", () => {
  // Du texte entre deux balises, ou un attribut lu par quelqu'un.
  const words = /(?<!=)>\s*[^<>{}=;()]*[a-zà-ÿ]{3,}[^<>{}=;()]*<|(?:label|title|placeholder|alt)="[^"]*[a-zà-ÿ]{3,}/gi;
  const wrong = sourcesOf("launch-landing").filter((s) => s.file.endsWith(".tsx")).flatMap(({ file, text }) => [...text.matchAll(words)].map((m) => `${file} : ${m[0].trim().slice(0, 60)}`));
  assert.deepEqual(wrong, []);
});
test("offres : payer à l'année coûte moins cher par mois, et le total annuel ne passe pas pour un prix mensuel", () => {
  for (const { name, monthly, yearly } of [...PLANS, ...OFFERS]) assert.ok(monthly === 0 ? yearly === 0 : yearly < monthly && yearly > monthly * 0.6, `${name} : ${yearly} par mois à l'année, ${monthly} au mois`);
});

const payment = PLAYS.find((p) => p.script.halt?.kind === "approval");

test("tâche : elle s'arrête d'elle-même à l'accord, et n'avance plus sans réponse", () => {
  const at = advance({ ...payment, clock: 0, waited: 0 }, 1e9);
  assert.equal(at.clock, haltAt(payment.script));
  assert.equal(statusOf(at), "waiting");
  const later = advance(at, 60_000);
  assert.equal(later.clock, at.clock, "le travail est suspendu");
  assert.equal(later.waited, 60_000, "l'attente grandit");
});
test("tâche : l'attente ne coûte rien, et un refus est définitif", () => {
  const at = advance({ ...payment, clock: 0, waited: 0 }, 1e9);
  const cost = (play) => budgetOf(viewOf(play))[0].used;
  assert.equal(cost(at), cost(advance(at, 3_600_000)));
  const refused = { ...at, refused: true };
  assert.equal(advance(refused, 5_000), refused);
});
test("tâche : une fois l'accord donné, elle va au bout et pas plus loin", () => {
  const end = advance({ ...advance({ ...payment, clock: 0, waited: 0 }, 1e9), resumed: true }, 1e9);
  assert.equal(statusOf(end), "done");
  assert.equal(end.clock, totalOf(end.script));
  const run = viewOf(end);
  const spans = traceOf(run);
  assert.ok(spans.every((s) => s.start <= run.now && (s.end ?? run.now) >= s.start), "aucune étape à l'envers");
  assert.ok(spans.slice(1).every((s) => spans.some((p) => p.id === s.parentId)), "chaque étape a une mère");
  assert.equal(logOf(run).length, 2 * (spans.length - 1), "une ligne au départ, une à l'arrivée");
});
test("tâche : ce qui attend une réponse passe devant, et l'avenir ne se montre pas", () => {
  const { runs } = sampleEngine("live").read();
  const order = sortRuns(runs).map((r) => r.status);
  assert.equal(order[0], "waiting");
  assert.ok(order.indexOf("failed") < order.indexOf("running"));
  for (const run of runs) assert.ok(run.spans.every((s) => s.start <= run.now), run.title);
});
test("moteur : il prévient, change ce qu'on lui demande, et refuse hors ligne", async () => {
  const engine = sampleEngine("live");
  let told = 0;
  const stop = engine.follow(() => told++);
  const waiting = engine.read().runs.find((r) => r.status === "waiting");
  const get = (id) => engine.read().runs.find((r) => r.id === id);
  const before = engine.read();
  assert.equal(engine.read(), before, "rien n'a bougé : le même objet");
  await engine.resume(waiting.id);
  assert.equal(get(waiting.id).status, "running");
  assert.ok(told >= 1 && engine.read() !== before);
  const sum = (run) => run.memory.reduce((n, p) => n + p.tokens, 0);
  const full = sum(get(waiting.id));
  await engine.forget(waiting.id, "files");
  assert.ok(sum(get(waiting.id)) < full, "une pièce retirée libère de la place");
  const cap = get(waiting.id).limits[1].max;
  await engine.raise(waiting.id, "time");
  assert.notEqual(get(waiting.id).limits[1].max, cap);
  const id = await engine.start("Essai");
  assert.deepEqual([get(id).title, get(id).status], ["Essai", "queued"]);
  await engine.stop(id);
  assert.equal(get(id).status, "stopped");
  stop();
  const cut = sampleEngine("offline");
  assert.equal(cut.read().link, "lost");
  await assert.rejects(() => cut.stop(cut.read().runs[0].id), /Connexion perdue/);
});

test("mesures : filtrer par origine se recompose en un total exact", () => {
  const days = sampleDays();
  const all = measure(days, { period: 30, channels: [], plans: [] });
  const apart = ["search", "word", "ads", "partners"].map((c) => measure(days, { period: 30, channels: [c], plans: [] }));
  const sum = (key) => Math.round(apart.reduce((n, m) => n + m.now[key], 0));
  assert.equal(sum("revenue"), Math.round(all.now.revenue));
  assert.equal(sum("paid"), all.now.paid);
  assert.equal(all.points.length, 30);
  assert.equal(all.byChannel.reduce((n, c) => n + c.value, 0), all.now.paid);
});
test("mesures : un taux est un rapport de totaux, pas une moyenne de taux", () => {
  const day = (trials, paid, date) => ({ date, channel: "search", plan: "month", visits: 0, trials, active: 0, paid, lost: 0, revenue: 0 });
  const end = Date.UTC(2026, 10, 30);
  const { now } = measure([day(100, 10, end - 86_400_000), day(10, 10, end)], { period: 30, channels: [], plans: [] });
  assert.equal(Math.round(now.rate * 10) / 10, 18.2);
});
test("mesures : chaque ligne de MEASURES est calculée partout", () => {
  const { now, before, points } = measure(sampleDays(), { period: 90, channels: [], plans: [] });
  for (const values of [now, before, points[0].values]) assert.deepEqual(Object.keys(values), MEASURE_IDS);
  assert.deepEqual(MEASURE_IDS, Object.keys(MEASURES));
});
test("export : le tableur n'exécute rien et ne perd rien", () => {
  const csv = toCsv([['=HYPERLINK("x")', "Lille; Nord", 12, 18.18181818, -4]]);
  assert.ok(csv.startsWith("\uFEFF"));
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`), csv);
  assert.ok(csv.endsWith('"Lille; Nord";12;18,18;-4'), csv);
  assert.ok(toCsv([["Lyon, Est", 18.18181818, -4]], "en-US").endsWith('"Lyon, Est",18.18,-4'), "là où la virgule sépare les colonnes");
});

test("offres : la moins chère à chaque volume, et l'essai ne déborde jamais", () => {
  assert.equal(bestPlan(1_000).id, "trial");
  assert.equal(costOf(PLANS[0], 5_001), null);
  for (const calls of [0, 5_000, 5_001, 150_000, 287_500, 400_000, 2_000_000]) {
    const best = costOf(bestPlan(calls), calls);
    assert.ok(PLANS.every((p) => (costOf(p, calls) ?? Infinity) >= best), String(calls));
  }
});
test("usage : le mois se prolonge au rythme des jours finis, et les appels en direct comptent", () => {
  const steady = Array.from({ length: 21 }, () => 10_000);
  assert.equal(projected([...steady, 0], 31), 310_000, "aujourd'hui commence à peine");
  assert.equal(projected([...steady, 14_000], 31), 314_000, "aujourd'hui dépasse déjà un jour ordinaire");
  assert.equal(projected([400], 31), 12_400, "le premier jour");
  assert.equal(projected([], 31), 0);
  const calm = monthOf(USAGE, {});
  const live = monthOf(USAGE, { Suivi: 5 });
  assert.equal(live.used, calm.used + 5);
  assert.deepEqual([calm.name, calm.next, calm.rows[0].label], ["décembre", "1er janvier", "1 déc."]);
  const call = { id: "1", at: 0, method: "GET", path: "/", status: 200, ms: 1, endpoint: "Suivi" };
  const after = [call, { ...call, status: 503 }].reduce(receive, { calls: [], billed: {} });
  assert.deepEqual([after.calls.length, after.billed], [2, { Suivi: 1 }], "un échec de notre fait ne se facture pas");
});
test("clés : assez longues, jamais ambiguës, et seuls quatre signes restent affichés", () => {
  const keys = Array.from({ length: 200 }, () => makeKey("live"));
  assert.equal(new Set(keys).size, 200);
  for (const key of keys) assert.match(key, /^relais_live_[A-HJ-NP-Za-hjkm-z2-9]{28}$/);
  const { start, end } = partsOf(keys[0]);
  assert.equal(start, "relais_live_");
  assert.equal(end.length, 4);
});
test("documentation : chaque exemple porte la clé, et le JavaScript se lit", () => {
  const guide = { path: "/v1/labels", body: { from: "44000", weight: 2.4 } };
  for (const language of ["curl", "js", "python"]) assert.ok(snippet(guide, language, "relais_test_abc").includes("relais_test_abc"), language);
  assert.doesNotThrow(() => new Function(`return async () => { ${snippet(guide, "js", "k")} }`));
  assert.ok(!snippet({ path: "/v1/tracking/1" }, "js", "k").includes("POST"));
});

const page = { id: "p", folder: "f", title: "T", blocks: [{ id: "a", kind: "text", text: "Bonjour" }, { id: "b", kind: "task", text: "Un" }, { id: "c", kind: "text", text: "Entre" }, { id: "d", kind: "task", text: "Deux" }] };
const blocks = (change) => reduce([page], { page: "p", ...change })[0].blocks;
test("page : couper puis recoller rend le texte de départ", () => {
  const cut = reduce([page], { do: "split", page: "p", block: "a", at: 3, id: "n" });
  assert.deepEqual(cut[0].blocks.slice(0, 2).map((b) => b.text), ["Bon", "jour"]);
  assert.deepEqual(reduce(cut, { do: "join", page: "p", block: "n" })[0].blocks, page.blocks);
});
test("page : un signe en début de ligne change sa nature, et disparaît", () => {
  const { kind, text } = blocks({ do: "write", block: "a", text: "[] Appeler" })[0];
  assert.deepEqual([kind, text], ["task", "Appeler"]);
});
test("page : ranger les tâches ne déplace pas le texte qui les entoure", () => {
  assert.deepEqual(orderTasks(page.blocks, ["d", "b"]).map((b) => b.id), ["a", "d", "c", "b"]);
  assert.equal(orderTasks(page.blocks, ["disparue", "d", "b"]).length, 4);
});
const typed = (text, more = {}) => ({ do: "write", page: "p", block: "a", text, ...more });
test("envoi : une ligne tapée part en un seul changement, sans perdre ce qui change sa nature", () => {
  assert.deepEqual(["B", "Bo", "Bon"].map((t) => typed(t)).reduce(fold, []), [typed("Bon")]);
  const all = [typed("["), typed("[]"), typed("[] "), typed("A"), typed("Ap")];
  const sent = all.reduce(fold, []);
  assert.deepEqual(sent, [typed("[] "), typed("Ap")]);
  // Le serveur, qui ne reçoit que l'essentiel, arrive à la même page que l'écran.
  assert.deepEqual(sent.reduce(reduce, [page]), all.reduce(reduce, [page]));
  assert.equal([typed("x"), typed("y", { block: "c" }), typed("z")].reduce(fold, []).length, 3, "deux lignes ne se mélangent pas");
});
test("envoi : un échec ne perd rien, réessaie, et ce qui arrive pendant un envoi part ensuite", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const got = [];
  let fail = true;
  let release;
  const box = createOutbox((changes) => (fail ? Promise.reject(new Error("503")) : new Promise((done) => ((release = done), got.push(changes)))));
  const settle = () => new Promise((done) => setImmediate(done));
  box.add(typed("Un"));
  t.mock.timers.tick(500);
  await settle();
  assert.deepEqual([box.read().pending, box.read().failed], [1, true]);
  fail = false;
  t.mock.timers.tick(2_000);
  await settle();
  assert.deepEqual(got, [[typed("Un")]], "le second essai est parti seul");
  box.add(typed("Une"));
  t.mock.timers.tick(5_000);
  await settle();
  assert.equal(got.length, 1, "un envoi à la fois");
  release();
  await settle();
  assert.equal(box.read().pending, 1);
  t.mock.timers.tick(500);
  await settle();
  release();
  await settle();
  assert.deepEqual([got[1], box.read().pending, box.read().failed, box.read().savedAt instanceof Date], [[typed("Une")], 0, false, true]);
});
test("envoi : hors ligne rien ne part, au retour tout part d'un coup", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const got = [];
  const box = createOutbox(async (changes) => void got.push(changes.length));
  const settle = () => new Promise((done) => setImmediate(done));
  box.setOnline(false);
  box.add(typed("Un"));
  box.add({ do: "tick", page: "p", block: "b", done: true });
  t.mock.timers.tick(60_000);
  await settle();
  assert.deepEqual([got, box.read().pending], [[], 2]);
  box.setOnline(true);
  t.mock.timers.tick(0);
  await settle();
  assert.deepEqual([got, box.read().pending], [[2], 0]);
});
test("page : supprimer puis annuler la remet à sa place", () => {
  const pages = [{ ...page, id: "1" }, { ...page, id: "2" }, { ...page, id: "3" }];
  const left = reduce(pages, { do: "delete", page: "2" });
  assert.deepEqual(reduce(left, { do: "create", page: pages[1], at: 1 }).map((p) => p.id), ["1", "2", "3"]);
});

test("couleur : blanc, noir et écarts connus", () => {
  assert.ok(Math.abs(labOf([1, 1, 1])[0] - 100) < 0.01);
  assert.ok(Math.abs(labOf([0, 0, 0])[0]) < 0.01);
  // Rouge pur en Lab, valeur publiée : 53,24 ; 80,09 ; 67,20.
  assert.ok(gapOf([1, 0, 0], [1, 0, 0]) === 0 && Math.hypot(labOf([1, 0, 0])[0] - 53.24, labOf([1, 0, 0])[1] - 80.09, labOf([1, 0, 0])[2] - 67.2) < 0.1);
});
test("couleur : la correction réduit l'écart jusqu'à l'annuler", () => {
  const gaps = [0, 0.25, 0.5, 0.75, 1].map(meanGap);
  assert.ok(gaps.every((g, i) => i === 0 || g < gaps[i - 1]), gaps.join(" "));
  assert.ok(gaps[4] < 0.001);
  const teal = fromHsl(180, 0.5, 0.5);
  assert.deepEqual(shownAs(teal, 1).map((v) => v.toFixed(6)), teal.map((v) => v.toFixed(6)));
});

const { people, invites } = sampleSpace("owner");
const named = (id) => people.find((p) => p.id === id);
test("réglages : chaque adresse mène à un réglage, et chaque réglage se cherche", () => {
  const shown = sourcesOf("workspace-settings").flatMap(({ text }) => [...text.matchAll(/<Setting id="([^"]+)"/g)].map((m) => m[1]));
  assert.deepEqual([...shown].sort(), SETTINGS.map((s) => s.id).sort());
  assert.ok(SETTINGS.every((s) => Object.hasOwn(PAGES, s.id.split("/")[0])));
  assert.deepEqual(placeOf("people/invite"), { page: "people", setting: "people/invite" });
  assert.deepEqual(placeOf("people/perdu"), { page: "people", setting: null });
  assert.deepEqual(placeOf("toString"), { page: "space", setting: null });
});
test("droits : l'administration ne paie ni ne ferme, et un rôle dit d'abord ce qui se perd", () => {
  assert.ok(!can("admin", "pay") && !can("admin", "close") && can("admin", "people"));
  assert.deepEqual(effectOf(named("ines"), "editor"), ["Inès ne pourra plus régler l’espace, inviter et retirer des membres ou fixer les règles de sécurité."]);
  assert.deepEqual(effectOf(named("claire"), "editor"), ["Claire pourra modifier les pages."]);
  assert.equal(holders(people, "people"), "Nora ou Inès");
  assert.equal(holders(people, "close"), "Nora");
});
test("invitation : ce qui l'empêche se dit, sans tenir compte des majuscules", () => {
  assert.equal(refusalOf("zoe@caldera.example", people, invites), undefined);
  assert.match(refusalOf("zoe@caldera", people, invites), /Il manque/);
  assert.match(refusalOf(" Nora@Caldera.example ", people, invites), /Nora Lemaire est déjà membre/);
  assert.match(refusalOf("SAM@caldera.example", people, invites), /déjà une invitation/);
});
test("facture : une place prise en cours de mois se paie au jour près, et la lecture jamais", () => {
  const month = { from: "2026-12-01", next: "2027-01-01" };
  assert.equal(untilNext(1, { ...month, today: "2026-12-22" }), 2.58);
  assert.equal(untilNext(3, { ...month, today: "2026-12-01" }), 3 * SEAT);
  assert.equal(untilNext(1, { ...month, today: "2026-12-31" }), 0.26);
  assert.equal(seatsOf(people), 5);
  assert.deepEqual(idleOf(people).map((p) => p.id), ["aya"]);
  assert.deepEqual(idleOf(people.map((p) => ({ ...p, away: 60 }))).map((p) => p.role), ["admin", "editor", "editor", "editor"], "ni le propriétaire, ni la lecture");
});
test("factures : elles ne partent que vers qui peut les voir", () => {
  assert.equal(sampleSpace("editor").billing, undefined);
  assert.ok(sampleSpace("owner").billing);
});
test("couleur de l'espace : le texte du bouton se lit sur toutes", () => {
  const levels = [0, 51, 102, 128, 153, 204, 255].map((v) => v.toString(16).padStart(2, "0"));
  const worst = Math.min(...levels.flatMap((r) => levels.flatMap((g) => levels.map((b) => contrastOf(`#${r}${g}${b}`, inkOn(`#${r}${g}${b}`) === "black" ? "#000000" : "#ffffff")))));
  assert.ok(worst >= 4.5, `au pire ${worst}`);
});

// Du mardi au samedi, de neuf heures à dix-huit heures, par trois quarts d'heure. Le 4 janvier 2027 est un lundi.
const monday = "2027-01-04T10:10";
test("créneaux : fermé reste fermé, et le dernier rendez-vous finit avant la fermeture", () => {
  assert.deepEqual(slotsOf(BLANK, "2027-01-04", [], monday), []);
  const day = slotsOf(BLANK, "2027-01-05", [], monday);
  assert.deepEqual([day.length, day[0], day.at(-1)], [12, "2027-01-05T09:00", "2027-01-05T17:15"]);
  assert.equal(perWeek(BLANK), 60);
  // Cinquante minutes de trop : la dernière heure ne tient plus.
  assert.equal(slotsOf({ ...BLANK, minutes: 60, to: 1070 }, "2027-01-05", [], monday).at(-1), "2027-01-05T16:00");
});
test("créneaux : un moment pris bloque ce qu'il touche, pas ce qui le borde, et le passé ne se propose pas", () => {
  const taken = [{ start: "2027-01-05T09:45", minutes: 45 }, { start: "2027-01-05T11:20", minutes: 10 }, { start: "2027-01-06T09:00", minutes: 45 }];
  assert.deepEqual(slotsOf(BLANK, "2027-01-05", taken, monday).slice(0, 3), ["2027-01-05T09:00", "2027-01-05T10:30", "2027-01-05T12:00"]);
  assert.equal(slotsOf(BLANK, "2027-01-05", [], "2027-01-05T09:00")[0], "2027-01-05T09:45");
});
test("jours proposés : les fermés et les pleins se sautent, même au changement d'année", () => {
  const full = [{ start: "2026-12-31T09:00", minutes: 540 }];
  assert.deepEqual(openDays(BLANK, full, "2026-12-30T17:20").map((d) => d.day), ["2027-01-01", "2027-01-02", "2027-01-05", "2027-01-06", "2027-01-07"]);
  assert.deepEqual(openDays({ ...BLANK, days: [] }, [], monday), []);
});
test("horaires : la fermeture choisie est toujours dans sa liste, avec la place d'un rendez-vous", () => {
  for (const from of OPENINGS) for (const minutes of LENGTHS) {
    const page = change({ ...BLANK, to: 420 }, { from, minutes });
    assert.ok(closings(page).includes(page.to) && page.to >= from + minutes, `${from}, ${minutes} min`);
  }
  assert.equal(change(BLANK, { minutes: 90 }).to, BLANK.to, "elle ne bouge que s'il le faut");
});
test("page modifiée : seuls les rendez-vous hors des nouveaux horaires sont signalés", () => {
  const taken = [{ start: "2027-01-07T14:15", minutes: 45 }, { start: "2027-01-08T09:00", minutes: 45 }, { start: "2027-01-08T11:30", minutes: 45 }];
  assert.deepEqual(outside(BLANK, taken), []);
  assert.deepEqual(outside({ ...BLANK, days: [5], to: 720 }, taken).map((t) => t.start), ["2027-01-07T14:15", "2027-01-08T11:30"]);
});
test("phrase : elle dit le premier mot qui manque, et les jours s'appellent comme ils s'ouvrent", () => {
  assert.deepEqual([BLANK, { ...BLANK, name: " " }, { ...BLANK, name: "A" }, { ...BLANK, name: "A", service: "b", days: [] }].map((p) => missingIn(p)?.at), ["name", "name", "service", "days"]);
  assert.equal(missingIn({ ...BLANK, name: "A", service: "b" }), null);
  for (const { id, name } of WEEK) assert.match(longDay(openDays({ ...BLANK, days: [id] }, [], monday, 1)[0].day), new RegExp(`^${name} `));
  // Avec ou sans zéro, selon la version des usages français installée.
  assert.match(hour("2027-01-05T09:00"), /^0?9:00$/);
});
test("adresse : tirée du nom, et vide quand il n'en reste rien", () => {
  const cases = { "Atelier Pignon & Fils": "atelier-pignon-fils", "  L’Œil d’Élise ! ": "l-il-d-elise", "美容室": "", "Salon 21": "salon-21" };
  assert.deepEqual(Object.keys(cases).map(slugOf), Object.values(cases));
  const long = slugOf("Un nom beaucoup trop long pour tenir dans une adresse");
  assert.ok(long.length <= 40 && !long.endsWith("-"), long);
});
