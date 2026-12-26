import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./load-component.mjs";

const { announceAfter, isAllowed, monthBefore, monthOf, placeOf } = await load("packages/telemetry/src/rules.ts");
const { isLand, landDots, onSphere, sunAt } = await load("packages/ui/lib/land.ts");

test("mois : en temps universel, et le passage d'année tient", () => {
  assert.equal(monthOf(new Date("2026-12-31T23:59:59-05:00")), "2027-01");
  assert.equal(monthBefore("2026-01", 1), "2025-12");
  assert.equal(monthBefore("2026-12", 13), "2025-11");
});
test("origines : mot pour mot, jamais un préfixe ni une page sans origine", () => {
  const list = "https://sillage.pages.dev/, http://localhost:4173";
  assert.ok(isAllowed("https://sillage.pages.dev", list) && isAllowed("http://localhost:4173", list));
  for (const wrong of [null, "", "null", "https://sillage.pages.dev.pirate.net", "http://sillage.pages.dev", "https://x.sillage.pages.dev"]) assert.equal(isAllowed(wrong, list), false, String(wrong));
  assert.equal(isAllowed("", ""), false);
});
test("position : arrondie au degré, et rien d'autre ne passe", () => {
  const place = placeOf({ country: "FR", city: "Lyon", latitude: "45.76931", longitude: "4.83041", postalCode: "69001", asOrganization: "Un fournisseur" });
  assert.deepEqual(place, { country: "FR", city: "Lyon", lat: 46, lon: 5 });
  assert.deepEqual(placeOf({ latitude: "-0.2", longitude: "-0.4" }), { country: "", city: "", lat: 0, lon: 0 });
  for (const lost of [undefined, {}, { latitude: "95", longitude: "2" }, { latitude: "abc", longitude: "2" }, { country: "FR" }]) assert.equal(placeOf(lost), null);
});
test("annonces : plus il y a de monde, plus elles se regroupent, sans dépasser cinq secondes", () => {
  assert.ok(announceAfter(1) < announceAfter(500));
  assert.equal(announceAfter(1_000_000), 5000);
});
test("stockage refusé : une reconnexion ne recompte pas la personne", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const opened = [];
  class Line {
    static OPEN = 1;
    constructor(url) {
      opened.push({ url, line: this });
    }
    send() {}
    close() {}
  }
  const refuse = () => {
    throw new Error("stockage refusé");
  };
  const before = ["WebSocket", "localStorage", "document"].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
  const put = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  put("WebSocket", Line);
  put("localStorage", { getItem: refuse, setItem: refuse });
  put("document", { hidden: false, addEventListener() {}, removeEventListener() {} });
  t.after(() => before.forEach(([name, was]) => (was ? Object.defineProperty(globalThis, name, was) : Reflect.deleteProperty(globalThis, name))));

  const { connectPulse } = await load("packages/telemetry/src/client.ts");
  const stop = connectPulse("https://compteur.exemple", () => {});
  opened[0].line.onmessage({ data: JSON.stringify({ type: "totals", online: 1, month: 1, total: 1, since: "2026-12", places: [] }) });
  opened[0].line.onclose();
  t.mock.timers.tick(5000);
  stop();
  assert.deepEqual(opened.map(({ url }) => url), ["wss://compteur.exemple/live?new=1", "wss://compteur.exemple/live"]);
});

test("terres : villes, océans et méridien opposé", () => {
  for (const [name, lat, lon] of [["Lyon", 45.8, 4.8], ["Nairobi", -1.3, 36.8], ["Denver", 39.7, -105], ["Alice Springs", -23.7, 133.9], ["Moscou", 55.8, 37.6]]) assert.ok(isLand(lat, lon), name);
  for (const [name, lat, lon] of [["Atlantique", 30, -45], ["Pacifique", 0, -150], ["Océan Indien", -25, 80], ["Méditerranée", 35, 18]]) assert.ok(!isLand(lat, lon), name);
  assert.equal(isLand(66, 180), isLand(66, -180));
});
test("points du globe : sur la sphère, à distance égale", () => {
  const dots = landDots();
  assert.equal(dots.length % 3, 0);
  for (let i = 0; i < dots.length; i += 300) assert.ok(Math.abs(Math.hypot(dots[i], dots[i + 1], dots[i + 2]) - 1) < 1e-6);
});
test("soleil : au zénith de Greenwich à midi, au tropique au solstice", () => {
  const noon = sunAt(new Date("2026-12-21T12:00:00Z"));
  const zenith = onSphere(-23.44, 0);
  assert.ok(noon.every((v, i) => Math.abs(v - zenith[i]) < 0.01));
  assert.ok(sunAt(new Date("2026-06-21T00:00:00Z"))[2] < -0.9, "minuit à Greenwich : le soleil est de l'autre côté");
});
