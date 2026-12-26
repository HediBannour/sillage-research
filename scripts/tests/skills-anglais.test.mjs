/** Les skills anglais : chaque script traduit fait le même calcul que le français, et rien n'y manque. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { readSkills, root } from "../lib-catalog.mjs";
import { printOf, twinOf } from "../lib-registry.mjs";

const box = mkdtempSync(join(tmpdir(), "sillage-skills-"));
after(() => rmSync(box, { recursive: true, force: true }));
const put = (name, text) => (writeFileSync(join(box, name), text), name);
/** Une capture de navigateur, réduite à ce que le script y lit. */
const har = (seen) => ({ log: { entries: seen.map(({ url, set }) => ({ startedDateTime: "2026-12-01T10:00:00.000Z", request: { url, headers: [] }, response: { headers: set ? [{ name: "Set-Cookie", value: set }] : [] } })) } });
const FILES = {
  sql: put("migration.sql", "ALTER TABLE orders RENAME COLUMN client TO account_id;\nALTER TABLE orders ALTER COLUMN account_id SET NOT NULL;\nCREATE INDEX ON orders (account_id);\n"),
  css: put("anim.css", ".a { transition: all 900ms ease; }\n.b { animation: turn 2s infinite; }\n"),
  csv: put("activity.csv", "user,date\na,2026-01-03\nb,2026-01-09\nc,2026-01-20\na,2026-02-04\nb,2026-02-14\nd,2026-02-15\na,2026-03-01\nd,2026-03-02\ne,2026-03-05\n"),
  before: put("rien.har", JSON.stringify(har([{ url: "https://hotel.example/", set: "session=1; Path=/" }, { url: "https://maps.example/tile", set: "uid=2; Max-Age=34128000" }]))),
  after: put("accord.har", JSON.stringify(har([{ url: "https://hotel.example/" }, { url: "https://ads.example/pixel", set: "ad=3; Max-Age=86400" }]))),
  palette: put("palette.json", JSON.stringify({ surfaces: { page: "#ffffff" }, text: { ink: "#333333", pale: "#b0b0b0" }, marks: { edge: "#75868b" }, series: { A: "#0c6b74", B: "#b04a00", C: "#b5533c" } })),
};
/** Un script, ses options, et la même demande faite au script anglais quand une option y porte un autre nom. */
const RUNS = [
  ["constrained-palette", "check-palette", [FILES.palette]],
  ["motion-audit", "audit-motion", [FILES.css]],
  ["flaky-test-hunt", "runs-needed", ["--failures", "3", "--runs", "60"]],
  ["zero-downtime-migration", "lint-migration", [FILES.sql]],
  ["cash-runway-forecast", "runway", ["{skill}/assets/previsions-exemple.json"]],
  ["data-subject-request", "deadline", ["2026-01-31", "--question=2026-02-03", "--reponse=2026-02-10"], ["2026-01-31", "--question=2026-02-03", "--answer=2026-02-10"]],
  ["vendor-renewal-review", "notice", ["2027-08-31", "6m", "--reconduit=24m", "--marge=20"], ["2027-08-31", "6m", "--renews=24m", "--margin=20"]],
  ["vendor-renewal-review", "notice", ["2020-02-29", "90j"], ["2020-02-29", "90d"]],
  ["cookie-consent-audit", "har-trackers", [FILES.before, FILES.after]],
  ["cohort-retention-read", "cohorts", [FILES.csv, "--until", "2026-03-31"]],
  ["experiment-readout", "readout", ["--a", "412/12000", "--b", "470/12000", "--min", "0.005"]],
  ["experiment-readout", "readout", ["--plan", "0.034", "--min", "0.005", "--per-week", "12000"]],
];
const skills = new Map(readSkills().map((s) => [s.name, s]));
const run = (folder, script, args) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(root, folder, `scripts/${script}.mjs`), ...args.map((a) => a.replace("{skill}", join(root, folder)))], { cwd: box, encoding: "utf8" });
  return { status, said: stdout + stderr };
};
/** Les nombres d'une sortie, sans leur écriture : « 1 240,50 » et « 1,240.50 » sont le même. L'ordre des mots change d'une langue à l'autre. */
const numbers = (text) => (text.replace(/(?<=\d)[ \u00a0\u202f.,](?=\d)/g, "").match(/\d+/g) ?? []).sort();

test("un script anglais rend les mêmes nombres et le même code de sortie que le français", () => {
  const spoken = new Set();
  for (const [name, script, args, own = args] of RUNS) {
    const [fr, en] = [run(skills.get(name).folder, script, args), run(`en/skills/${name}`, script, own)];
    assert.ok(numbers(fr.said).length > 3, `${name} : ${fr.said}`);
    assert.equal(en.status, fr.status, `${name} : ${en.said}`);
    assert.deepEqual(numbers(en.said), numbers(fr.said), `${name}\n${fr.said}\n${en.said}`);
    assert.doesNotMatch(en.said, /[«»éèàùç]|\b(?:les?|des|une?|avec|dans|pour|jours?)\b/i, name);
    spoken.add(`${name}/scripts/${script}.mjs`);
  }
  // Celui-ci lit de vraies pages : sans réseau, seul son mode d'emploi se compare.
  spoken.add("search-indexing-audit/scripts/page-signals.mjs");
  const all = [...skills.values()].flatMap((s) => s.files.filter((f) => /scripts\/.*(?<!\.test)\.mjs$/.test(f)).map((f) => `${s.name}/${f}`));
  assert.deepEqual([...spoken].sort(), all.sort(), "un script de skill n'est pas essayé dans les deux langues");
});
test("sans rien lui donner, chaque script anglais dit comment s'en servir", () => {
  for (const s of skills.values())
    for (const f of s.files.filter((f) => /scripts\/.*(?<!\.test)\.mjs$/.test(f))) {
      const script = f.match(/scripts\/(.+)\.mjs$/)[1];
      const [fr, en] = [run(s.folder, script, []), run(`en/skills/${s.name}`, script, [])];
      assert.equal(en.status, fr.status, `${s.name} : ${en.said}`);
      assert.match(en.said, /^Usage\b/, `${s.name} : ${en.said}`);
    }
});
test("chaque skill anglais porte l'empreinte du français qu'il traduit, et les mêmes fichiers", () => {
  const files = (folder) => readdirSync(join(root, folder), { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name).slice(join(root, folder).length + 1).replaceAll("\\", "/")).filter((f) => f !== "eval.json" && !f.endsWith(".test.mjs")).sort();
  for (const s of skills.values()) {
    const own = twinOf(s.path);
    assert.ok(existsSync(join(root, own)), own);
    assert.ok(readFileSync(join(root, own), "utf8").includes(`translated-from: "fr-${printOf(readFileSync(join(root, s.path), "utf8"))}"`), `${own} : le français a changé depuis`);
    assert.deepEqual(files(`en/skills/${s.name}`), files(s.folder), s.name);
  }
});
test("l'empreinte ne dépend pas de l'adresse du dépôt", () => {
  const text = (repo) => `Installer : npx shadcn@latest add ${repo}/border-beam`;
  assert.equal(printOf(text("quelqu-un/sillage-research")), printOf(text("une-autre/copie")));
  assert.notEqual(printOf(text("a/b")), printOf(text("a/b") + "."));
});
