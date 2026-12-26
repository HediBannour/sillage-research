#!/usr/bin/env node
/**
 * Lance le site construit dans le moteur de Cloudflare, sur cette machine, et lui parle comme un agent.
 * Aucun compte, rien de publié. Le premier lancement télécharge wrangler. Il faut avoir lancé « pnpm build ».
 * Usage : node check.mjs   (ou pnpm --filter @sillage/mcp check)
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../../apps/showcase/dist", import.meta.url));
if (!existsSync(join(dist, "_worker.js"))) {
  console.error("Le site n'est pas construit : lancer d'abord « pnpm build ».");
  process.exit(2);
}
const store = mkdtempSync(join(tmpdir(), "sillage-mcp-"));
const port = 8798;
const base = `http://localhost:${port}`;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const server = spawn("pnpm", ["dlx", "wrangler@4.176.2", "pages", "dev", dist, "--port", String(port), "--persist-to", store, "--compatibility-date", "2026-12-01", "--show-interactive-dev-session=false"], {
  cwd: store,
  detached: true,
  stdio: ["ignore", "pipe", "pipe"],
  env: { ...process.env, WRANGLER_SEND_METRICS: "false", CI: "1" },
});
let log = "";
server.stdout.on("data", (d) => (log += d));
server.stderr.on("data", (d) => (log += d));

let failed = 0;
let done = 0;
const check = (name, ok, seen) => {
  done += 1;
  if (ok) return;
  failed += 1;
  console.log(`NON  ${name}${seen === undefined ? "" : ` : ${JSON.stringify(seen).slice(0, 300)}`}`);
};
let id = 0;
/** Une demande, et le message que rend le serveur, seul ou dans un flux. */
const ask = async (method, params = {}, { path = "/mcp", headers = {} } = {}) => {
  const answer = await fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...headers },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }),
  });
  const text = await answer.text();
  const line = text.split("\n").find((l) => l.startsWith("data: "))?.slice(6) ?? text;
  return { status: answer.status, message: line ? JSON.parse(line) : null };
};
const call = async (name, args, options) => (await ask("tools/call", { name, arguments: args }, options)).message?.result?.content?.[0]?.text ?? "";

try {
  let up = false;
  for (let i = 0; i < 240 && !up && server.exitCode === null; i++) {
    up = await fetch(`${base}/robots.txt`).then((r) => r.ok, () => false);
    if (!up) await wait(500);
  }
  if (!up) throw new Error(`Le site ne s'est pas ouvert.\n${log.slice(-1500)}`);

  const hello = { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "essai", version: "0" } };
  const french = await ask("initialize", hello);
  const english = await ask("initialize", hello, { path: "/en/mcp" });
  check("il se présente", french.message?.result?.serverInfo?.name === "sillage", french);
  check("en français sur /mcp", /cherche-le ici/.test(french.message?.result?.instructions ?? ""));
  check("en anglais sur /en/mcp", /look for it here/.test(english.message?.result?.instructions ?? ""));
  const { message } = await ask("tools/list");
  check("cinq outils, tous en lecture", message?.result?.tools?.length === 5 && message.result.tools.every((t) => t.annotations?.readOnlyHint), message);
  check("il cherche", /^- sheet-drawer /.test(await call("search_catalog", { query: "tiroir mobile" })));
  const code = await call("get_item", { name: "border-beam", part: "code" });
  check("il rend le code, avec ses variables", code.includes("export function BorderBeam") && code.includes("variables.css"), code.slice(0, 200));
  const site = await call("get_saas_site", { name: "estacade", part: "code" });
  const next = Number(/from à (\d+)/.exec(site)?.[1]);
  check("un site se prend en plusieurs réponses", next > 1 && (await call("get_saas_site", { name: "estacade", part: "code", from: next })).includes("C'est la fin"), site.slice(0, 200));
  check("il rend la consigne d'un site", /## Principes à garder/.test(await call("get_prompt", { name: "saas-estacade" })));
  check("il rend l'anglais demandé", /"Approve"/.test(await call("get_item", { name: "approval-card", part: "code", file: "packages/ui/agent-ui/approval-card.tsx", lang: "en" })));
  check("une page web inconnue n'entre pas", (await ask("tools/list", {}, { headers: { Origin: "https://ailleurs.example" } })).status === 403);
  check("celle de Claude entre", (await ask("tools/list", {}, { headers: { Origin: "https://claude.ai" } })).status === 200);
  const page = await fetch(`${base}/en/mcp`, { headers: { Accept: "text/html" }, redirect: "manual" });
  check("la même adresse, dans un navigateur, est une page", page.status === 200 && (await page.text()).includes("<h1"), page.status);
  check("le reste du site reste de simples fichiers", (await fetch(`${base}/effects/border-beam`)).ok && (await fetch(`${base}/adresse-inventee`)).status === 404);
} catch (error) {
  failed += 1;
  console.log(`NON  ${error instanceof Error ? error.message : String(error)}`);
} finally {
  try {
    process.kill(-server.pid, "SIGTERM");
  } catch {
    // Déjà arrêté.
  }
  await wait(600);
  rmSync(store, { recursive: true, force: true });
}
console.log(`${done} vérifications, ${failed} défaut(s).`);
process.exit(failed ? 1 : 0);
