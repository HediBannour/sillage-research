import assert from "node:assert/strict";
import { test } from "node:test";
import { compare, read } from "./har-trackers.mjs";

const AT = "2026-12-01T10:00:00.000Z";
const entry = (url, { set = [], sent = "" } = {}) => ({
  startedDateTime: AT,
  request: { url, headers: sent ? [{ name: "Cookie", value: sent }] : [] },
  response: { headers: set.map((value) => ({ name: "Set-Cookie", value })) },
});
const har = (...entries) => ({ log: { entries } });

test("sépare le site, ses sous-domaines et les autres", () => {
  const out = read(har(entry("https://www.hotel.example/"), entry("https://img.hotel.example/a.png"), entry("https://cartes.example/tuile"), entry("https://cartes.example/tuile2"), entry("data:image/png;base64,AA")));
  assert.equal(out.site, "hotel.example");
  assert.deepEqual([...out.others], [["cartes.example", 2]]);
});
test("un nom qui finit pareil n'est pas un sous-domaine", () => {
  assert.deepEqual([...read(har(entry("https://hotel.example/"), entry("https://faux-hotel.example/x"))).others.keys()], ["faux-hotel.example"]);
});
test("lit la durée des cookies, et l'absence de durée", () => {
  const { cookies } = read(har(entry("https://hotel.example/", { set: ["a=1; Max-Age=34128000; Path=/", "b=2; Expires=Thu, 31 Dec 2026 10:00:00 GMT", "c=3; Path=/", "d=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT", "e=; Expires=Thu, 01 Jan 1970 00:00:00 GMT"] })));
  assert.deepEqual([...cookies.values()].map((c) => [c.name, c.days]), [["a", 395], ["b", 30], ["c", 0], ["d", 0]]);
});
test("plusieurs cookies dans un même en-tête, comme certains navigateurs les exportent", () => {
  assert.equal(read(har(entry("https://hotel.example/", { set: ["a=1; Path=/\nb=2; Path=/"] }))).cookies.size, 2);
});
test("un cookie envoyé sans être vu posé est relevé, sans durée ni valeur", () => {
  const out = read(har(entry("https://hotel.example/", { sent: "_vu=SECRET-9f; lang=fr" }), entry("https://pub.example/pixel", { sent: "uid=SECRET-77" })));
  assert.deepEqual([...out.cookies.values()], [{ name: "_vu", by: "hotel.example", days: undefined }, { name: "lang", by: "hotel.example", days: undefined }, { name: "uid", by: "pub.example", days: undefined }]);
  assert.doesNotMatch(compare([{ name: "rien", ...out }]).join("\n"), /SECRET/);
});
test("compare les captures, colonne par colonne", () => {
  const before = { name: "rien", ...read(har(entry("https://hotel.example/"), entry("https://cartes.example/t"))) };
  const after = { name: "accord", ...read(har(entry("https://hotel.example/"), entry("https://pub.example/p", { set: ["uid=1; Max-Age=86400"] }))) };
  const [hosts, cookies] = compare([before, after]);
  assert.match(hosts, /cartes\.example\s+1\s+0/);
  assert.match(hosts, /pub\.example\s+0\s+1/);
  assert.match(cookies, /uid\s+pub\.example\s+1 j\s+non\s+oui/);
});
test("une capture sans cookie prévient au lieu de rassurer", () => {
  assert.match(compare([{ name: "rien", ...read(har(entry("https://hotel.example/"))) }])[1], /données sensibles/);
});
test("refuse un fichier qui n'est pas une capture", () => {
  assert.throws(() => read({ bonjour: 1 }), /capture HAR/);
});
