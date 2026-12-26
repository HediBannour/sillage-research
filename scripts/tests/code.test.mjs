import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { effort, load } from "./load-component.mjs";

const { inkLines } = await load("packages/ui/lib/code-ink.ts");
const flat = (code, lang) => inkLines(code, lang).map((line) => line.map((p) => p.text).join("")).join("\n");
const inkOf = (code, lang, word) => inkLines(code, lang).flat().find((p) => p.text.includes(word))?.ink;

const SAMPLES = {
  tsx: 'import { useState } from "react";\n// l\'heure\nexport const A = () => <p title="l\'an">C\'est l\'agent : {`a\n${1}`}</p>;\nconst url = "https://a.b"; /* fin\nici */',
  json: '{ "clé": "va\\"leur", "n": -12.5e3, "ok": true }',
  css: ".a:hover { color: #fff; --x-y: 12px; width: 50%; /* c */ }\n@media (width > 30rem) { b { margin: -1px !important } }",
  html: "<!-- c --><a href=\"x\" data-y='z'>l'été</a>",
  bash: 'curl -sS "https://a.b" --data @x # fin\nif [ "$A" = "${B:-1}" ]; then echo l\'été; fi',
  python: '@app.get("/x")\ndef f(a: int = 1) -> str:\n    """Doc\n    longue"""\n    return f"{a}" # l\'an',
  sql: "SELECT id, count(*) FROM t WHERE a = 'l''an' -- fin\n  and b is NULL;",
  rust: "fn a<'a>(x: &'a str) -> char { let c = 'x'; '\\n' }",
  yaml: "# c\nname: ci\non:\n  push: [main]\n  retries: 3\nurl: https://a.b#c",
  diff: "--- a\n+++ b\n@@ -1 +1 @@\n-ancien\n+nouveau",
  inconnue: "x = 'l'été'",
};

test("code coloré : aucun caractère perdu, même coupé n'importe où", () => {
  for (const [lang, code] of Object.entries(SAMPLES)) for (let i = 0; i <= code.length; i++) assert.equal(flat(code.slice(0, i), lang), code.slice(0, i), `${lang}, coupé à ${i}`);
});
test("code coloré : chaque sorte de mot a son encre", () => {
  const { tsx, json, css, bash, python, sql, rust, yaml, diff } = SAMPLES;
  assert.deepEqual(["import", '"react"', "l'heure", "https"].map((w) => inkOf(tsx, "tsx", w)), ["word", "string", "comment", "string"]);
  assert.equal(inkOf(tsx, "tsx", "l'agent"), "plain", "une apostrophe dans un texte n'ouvre pas de chaîne");
  assert.deepEqual(["clé", "leur", "12.5e3", "true"].map((w) => inkOf(json, "json", w)), ["plain", "string", "number", "number"]);
  assert.deepEqual(["#fff", "50%", "12px", "@media", "/* c */"].map((w) => inkOf(css, "css", w)), ["number", "number", "number", "word", "comment"]);
  assert.deepEqual(["--data", "# fin", "if", "${B"].map((w) => inkOf(bash, "bash", w)), ["number", "comment", "word", "string"]);
  assert.deepEqual(["def", "Doc", "return", "l'an"].map((w) => inkOf(python, "py", w)), ["word", "string", "word", "comment"]);
  assert.deepEqual(["SELECT", "and", "NULL", "-- fin"].map((w) => inkOf(sql, "SQL", w)), ["word", "word", "number", "comment"]);
  assert.equal(inkOf(rust, "rs", "str"), "plain", "une durée de vie n'ouvre pas de chaîne");
  assert.equal(inkOf(rust, "rs", "'x'"), "string");
  assert.deepEqual(["name", "3", "https"].map((w) => inkOf(yaml, "yml", w)), ["plain", "number", "plain"]);
  assert.deepEqual(["ancien", "nouveau", "+++"].map((w) => inkOf(diff, "diff", w)), ["removed", "added", "comment"]);
});
test("code coloré : une chaîne ou un commentaire ouverts gardent leur encre jusqu'au bout", () => {
  assert.equal(inkLines('const a = "sans fin', "ts")[0].at(-1).ink, "string");
  assert.deepEqual(inkLines("/* sur\ndeux lignes", "ts").map((l) => l.at(-1).ink), ["comment", "comment"]);
  assert.deepEqual(inkLines("`a\nb`", "ts").map((l) => l[0].ink), ["string", "string"]);
});
test("code coloré : trois mille lignes en moins d'une demi-seconde", () => {
  const code = readFileSync(new URL("../../packages/ui/lib/plot.ts", import.meta.url), "utf8").repeat(20);
  const spent = effort(() => inkLines(code, "ts"));
  assert.ok(spent < 500, `${spent} ms`);
});
