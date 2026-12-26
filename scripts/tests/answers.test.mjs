/** Les calculs derrière la conversation, le bloc de code et le lecteur d'appel. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./load-component.mjs";

const { rangesOf } = await load("packages/ui/agent-ui/code-block.tsx");
const { turnsOf } = await load("packages/ui/agent-ui/message-thread.tsx");
const { timeOf, waitsOf, wordAt } = await load("packages/ui/agent-ui/call-player.tsx");

test("lignes montrées : listes et intervalles se lisent, le reste s'ignore", () => {
  assert.deepEqual(rangesOf("4, 8-11"), [{ from: 4, to: 4 }, { from: 8, to: 11 }]);
  assert.deepEqual(rangesOf("11–8"), [{ from: 8, to: 11 }]);
  assert.deepEqual(rangesOf("aucune"), []);
  assert.deepEqual(rangesOf(), []);
});
test("conversation : chaque question ouvre un tour, et ce qui la précède en forme un sans question", () => {
  const say = (id, from) => ({ id, from, text: id });
  const ids = (list) => turnsOf(list).map((turn) => turn.map((m) => m.id));
  assert.deepEqual(ids([say("a", "agent"), say("b", "agent"), say("c", "user"), say("d", "agent"), say("e", "user"), say("f", "user")]), [["a", "b"], ["c", "d"], ["e"], ["f"]]);
  assert.deepEqual(ids([]), []);
});

const CALL = [
  { by: "agent", start: 0, end: 2, text: "Bonjour à vous" },
  { by: "caller", start: 3, end: 5, text: "Une question" },
  { by: "agent", start: 9, end: 12, text: "Oui, demain" },
  { by: "agent", start: 20, end: 21, text: "Allô ?" },
  { by: "caller", start: 22, end: 23, text: "Pardon" },
  { by: "agent", start: 23.5, end: 24, text: "Je vous en prie" },
];
test("appel : seule compte l'attente entre la fin d'une question et la réponse de l'agent", () => {
  assert.deepEqual(waitsOf(CALL, 2), [{ from: 5, to: 9 }]);
  assert.deepEqual(waitsOf(CALL, 0.5), [{ from: 5, to: 9 }, { from: 23, to: 23.5 }]);
  assert.deepEqual(waitsOf([], 2), []);
});
test("appel : sans l'heure de chaque mot, ils se répartissent selon leur longueur ; avec, elle fait foi", () => {
  const [said] = CALL;
  const times = said.text.split(" ").map((_, i) => timeOf(said, i));
  assert.equal(times[0], 0);
  assert.ok(times[0] < times[1] && times[1] < times[2] && times[2] < said.end, String(times));
  assert.equal(wordAt(said, 0), 0);
  assert.equal(wordAt(said, 1.99), 2);
  assert.equal(wordAt(said, -1), -1);
  const timed = { ...said, words: [0, 0.5, 1.8] };
  assert.equal(wordAt(timed, 1.7), 1);
  assert.equal(timeOf(timed, 2), 1.8);
});
