import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./load-component.mjs";

const { findCriticalPath, ticks } = await load("packages/ui/agent-ui/trace-waterfall.tsx");
const { parseAnswer } = await load("packages/ui/agent-ui/streaming-citation.tsx");
const { weightedMean } = await load("packages/ui/charts/cohort-retention-chart.tsx");
const { match } = await load("packages/ui/interactions/command-palette.tsx");
const { accepts, formatBytes } = await load("packages/ui/interactions/magnetic-dropzone.tsx");
const { buildAgentPrompt } = await load("packages/ui/interactions/copy-agent-prompt-button.tsx");

const span = (id, start, end, parentId) => ({ id, name: id, kind: "tool", start, end, parentId });

test("chemin critique : l'étape parallèle la plus courte est exclue", () => {
  const path = findCriticalPath([span("run", 0, 10), span("a", 0, 4, "run"), span("b", 0, 6, "run"), span("c", 6, 10, "run")], 0);
  assert.deepEqual([...path].sort(), ["b", "c", "run"]);
});
test("chemin critique : une étape en cours se termine à « maintenant »", () => {
  const path = findCriticalPath([span("run", 0, undefined), span("a", 0, 3, "run"), span("b", 1, undefined, "run")], 8);
  assert.ok(path.has("b") && !path.has("a"));
});
test("graduations rondes, cinq au plus", () => {
  assert.deepEqual(ticks(14_200), [0, 5000, 10_000]);
  for (const total of [3, 87, 999, 1001, 5680, 61_000, 7_200_000]) assert.ok(ticks(total).length <= 5 && ticks(total).length >= 2, String(total));
});

test("citations : marqueur coupé en fin de flux jamais visible", () => {
  const full = "La garantie dure 24 mois. [[garantie]] Le retour est gratuit. [[retour]]";
  for (let i = 0; i <= full.length; i++) {
    const text = parseAnswer(full.slice(0, i)).flat().map((s) => s.text).join("");
    assert.ok(!/[[\]]/.test(text), `coupe à ${i} : ${text}`);
  }
});
test("citations : chaque source suit sa phrase, aucun texte perdu", () => {
  const [first] = parseAnswer("Un. [[a]][[b]] Deux sans source. Trois. [[c]]");
  assert.deepEqual(first.map((s) => s.cites), [["a", "b"], [], ["c"]]);
  assert.equal(first.map((s) => s.text.trim()).join(" "), "Un. Deux sans source. Trois.");
});
test("citations : un nombre décimal ou une abréviation ne coupe pas la phrase au milieu du nombre", () => {
  assert.equal(parseAnswer("Le taux est de 3.5 points. [[a]]").flat()[0].text.trim(), "Le taux est de 3.5 points.");
});

test("rétention : la moyenne est pondérée et exclut la période inachevée", () => {
  const mean = weightedMean([{ label: "a", size: 100, active: [100, 50, 10] }, { label: "b", size: 300, active: [300, 90] }], true);
  assert.equal(mean.length, 2);
  assert.equal(mean[1].rate, 0.5); // seule la cohorte a a un mois 1 complet
  assert.equal(weightedMean([{ label: "a", size: 100, active: [100, 50] }, { label: "b", size: 300, active: [300, 90] }], false)[1].rate, 140 / 400);
});

const rank = (query, labels) => labels.map((l) => [l, match(query, l)]).filter(([, m]) => m).sort((a, b) => b[1].score - a[1].score).map(([l]) => l);
test("palette : initiales avant fragment en milieu de mot", () => {
  assert.equal(rank("gl", ["Réglages de l'entreprise", "Exporter le grand livre"])[0], "Exporter le grand livre");
});
test("palette : début de mot avant milieu de mot, accents ignorés", () => {
  assert.deepEqual(rank("l'entreprise", ["Réglages de l’entreprise"]), ["Réglages de l’entreprise"], "l'apostrophe du clavier trouve l'apostrophe courbe");
  assert.equal(rank("cre", ["Décrets", "Créer une facture"])[0], "Créer une facture");
});
test("palette : lettres dispersées au hasard refusées", () => {
  assert.equal(match("xyz", "Exporter le grand livre"), null);
  assert.equal(match("eant", "Exporter le grand livre"), null);
});
test("palette : positions surlignées exactes", () => {
  const label = "Déclaration de TVA";
  assert.equal(match("tva", label).at.map((i) => label[i]).join(""), "TVA");
});

