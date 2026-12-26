import assert from "node:assert/strict";
import { test } from "node:test";
import { audit } from "./audit-motion.mjs";

const rules = (css) => audit(css).map((r) => r.rule);

test("transition all, en CSS et en classe", () => {
  assert.deepEqual(rules(".a { transition: all 200ms ease; }"), ["transition-all"]);
  assert.deepEqual(rules('<div className="p-2 transition-all">'), ["transition-all"]);
  assert.deepEqual(rules('<div className="transition-[opacity]">'), []);
});
test("propriété de mise en page, sans confondre avec grid-template-rows", () => {
  assert.deepEqual(rules(".a { transition: height 200ms; }"), ["layout"]);
  assert.deepEqual(rules(".a { transition: grid-template-rows 200ms, opacity 100ms; }"), []);
  assert.deepEqual(rules("@keyframes x { from { margin-top: 10px } to { margin-top: 0 } }"), ["layout"]);
});
test("durée longue : secondes et millisecondes, délais compris", () => {
  assert.deepEqual(rules(".a { transition: opacity 0.8s; }"), ["long-duration"]);
  assert.deepEqual(rules(".a { transition: opacity 200ms, scale 180ms; }"), []);
});
test("une virgule dans cubic-bezier ne crée pas de fausse propriété", () => {
  assert.deepEqual(rules(".a { transition: opacity 200ms cubic-bezier(0.2, 0.8, 0.3, 1); }"), []);
  assert.deepEqual(rules(".a { transition: opacity 200ms cubic-bezier(0.2, 1.8, 0.3, 1); }"), ["overshoot"]);
});
test("les commentaires sont ignorés, les lignes restent justes", () => {
  const [r] = audit("/* transition: all 1s\n   sur deux lignes */\n.a { transition: all 100ms }");
  assert.equal(r.line, 3);
});
