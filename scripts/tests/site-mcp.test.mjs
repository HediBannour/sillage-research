import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { root } from "../lib-catalog.mjs";
import { answer, DOORS } from "../../packages/mcp/site.mjs";

/** Le serveur tel que le site le sert, sans réseau : les fichiers viennent du disque. */
const asked = [];
const read = async (path) => {
  asked.push(path);
  return JSON.parse(readFileSync(join(root, "registry", path), "utf8"));
};
const post = (method, params = {}, { path = "/mcp", headers = {}, body } = {}) =>
  answer(new Request(`https://site.example${path}`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...headers }, body: body ?? JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }), read);
const messageOf = async (response) => {
  const text = await response.text();
  return JSON.parse(text.split("\n").find((l) => l.startsWith("data: "))?.slice(6) ?? text);
};
const call = async (name, args, options) => (await messageOf(await post("tools/call", { name, arguments: args }, options))).result;
const HELLO = { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "essai", version: "0" } };

test("site : une adresse par langue, et rien d'autre", async () => {
  const [french, english] = await Promise.all(DOORS.map(async (path) => (await messageOf(await post("initialize", HELLO, { path }))).result.instructions));
  assert.match(french, /cherche-le ici/);
  assert.match(english, /look for it here/);
  for (const path of ["/", "/mcp-autre", "/effects/mcp", "/registry/index.json"]) assert.equal(await post("initialize", HELLO, { path }), undefined, path);
});
test("site : la même adresse est une page pour qui la lit", async () => {
  const get = (accept, method = "GET") => answer(new Request("https://site.example/mcp", { method, headers: accept ? { Accept: accept } : {} }), read);
  assert.equal(await get("text/html,application/xhtml+xml,*/*;q=0.8"), undefined);
  assert.equal(await get("*/*"), undefined);
  assert.equal(await get(""), undefined);
  assert.equal(await get("*/*", "HEAD"), undefined);
  // Un client MCP demande un flux : il a une réponse du serveur, jamais une page.
  assert.ok((await get("text/event-stream")) instanceof Response);
});
test("site : une page inconnue n'entre pas, un client natif si", async () => {
  assert.equal((await post("tools/list", {}, { headers: { Origin: "https://ailleurs.example" } })).status, 403);
  for (const Origin of ["https://claude.ai", "https://chatgpt.com", "https://site.example", "http://localhost:6274"]) assert.equal((await post("tools/list", {}, { headers: { Origin } })).status, 200, Origin);
  assert.equal((await post("tools/list")).status, 200);
});
test("site : il cherche, puis rend un fichier du registre", async () => {
  assert.match((await call("search_catalog", { query: "approval" })).content[0].text, /approval-card/);
  const { content } = await call("get_item", { name: "approval-card", part: "code" });
  assert.match(content[0].text, /export function ApprovalCard/);
  assert.match(content[0].text, /variables\.css/);
});
test("site : un nom inventé n'ouvre aucun fichier", async () => {
  asked.length = 0;
  for (const name of ["../../package", "/etc/passwd", "approval-card/../../index", "%2e%2e"]) assert.equal((await call("get_item", { name, part: "code" })).isError, true, name);
  assert.deepEqual(asked.filter((path) => !/^index(\.en)?\.json$/.test(path)), []);
});
test("site : une demande abîmée a une réponse, pas une panne", async () => {
  for (const body of ["", "{", "[]", '{"jsonrpc":"2.0"}', '"x"']) assert.ok((await post("", {}, { body })).status >= 400, body);
  const long = await messageOf(await post("tools/call", { name: "search_catalog", arguments: { query: "a".repeat(5000) } }));
  assert.ok(long.error ?? long.result.isError);
});