test("dépôt : type refusé avant le lâcher, même avec une règle par extension", () => {
  assert.equal(accepts(".pdf,image/*", "application/zip"), false);
  assert.equal(accepts(".pdf,image/*", "application/pdf"), true);
  assert.equal(accepts(".pdf,image/*", "image/png"), true);
  assert.equal(accepts(".xyz", "application/zip"), true); // extension inconnue : on attend le nom
  assert.equal(accepts(".pdf", "application/pdf", "contrat.zip"), false);
});
test("dépôt : poids lisibles", () => {
  assert.equal(formatBytes(999), "999 o");
  assert.equal(formatBytes(10_000_000), "10 Mo");
  assert.equal(formatBytes(1_550_000).replace(/\s/g, " "), "1,6 Mo");
});

test("prompt : rien d'inventé quand une partie manque", () => {
  assert.equal(buildAgentPrompt({ task: "Fais ceci." }), "Fais ceci.");
  assert.match(buildAgentPrompt({ task: "x", files: [{ path: "a/b.tsx", content: "ok\n" }] }), /a\/b\.tsx\n```tsx\nok\n```/);
});

const { cleanCode } = await load("packages/ui/interactions/otp-input.tsx");
const { layout } = await load("packages/ui/interactions/toast-stack.tsx");
const { outline } = await load("packages/ui/interactions/morphing-tabs.tsx");
const { moveStep } = await load("packages/ui/agent-ui/plan-card.tsx");
const { estimateTokens, mentionAt } = await load("packages/ui/agent-ui/agent-composer.tsx");
const { summarize, trace } = await load("packages/ui/charts/sparkline-metric.tsx");
const { stages } = await load("packages/ui/charts/funnel-chart.tsx");
const { traitsOf } = await load("packages/ui/effects/bot-avatars.tsx");
const { simulateVoice } = await load("packages/ui/effects/voice-glow.tsx");
const { restOf } = await load("packages/ui/effects/liquid-gooey.tsx");

test("code reçu : un message entier collé donne le code, pas un autre nombre", () => {
  assert.equal(cleanCode("482 913", 6), "482913");
  assert.equal(cleanCode("Code : 482-913", 6), "482913");
  assert.equal(cleanCode("Votre code du 22/12 est 482913. Il expire dans 10 min.", 6), "482913");
  assert.equal(cleanCode("k7d2-qp", 6, "letters-digits"), "K7D2QP");
  assert.equal(cleanCode("48291374", 6), "482913", "trop long : coupé");
  assert.equal(cleanCode("abc", 6), "");
});

test("messages : empilés, les plus anciens passent derrière ; ouverts, aucun n'en recouvre un autre", () => {
  const heights = [64, 90, 64, 64];
  const closed = layout(heights, false, 3);
  assert.deepEqual(closed.map((p) => p.shown), [true, true, true, false]);
  assert.ok(closed.every((p) => p.height === 64), "tous prennent la hauteur du premier");
  assert.ok(closed[1].scale < closed[0].scale);
  const open = layout(heights, true, 3);
  for (let i = 1; i < open.length; i++) assert.ok(open[i].y >= open[i - 1].y + open[i - 1].height, String(i));
  assert.ok(open.every((p) => p.shown && p.scale === 1));
  assert.deepEqual(layout([], true, 3), []);
});

