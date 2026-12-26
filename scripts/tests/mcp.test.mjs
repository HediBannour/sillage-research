import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { githubRepo, root } from "../lib-catalog.mjs";
import { fence, promptOf, search } from "../../packages/mcp/catalog.mjs";
import { openRegistry } from "../../packages/mcp/disk.mjs";

const items = await openRegistry().items();
const first = (query, family) => search(items, query, family)[0]?.name;

test("serveur, recherche : la demande passe par le moteur commun", () => {
  assert.equal(first("approval", "skills"), "approval-gate-design");
  assert.deepEqual(search(items, "xyzzy plugh"), []);
  assert.ok(search(items, "", "kits").every((i) => i.meta.family === "kits"));
});
test("prompts : plus aucune accolade à remplir", () => {
  for (const item of items) assert.ok(!/\{\{\w+\}\}|\[object|: undefined$/m.test(promptOf(item)), item.name);
});
test("clôture de code : plus longue que celles du texte", () => {
  assert.ok(fence("a\n````js\nb\n````").startsWith("`````"));
});

/** Le vrai serveur, par son entrée et sa sortie, comme le ferait un client. */
async function start(...flags) {
  const server = spawn(process.execPath, [join(root, "packages/mcp/server.mjs"), ...flags], { stdio: ["pipe", "pipe", "inherit"], cwd: "/" });
  const waiting = new Map();
  let id = 0;
  let rest = "";
  server.stdout.on("data", (chunk) => {
    const lines = (rest + chunk).split("\n");
    rest = lines.pop();
    for (const line of lines.filter(Boolean)) {
      const message = JSON.parse(line);
      waiting.get(message.id)?.(message);
    }
  });
  const rpc = (method, params) =>
    new Promise((done, fail) => {
      const n = ++id;
      waiting.set(n, done);
      setTimeout(() => fail(new Error(`${method} : pas de réponse`)), 8000).unref();
      server.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: n, method, params })}\n`);
    });
  const { result } = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "essai", version: "0" } });
  server.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`);
  return { hello: result, rpc, call: async (name, args = {}) => (await rpc("tools/call", { name, arguments: args })).result, stop: () => server.kill() };
}
let french;
let english;
before(async () => {
  [french, english] = await Promise.all([start(), start("--lang", "en")]);
});
after(() => [french, english].forEach((server) => server?.stop()));
const rpc = (...all) => french.rpc(...all);
const call = (...all) => french.call(...all);

test("serveur : il se présente dans sa langue", () => {
  for (const { hello } of [french, english]) {
    assert.equal(hello.serverInfo.name, "sillage");
    assert.match(hello.instructions, /search_catalog.*get_item/s);
  }
  assert.match(french.hello.instructions, /cherche-le ici/);
  assert.match(english.hello.instructions, /look for it here/);
});
test("serveur : en anglais, plus un mot de français autour des fiches", async () => {
  const { tools } = (await english.rpc("tools/list", {})).result;
  const said = await Promise.all([
    english.call("catalog_overview"),
    english.call("search_catalog", { query: "mobile drawer" }),
    english.call("search_catalog", { query: "xyzzy plugh" }),
    english.call("get_item", { name: "approval-card" }),
    english.call("get_item", { name: "approval-card", part: "prompt" }),
    english.call("get_item", { name: "aproval gate" }),
    english.call("get_item", { name: "set-assistant", part: "code" }),
    english.call("get_saas_site", { name: "estacade" }),
    english.call("get_saas_site", { name: "vercel" }),
    english.call("get_prompt", { name: "saas-estacade" }),
  ]).then((all) => all.map((r) => r.content[0].text));
  // L'adresse du dépôt n'est pas une phrase.
  for (const text of [JSON.stringify(tools), ...said].map((all) => all.replaceAll(githubRepo, ""))) assert.doesNotMatch(text, /[«»]|(?<!\p{L})(?:une|les|des|dans|avec|pour|votre|cette|sont)(?!\p{L})/iu, text.slice(0, 200));
  assert.match(said[1], /^- [\w-]+ \([\w-]+\): /);
});

