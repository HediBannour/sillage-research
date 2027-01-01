/** Le plugin, l'inscription au registre MCP et le README chinois : écrits à la main, ils suivent le catalogue ou ce test le dit. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { config, root } from "../lib-catalog.mjs";

const read = (path) => readFileSync(join(root, path), "utf8");
const json = (path) => JSON.parse(read(path));
const folder = "plugins/sillage";
const url = `${config.site}/en/mcp`;
const repository = `https://github.com/${config.githubRepo}`;

test("Claude Code et Codex lisent le même plugin", () => {
  const { $schema, extensions, ...identity } = json(`${folder}/plugin.json`);
  const { displayName, network, mcpServers, ...same } = json(`${folder}/.claude-plugin/plugin.json`);
  assert.deepEqual(same, identity);
  assert.deepEqual([identity.name, identity.version, identity.license, identity.repository], ["sillage", json("package.json").version, "MIT", repository]);
  assert.equal($schema, "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json");
  assert.equal(extensions["com.openai"].interface.displayName, displayName);
  assert.deepEqual(network.hosts, [new URL(config.site).host]);
  assert.deepEqual(mcpServers, { sillage: { type: "http", url } });
  assert.deepEqual(json(`${folder}/mcp.json`).mcpServers, { sillage: { type: "streamable-http", url } });
  assert.equal(read(`${folder}/assets/icon.svg`), read("apps/showcase/public/favicon.svg"));
});

test("les deux catalogues de plugins mènent au dossier", () => {
  const [claude] = json(".claude-plugin/marketplace.json").plugins;
  const [codex] = json(".agents/plugins/marketplace.json").plugins;
  assert.deepEqual([claude.name, claude.source], ["sillage", `./${folder}`]);
  assert.deepEqual([codex.name, codex.source.path], ["sillage", `./${folder}`]);
});

test("le skill du plugin ne cite que des outils et des familles qui existent", () => {
  const skill = read(`${folder}/skills/sillage/SKILL.md`);
  assert.match(skill, /^---\nname: sillage\ndescription: .{120,1024}\n/);
  const tools = read("packages/mcp/tools.mjs");
  for (const [, name] of skill.matchAll(/`((?:get|search|catalog)_[a-z_]+)`/g)) assert.ok(tools.includes(`"${name}"`), name);
  const line = skill.match(/`family` keeps to one family: (.+?)\. `catalog/)[1];
  const families = new Set(json("registry/index.en.json").items.flatMap((item) => [item.meta?.family, item.meta?.category, item.family, item.category]));
  for (const [, name] of line.matchAll(/`([a-z-]+)`/g)) assert.ok(families.has(name) || name === "sets" || name === "saas", name);
});

test("le registre MCP reçoit l'adresse et la version du serveur", () => {
  const server = json("server.json");
  assert.deepEqual(server.remotes, [{ type: "streamable-http", url }]);
  assert.deepEqual([server.version, server.repository.url], [json("packages/mcp/package.json").version, repository]);
  assert.ok(server.description.length <= 100, `${server.description.length} signes, 100 au plus`);
});

test("le README chinois compte comme l'anglais", () => {
  const rows = (path) => [...read(path).matchAll(/^\| \[[^\]]+\]\(([^)]+)\) \| (\d+) \|/gm)].map(([, link, count]) => `${link} ${count}`);
  assert.ok(rows("README.md").length > 10);
  assert.deepEqual(rows("README.zh-CN.md"), rows("README.md"));
});