test("onglets : le contour reste dans son cadre, premier et dernier onglet compris", () => {
  // Les trois derniers : un onglet que la rangée, en défilant, cache en partie ou tout à fait.
  for (const [a, b] of [[0, 90], [120, 220], [310, 400], [0, 7], [0, 0], [400, 400]]) {
    const path = outline(400, 200, a, b);
    assert.ok(!/NaN|Infinity/.test(path), path);
    // Chaque coordonnée absolue, commande par commande.
    let x = 0, y = 0;
    for (const [, command, raw] of path.matchAll(/([MQHVZ])([^MQHVZ]*)/g)) {
      const n = raw.trim().split(/[\s,]+/).filter(Boolean).map(Number);
      const points = command === "H" ? [[n[0], y]] : command === "V" ? [[x, n[0]]] : n.reduce((all, v, i) => (i % 2 ? (all.at(-1).push(v), all) : [...all, [v]]), []);
      for (const [px, py] of points) {
        assert.ok(px >= 0 && px <= 400 && py >= 0 && py <= 200, `${command}${raw} : ${px}, ${py}`);
        [x, y] = [px, py];
      }
    }
  }
});

test("plan : déplacer une étape ne perd ni ne double rien", () => {
  const list = ["a", "b", "c", "d"];
  assert.deepEqual(moveStep(list, 0, 2), ["b", "c", "a", "d"]);
  assert.deepEqual(moveStep(list, 3, 0), ["d", "a", "b", "c"]);
  assert.deepEqual(moveStep(list, 1, 9), list, "hors de la liste : rien ne bouge");
  assert.deepEqual(list, ["a", "b", "c", "d"], "la liste d'origine est intacte");
});

test("saisie : @ ouvre les pièces à joindre, une adresse e-mail non", () => {
  assert.deepEqual(mentionAt("Relis @fac", 10), { at: 6, query: "fac" });
  assert.deepEqual(mentionAt("@", 1), { at: 0, query: "" });
  assert.equal(mentionAt("Écris à compta@studio", 21), null);
  assert.equal(mentionAt("Relis @fac maintenant", 21), null, "le curseur a quitté la mention");
  assert.equal(estimateTokens(""), 0);
  assert.ok(estimateTokens("a".repeat(370)) === 100);
});

test("métrique : total, moyenne, dernière valeur ; courbe toujours dans le cadre", () => {
  assert.equal(summarize([1, 2, 3], "sum"), 6);
  assert.equal(summarize([1, 2, 3], "mean"), 2);
  assert.equal(summarize([1, 2, 3], "last"), 3);
  assert.equal(summarize([], "mean"), 0);
  for (const values of [[5], [4, 4, 4], [-3, 0, 12]]) {
    const points = trace(values, Math.min(...values), Math.max(...values));
    assert.ok(points.every(([x, y]) => x >= 0 && x <= 100 && y >= 0 && y <= 100), JSON.stringify(points));
  }
});

test("entonnoir : la pire étape est celle qui garde la plus petite part, pas celle qui perd le plus de monde", () => {
  const rows = stages([{ label: "a", value: 1000 }, { label: "b", value: 500 }, { label: "c", value: 400 }, { label: "d", value: 100 }]);
  assert.deepEqual(rows.map((r) => r.worst), [false, false, false, true]);
  assert.equal(rows[1].lost, 500);
  assert.equal(rows[3].fromPrevious, 0.25);
  assert.equal(rows[3].fromStart, 0.1);
  assert.ok(stages([{ label: "a", value: 0 }, { label: "b", value: 0 }]).every((r) => !r.worst && Number.isFinite(r.fromPrevious)));
  assert.deepEqual(stages([]), []);
});

test("avatars : un nom donne toujours le même visage ; vingt noms en donnent au moins quinze", () => {
  assert.deepEqual(traitsOf("Relecture"), traitsOf("  relecture "));
  const names = ["Relecture", "Tests", "Migration", "Support", "Paie", "Veille", "Achats", "Accueil", "Juridique", "Budget", "Stock", "Presse", "Terrain", "Design", "Données", "Sécurité", "Ventes", "Contrats", "Agenda", "Archives"];
  assert.ok(new Set(names.map((n) => JSON.stringify(traitsOf(n)))).size >= 15);
});