test("serveur : cinq outils, tous en lecture", async () => {
  const { tools } = (await rpc("tools/list", {})).result;
  assert.deepEqual(tools.map((t) => t.name).sort(), ["catalog_overview", "get_item", "get_prompt", "get_saas_site", "search_catalog"]);
  assert.ok(tools.every((t) => t.annotations.readOnlyHint));
});
test("serveur : le code vient avec ses textes en anglais quand on le demande", async () => {
  const [fr, en, skill] = await Promise.all([
    call("get_item", { name: "approval-card", part: "code", file: "packages/ui/agent-ui/approval-card.tsx" }),
    call("get_item", { name: "approval-card", part: "code", file: "packages/ui/agent-ui/approval-card.tsx", lang: "en" }),
    call("get_item", { name: "approval-gate-design", part: "code", lang: "en" }),
  ]).then((all) => all.map((r) => r.content[0].text));
  assert.ok(fr.includes('"Approuver"') && !fr.includes('"Approve"'));
  assert.ok(en.includes('"Approve"') && !en.includes('"Approuver"'));
  assert.match(skill, /\n## When to use it\n/);
});
test("serveur : les comptes annoncés sont ceux du registre", async () => {
  const { text } = (await call("catalog_overview")).content[0];
  for (const family of new Set(items.map((i) => i.meta.family))) assert.match(text, new RegExp(`- ${family} : ${items.filter((i) => i.meta.family === family).length} `));
});
test("serveur : le code rendu est celui du registre", async () => {
  const { text } = (await call("get_item", { name: "thinking-orb", part: "code" })).content[0];
  const { files } = JSON.parse(readFileSync(join(root, "registry/r/thinking-orb.json"), "utf8"));
  assert.ok(text.includes(files[0].content.trimEnd()));
});
test("serveur : le code vient avec ses variables, et les fondations se prennent comme une pièce", async () => {
  const { text } = (await call("get_item", { name: "share-bar", part: "code" })).content[0];
  assert.match(text, /variables\.css\n\n```css\n@layer base \{\n {2}:where\(:root\) \{\n {4}--sr-/);
  for (const name of ["sillage-tokens", "sillage-shadcn"]) for (const part of ["sheet", "code", "prompt"]) assert.ok(!(await call("get_item", { name, part })).isError, `${name} ${part}`);
});
test("serveur : une faute se corrige, un mot inconnu se dit, un nom d'exemple existe", async () => {
  const ask = async (query) => (await call("search_catalog", { query })).content[0].text;
  assert.match(await ask("calandrier"), /^Lu « calendrier »\.\n\n- calendar-picker/);
  assert.match(await ask("bouton zeppelin"), /^Rien pour « zeppelin »/);
  assert.match(await ask("عربي"), /^Rien pour/);
  const { tools } = (await rpc("tools/list", {})).result;
  const examples = JSON.stringify(tools.find((t) => t.name === "get_item").inputSchema).match(/par exemple ([\w-]+) ou ([\w-]+)/).slice(1);
  for (const name of examples) assert.ok(items.some((i) => i.name === name), name);
});
const sheetOf = ({ name }) => JSON.parse(readFileSync(join(root, `registry/r/${name}.json`), "utf8"));
const filesOf = (item) => sheetOf(item).files ?? [];
const size = (item) => filesOf(item).reduce((n, f) => n + f.content.length, 0);
test("serveur : ce qui dépasse une réponse se prend fichier par fichier", async () => {
  const biggest = items.filter((i) => i.files?.length > 1).toSorted((a, b) => size(b) - size(a))[0];
  const { path, content } = filesOf(biggest).find((f) => f.content.length < 30_000);
  const all = (await call("get_item", { name: biggest.name, part: "code" })).content[0].text;
  assert.ok(all.includes(`- ${path} (${content.length} caractères)`) && !all.includes(content), all.slice(0, 300));
  assert.ok((await call("get_item", { name: biggest.name, part: "code", file: path })).content[0].text.includes(content.trimEnd()));
});
test("serveur : un fichier trop long se prend en plusieurs réponses, et rien ne se perd entre deux", async () => {
  const site = items.filter((i) => i.meta.family === "saas").toSorted((a, b) => size(b) - size(a))[0];
  const taken = [];
  for (let from = 1; from; ) {
    const { text } = (await call("get_saas_site", { name: site.name, part: "code", from })).content[0];
    assert.ok(text.length < 37_000, `${text.length} caractères`);
    taken.push(/```tsx\n([\s\S]*)\n```$/.exec(text)[1]);
    from = Number(/ from à (\d+)\./.exec(text)?.[1] ?? 0);
  }
  assert.ok(taken.length > 1);
  assert.equal(taken.join("\n"), filesOf(site)[0].content.trimEnd());
  assert.ok((await call("get_saas_site", { name: site.name, part: "code", from: 99_999 })).isError);
});
test("serveur : un site se prend par son nom court, et sa fiche dit pourquoi il tient", async () => {
  const { name, meta } = sheetOf(items.find((i) => i.meta.family === "saas"));
  const [short, long, prompt] = await Promise.all([call("get_saas_site", { name: name.replace("saas-", "") }), call("get_saas_site", { name }), call("get_prompt", { name })]).then((all) => all.map((r) => r.content[0].text));
  assert.equal(short, long);
  assert.equal(meta.principles.length, 3);
  for (const { title } of meta.principles) assert.ok(long.includes(title), title);
  assert.ok(long.includes(meta.inspired.href) && prompt.includes("## Structure"));
  // Le nom de la référence mène au site qui s'en inspire, jamais à une pièce d'une autre famille.
  const wrong = await call("get_saas_site", { name: meta.inspired.name });
  assert.ok(wrong.isError && wrong.content[0].text.includes(name), wrong.content[0].text);
  assert.ok((await call("get_saas_site", { name: "border-beam" })).isError);
});
test("serveur : un nom faux ou un chemin rend une erreur utile, jamais un fichier", async () => {
  const wrong = await call("get_item", { name: "aproval gate" });
  assert.ok(wrong.isError);
  assert.match(wrong.content[0].text, /approval-gate-design/);
  assert.ok((await call("get_item", { name: "../../package", part: "code" })).isError);
  assert.ok((await call("get_item", { name: "thinking-orb", part: "code", file: "/etc/hostname" })).isError);
});
