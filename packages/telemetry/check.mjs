#!/usr/bin/env node
/**
 * Lance le Worker sur cette machine, y connecte de faux navigateurs et vérifie ce qu'il répond.
 * Aucun compte Cloudflare, rien de publié. Le premier lancement télécharge wrangler.
 * Usage : node check.mjs   (ou pnpm --filter @sillage/telemetry check)
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const store = mkdtempSync(join(tmpdir(), "sillage-pulse-"));
const port = 8799;
const base = `http://localhost:${port}`;
const Origin = "http://localhost:4173";
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const server = spawn("pnpm", ["dlx", "wrangler@4.176.2", "dev", "--port", String(port), "--persist-to", store, "--var", `ALLOWED_ORIGINS:${Origin}`, "--show-interactive-dev-session=false"], {
  cwd: here,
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
  console.log(`NON  ${name}${seen === undefined ? "" : ` : ${JSON.stringify(seen)}`}`);
};
let guests = 0;
/** Un faux navigateur. Chacun a son adresse, sauf si on lui en donne une. */
const join1 = (query = "", origin = Origin, address = `10.1.${++guests >> 8}.${guests & 255}`) =>
  new Promise((ready) => {
    const socket = new WebSocket(`${base.replace("http", "ws")}/live${query}`, { headers: { Origin: origin, "CF-Connecting-IP": address } });
    const client = { socket, messages: [], refused: false, code: 0 };
    socket.onmessage = ({ data }) => {
      client.messages.push(data === "pong" ? data : JSON.parse(data));
      ready(client);
    };
    socket.onclose = (e) => {
      client.code = e.code;
      client.refused = client.messages.length === 0;
      ready(client);
    };
    socket.onerror = () => {};
  });
const last = (client) => client.messages.filter((m) => m.type === "beat").at(-1);
const totals = (origin = Origin) => fetch(`${base}/totals`, { headers: { Origin: origin } });

try {
  let up = false;
  for (let i = 0; i < 240 && !up && server.exitCode === null; i++) {
    up = await totals().then((r) => r.ok, () => false);
    if (!up) await wait(500);
  }
  if (!up) throw new Error(`Le Worker n'a pas démarré.\n${log.slice(-1500)}`);

  check("sans origine : 403", (await fetch(`${base}/totals`)).status === 403);
  check("origine inconnue : 403", (await totals("https://exemple.org")).status === 403);
  check("adresse inconnue : 404", (await fetch(`${base}/rien`, { headers: { Origin } })).status === 404);
  check("écriture refusée : 405", (await fetch(`${base}/totals`, { method: "POST", headers: { Origin } })).status === 405);
  check("/live sans WebSocket : 426", (await fetch(`${base}/live`, { headers: { Origin } })).status === 426);
  check("WebSocket d'une origine inconnue refusé", (await join1("?new=1", "https://exemple.org")).refused);

  const a = await join1("?new=1");
  check("premier message : les totaux", a.messages[0]?.type === "totals", a.messages[0]);
  const b = await join1("?new=1");
  const c = await join1();
  await wait(1200);
  const seen = last(a);
  check("trois en ligne", seen?.online === 3, seen);
  check("deux visiteurs ce mois-ci : une visite déjà comptée n'ajoute rien", seen?.month === 2 && seen?.total === 2, seen);
  check("aucune annonce ne contient d'adresse ni d'agent", !/ip|agent|\d+\.\d+\.\d+\.\d+/i.test(JSON.stringify([...a.messages, ...b.messages])));
  check("deux visiteurs au même endroit : aucune position ne part", [...a.messages, ...b.messages].every((m) => !m.hit));

  b.socket.close();
  await wait(1200);
  check("un départ se voit", last(a)?.online === 2, last(a));

  c.socket.send("ping");
  await wait(300);
  check("ping répond pong", c.messages.includes("pong"));
  c.socket.send("bonjour");
  await wait(700);
  check("tout autre message ferme la connexion", c.code === 1008, c.code);

  const many = await Promise.all(Array.from({ length: 40 }, () => join1("?new=1")));
  const before = a.messages.length;
  await wait(1800);
  check("quarante arrivées, quelques annonces", a.messages.length - before <= 4, a.messages.length - before);
  check("compte exact après une rafale", last(a)?.online === 41 && last(a)?.month === 42, last(a));
  const read = await (await totals()).json();
  check("/totals dit la même chose", read.month === 42 && read.total === 42 && /^\d{4}-\d{2}$/.test(read.since), read);
  check("un lieu n'est nommé qu'à partir de trois visiteurs", read.places.every((p) => p.visitors >= 3), read.places.length);
  const hit = a.messages.find((m) => m.hit)?.hit;
  // Hors ligne, wrangler ne donne aucune ville : il n'y a alors ni lieu ni position à attendre.
  check("quarante visiteurs au même endroit : la position part, arrondie au degré", read.places.length ? Number.isInteger(hit?.lat) && Number.isInteger(hit?.lon) : !hit);
  const crowd = await Promise.all(Array.from({ length: 50 }, () => join1("", Origin, "10.9.9.9")));
  const let_in = crowd.filter((one) => !one.refused).length;
  check("cinquante connexions depuis une seule adresse : freinées", let_in >= 20 && let_in <= 40, let_in);
  check("une autre adresse passe encore", !(await join1("", Origin, "10.9.9.10").then((one) => (one.socket.close(), one))).refused);

  for (const client of [a, ...many, ...crowd]) client.socket.close();
  await wait(900);
  check("tout le monde parti : zéro en ligne", (await (await totals()).json()).online === 0);
  console.log(`Télémétrie : ${done - failed} sur ${done} vérifications.`);
} catch (error) {
  failed += 1;
  console.log(`NON  ${error.message}`);
} finally {
  if (server.exitCode === null) process.kill(-server.pid);
  await wait(300);
  rmSync(store, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