test("voix simulée : entre 0 et 1, avec de vrais silences", () => {
  const bands = new Float32Array(24);
  let quiet = 0;
  let loud = 0;
  for (let t = 0; t < 20; t += 1 / 30) {
    simulateVoice(t, bands);
    assert.ok(bands.every((v) => v >= 0 && v <= 1), `à ${t} s`);
    const top = Math.max(...bands);
    if (top === 0) quiet++;
    if (top > 0.5) loud++;
  }
  assert.ok(quiet > 60 && loud > 60, `${quiet} images muettes, ${loud} fortes`);
});

test("gouttes : la dérive les garde dans la scène", () => {
  for (let count = 2; count <= 10; count++)
    for (let i = 0; i < count; i++)
      for (let t = 0; t < 120; t += 3.7) {
        const { x, y, r } = restOf(i, count, t);
        assert.ok(Math.hypot(x, y) + r < 1.3 && r > 0.08, `goutte ${i} sur ${count} à ${t} s`);
      }
});

const { adopt } = await load("packages/ui/agent-ui/trace-waterfall.tsx");
const { numberLines } = await load("packages/ui/agent-ui/diff-review.tsx");
const { readNumber } = await load("packages/ui/interactions/number-stepper.tsx");
const { deltasOf } = await load("packages/ui/charts/delta-bar-chart.tsx");
const { reachOf } = await load("packages/ui/charts/forecast-chart.tsx");
const { formatDuration } = await load("packages/ui/lib/duration.ts");
/** Les espaces fines et insécables que la langue pose, ramenées à une espace. */
const plain = (text) => text.replace(/\s/g, " ");

test("durées : arrondies avant d'être découpées, jamais « 60 s » ni « 60 min »", () => {
  assert.equal(plain(formatDuration(119_600, "fr-FR")), "2 min 00 s");
  assert.equal(plain(formatDuration(59_960, "fr-FR")), "1 min 00 s");
  assert.equal(plain(formatDuration(3_599_700, "fr-FR")), "1 h 00 min");
  assert.equal(plain(formatDuration(340, "fr-FR")), "340 ms");
  assert.equal(plain(formatDuration(4_200, "fr-FR")), "4,2 s");
  assert.equal(plain(formatDuration(4_200, "en-US")), "4.2 s");
  assert.equal(plain(formatDuration(-5, "fr-FR")), "0 s");
});
test("code reçu : lettres et chiffres, au milieu d'un message", () => {
  assert.equal(cleanCode("Code : AB12CD", 6, "letters-digits"), "AB12CD");
  assert.equal(cleanCode("Votre code AB12CD est valable 10 min", 6, "letters-digits"), "AB12CD");
});
test("citations : une abréviation ne coupe pas sa phrase", () => {
  for (const text of ["D’après le Code du travail, art. L1234-1, le préavis est dû.", "M. Dupont a signé.", "Voir p. 12 du contrat."]) assert.equal(parseAnswer(`${text} [[a]]`).flat().length, 1, text);
  assert.deepEqual(parseAnswer("Il a signé. Elle non. [[a]]").flat().map((s) => s.text.trim()), ["Il a signé.", "Elle non."]);
});
test("trace : une étape orpheline, ou qui se désigne elle-même, passe à la racine ; les autres gardent leur parent", () => {
  const parents = adopt([span("a", 0, 9), span("b", 1, 4, "a"), span("c", 2, 5, "absent"), span("d", 3, 6, "d")]).map((s) => s.parentId);
  assert.deepEqual(parents, [undefined, "a", undefined, undefined]);
});
test("changements : ce qu'un morceau ajoute décale les numéros des suivants", () => {
  const line = (kind) => ({ kind, text: kind });
  const [first, second] = numberLines([
    { id: "1", start: 10, lines: [line("same"), line("add"), line("add"), line("same")] },
    { id: "2", start: 40, lines: [line("same"), line("del"), line("add")] },
  ]);
  assert.deepEqual(first, [[10, 10], [10, 11], [10, 12], [11, 13]]);
  assert.deepEqual(second, [[40, 42], [41, 42], [41, 43]]);
});
test("nombre tapé : lu comme sa langue l'écrit", () => {
  assert.equal(readNumber("1 250,5", "fr-FR"), 1250.5);
  assert.equal(readNumber("1\u202f250,5", "fr-FR"), 1250.5);
  assert.equal(readNumber("1,250.5", "en-US"), 1250.5);
  assert.equal(readNumber("1.250,5", "de-DE"), 1250.5);
  assert.equal(readNumber("-3", "fr-FR"), -3);
  assert.ok(Number.isNaN(readNumber("", "fr-FR")) && Number.isNaN(readNumber("douze", "fr-FR")));
});
test("dépôt : 999 950 octets passent à l'unité suivante au lieu d'écrire « 1 000 Ko »", () => assert.equal(plain(formatBytes(999_950)), "1 Mo"));

