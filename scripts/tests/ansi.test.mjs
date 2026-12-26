import assert from "node:assert/strict";
import { test } from "node:test";
import { effort, load } from "./load-component.mjs";

const { ansiLines, ansiText } = await load("packages/ui/lib/ansi.ts");
const E = "\u001b";

test("terminal : les couleurs deviennent des tons, le texte reste entier", () => {
  const [line] = ansiLines(`${E}[32m✓${E}[39m 12 tests ${E}[1;31mdeux ${E}[0méchecs`);
  assert.deepEqual(line, [{ text: "✓", tone: "good" }, { text: " 12 tests ", tone: undefined }, { text: "deux ", tone: "bad", bold: true }, { text: "échecs" }]);
  assert.equal(ansiLines(`${E}[38;5;196mrouge`)[0][0].tone, "bad");
  assert.equal(ansiLines(`${E}[38;2;90;200;250mciel`)[0][0].tone, "info");
  assert.equal(ansiLines(`${E}[38;5;240mgris`)[0][0].tone, "soft");
  assert.equal(ansiLines(`${E}[48;2;10;20;30;33mjaune`)[0][0].tone, "warn", "la couleur de fond n'avale pas le code qui la suit");
});
test("terminal : une barre de progression ne laisse que son dernier état", () => {
  assert.equal(ansiText("10 %\r50 %\r100 %\nfini"), "100 %\nfini");
  assert.equal(ansiText(`a\nb\nc${E}[2A${E}[2K\rA2\nB2\nC2`), "A2\nB2\nC2");
  assert.equal(ansiText(`étape 1${E}[2K${E}[1Gétape 2`), "étape 2");
  assert.equal(ansiText("ligne\r\nautre\r\n"), "ligne\nautre");
});
test("terminal : un lien, un titre ou un code coupé en route ne s'affichent pas", () => {
  assert.equal(ansiText(`${E}]8;;https://x.fr\u0007le lien${E}]8;;\u0007 fin`), "le lien fin");
  assert.equal(ansiText(`${E}]0;titre${E}\\prêt`), "prêt");
  const whole = `${E}[1;38;5;42mprêt${E}[0m`;
  for (let i = 0; i <= whole.length; i++) assert.ok("prêt".startsWith(ansiText(whole.slice(0, i))), `coupé à ${i} : ${JSON.stringify(ansiText(whole.slice(0, i)))}`);
});
test("terminal : deux mille lignes colorées en moins d'un quart de seconde", () => {
  const spent = effort(() => ansiLines(`${E}[32m✓${E}[39m une ligne de sortie ${E}[2m(12 ms)${E}[22m\n`.repeat(2000)));
  assert.ok(spent < 250, `${spent} ms`);
});