test("écarts : partir de zéro n'a pas de pourcentage, et passe devant", () => {
  const rows = deltasOf([{ label: "a", before: 100, after: 130 }, { label: "b", before: 0, after: 5 }, { label: "c", before: 200, after: 100 }, { label: "d", before: 0, after: 0 }], "higher", "percent", 0);
  assert.deepEqual(rows.map((r) => [r.label, r.delta]), [["b", null], ["c", -50], ["a", 30], ["d", 0]]);
  assert.deepEqual(rows.map((r) => r.good), [true, false, true, false]);
  assert.equal(rows.at(-1).steady, true);
});
test("écarts : sous le bruit choisi, rien n'a bougé ; pour un coût, baisser est une bonne nouvelle", () => {
  const [row] = deltasOf([{ label: "a", before: 100, after: 98 }], "lower", "percent", 3);
  assert.equal(row.steady, true);
  assert.equal(row.good, true);
});
test("prévision : « possible » vient toujours avant « presque sûr », que l'on monte ou que l'on descende", () => {
  const up = [{ label: "1", value: 10, low: 5, high: 20 }, { label: "2", value: 25, low: 15, high: 35 }, { label: "3", value: 50, low: 32, high: 70 }];
  assert.deepEqual(Object.values(reachOf(up, 30)).map((d) => d.label), ["2", "3"]);
  const down = [{ label: "1", value: 80, low: 60, high: 100 }, { label: "2", value: 45, low: 28, high: 60 }, { label: "3", value: 10, low: 0, high: 25 }];
  assert.deepEqual(Object.values(reachOf(down, 30)).map((d) => d.label), ["2", "3"]);
  assert.deepEqual(reachOf([], 30), {});
  assert.equal(reachOf(up, 1000).first, undefined);
});
test("entonnoir : depuis le départ, la pire étape est la plus grosse perte en nombre", () => {
  const steps = [{ label: "a", value: 1000 }, { label: "b", value: 400 }, { label: "c", value: 300 }, { label: "d", value: 30 }];
  assert.deepEqual(stages(steps, "start").map((r) => r.worst), [false, true, false, false], "600 personnes perdues");
  assert.deepEqual(stages(steps, "previous").map((r) => r.worst), [false, false, false, true], "neuf sur dix perdues");
});
test("rétention : une cohorte vide ne pèse rien et ne divise pas par zéro", () => {
  const mean = weightedMean([{ label: "a", size: 0, active: [0, 0] }, { label: "b", size: 100, active: [100, 40] }], false);
  assert.deepEqual(mean.map((m) => [m.rate, m.cohorts]), [[1, 1], [0.4, 1]]);
  assert.deepEqual(weightedMean([{ label: "a", size: 0, active: [0, 0] }], false), []);
});
test("métrique : une période en cours s'arrête à sa date, elle ne s'étire pas sur toute la largeur", () => {
  assert.deepEqual(trace([1, 2, 3], 1, 3, 5).map(([x]) => x), [0, 25, 50]);
  assert.deepEqual(trace([4], 4, 4).map(([x, y]) => [x, y]), [[50, 50]]);
});
