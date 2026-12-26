import { DurableObject } from "cloudflare:workers";
import type { PulseCounts, PulseHit, PulseMessage, PulsePlace, PulseTotals } from "./protocol";
import { announceAfter, isAllowed, monthBefore, monthOf, placeOf, type Place } from "./rules";

export interface Env {
  PULSE: DurableObjectNamespace<Pulse>;
  ALLOWED_ORIGINS: string;
  GATE?: RateLimit;
}

/** Au-delà, les nouveaux venus lisent les totaux sans connexion ouverte. */
const MOST_SOCKETS = 2000;
/** En dessous, un lieu n'est pas nommé : une seule visite depuis un village désignerait quelqu'un. */
const FEWEST_VISITORS = 3;
const KEEP_MONTHS = 13;
/** Les lieux changent peu : relus toutes les trente secondes au plus, même quand cent personnes arrivent d'un coup. */
const PLACES_FOR = 30_000;

export default {
  async fetch(request, env) {
    const { pathname, searchParams } = new URL(request.url);
    const origin = request.headers.get("Origin");
    if (request.method !== "GET") return new Response("Lecture seule.", { status: 405, headers: { Allow: "GET" } });
    if (!isAllowed(origin, env.ALLOWED_ORIGINS)) return new Response("Cette origine n'est pas dans ALLOWED_ORIGINS.", { status: 403 });
    const pulse = env.PULSE.getByName("site");

    if (pathname === "/totals") {
      return Response.json(await pulse.totals(), {
        headers: { "Access-Control-Allow-Origin": origin ?? "", Vary: "Origin", "Cache-Control": "public, max-age=30" },
      });
    }
    if (pathname === "/live") {
      if (request.headers.get("Upgrade") !== "websocket") return new Response("WebSocket attendu.", { status: 426 });
      const gate = await env.GATE?.limit({ key: request.headers.get("CF-Connecting-IP") ?? "" });
      if (gate && !gate.success) return new Response("Trop de connexions.", { status: 429 });
      // Une requête neuve : ni adresse IP, ni agent, ni cookie ne passent à l'objet qui écrit.
      const inner = new URL("https://pulse/live");
      if (searchParams.get("new") === "1") inner.searchParams.set("new", "1");
      const place = placeOf(request.cf);
      if (place) inner.searchParams.set("place", JSON.stringify(place));
      return pulse.fetch(new Request(inner, { headers: { Upgrade: "websocket" } }));
    }
    return new Response("Deux adresses : /live et /totals.", { status: 404 });
  },
} satisfies ExportedHandler<Env>;

/** Le compteur du site. Un seul exemplaire, qui dort dès que personne n'arrive ni ne part. */
export class Pulse extends DurableObject<Env> {
  private announcing = false;
  private hit: PulseHit | undefined;
  private known: { month: string; at: number; places: PulsePlace[] } | undefined;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS months (month TEXT PRIMARY KEY, visitors INTEGER NOT NULL) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS places (
        month TEXT NOT NULL, country TEXT NOT NULL, city TEXT NOT NULL, lat REAL NOT NULL, lon REAL NOT NULL, visitors INTEGER NOT NULL,
        PRIMARY KEY (month, country, city)
      ) WITHOUT ROWID;
      CREATE INDEX IF NOT EXISTS busiest ON places (month, visitors DESC);
    `);
    // Cette réponse part sans réveiller l'objet : garder une connexion ouverte ne coûte pas de temps de calcul.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  override fetch(request: Request): Response {
    if (this.open().length >= MOST_SOCKETS) return new Response("Complet, lire /totals.", { status: 503 });
    const { searchParams } = new URL(request.url);
    const sent = searchParams.get("place");
    const place = sent ? (JSON.parse(sent) as Place) : null;
    if (searchParams.get("new") === "1") this.count(place);
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    send(server, { type: "totals", ...this.totals() });
    this.announce(place && this.isShared(place) ? { id: crypto.randomUUID(), lat: place.lat, lon: place.lon } : undefined);
    return new Response(null, { status: 101, webSocket: client });
  }

  /** Rien n'est attendu du navigateur. Un message autre que « ping » ferme la connexion. */
  override webSocketMessage(socket: WebSocket): void {
    socket.close(1008, "Lecture seule.");
  }
  override webSocketClose(): void {
    this.announce();
  }
  override webSocketError(): void {
    this.announce();
  }

  totals(): PulseTotals {
    const { sql } = this.ctx.storage;
    const month = monthOf(new Date());
    if (this.known?.month !== month || Date.now() - this.known.at > PLACES_FOR)
      this.known = {
        month,
        at: Date.now(),
        places: sql
          .exec("SELECT country, city, lat, lon, visitors FROM places WHERE month = ? AND visitors >= ? ORDER BY visitors DESC LIMIT 80", month, FEWEST_VISITORS)
          .toArray() as unknown as PulsePlace[],
      };
    const { since } = sql.exec("SELECT MIN(month) AS since FROM months").one();
    return { ...this.counts(), since: typeof since === "string" ? since : null, places: this.known.places };
  }

  /** Même règle pour une arrivée que pour un nom : montrer un point pour une seule personne la désignerait. */
  private isShared({ country, city }: Place): boolean {
    const [row] = this.ctx.storage.sql.exec("SELECT visitors FROM places WHERE month = ? AND country = ? AND city = ?", monthOf(new Date()), country, city).toArray();
    return Number(row?.visitors ?? 0) >= FEWEST_VISITORS;
  }

  private open(): WebSocket[] {
    return this.ctx.getWebSockets().filter((s) => s.readyState === WebSocket.READY_STATE_OPEN);
  }

  private counts(): PulseCounts {
    const row = this.ctx.storage.sql
      .exec("SELECT COALESCE(SUM(visitors), 0) AS total, COALESCE(SUM(CASE WHEN month = ? THEN visitors END), 0) AS month FROM months", monthOf(new Date()))
      .one();
    return { online: this.open().length, month: Number(row.month), total: Number(row.total) };
  }

  /** Quatre lignes écrites au plus par visiteur et par mois, index compris. Les visites suivantes n'écrivent rien. */
  private count(place: Place | null): void {
    const { sql } = this.ctx.storage;
    const month = monthOf(new Date());
    const { visitors } = sql.exec("INSERT INTO months VALUES (?, 1) ON CONFLICT DO UPDATE SET visitors = visitors + 1 RETURNING visitors", month).one();
    if (visitors === 1) sql.exec("DELETE FROM places WHERE month < ?", monthBefore(month, KEEP_MONTHS));
    if (!place) return;
    const here = sql
      .exec("INSERT INTO places VALUES (?, ?, ?, ?, ?, 1) ON CONFLICT DO UPDATE SET visitors = visitors + 1 RETURNING visitors", month, place.country, place.city, place.lat, place.lon)
      .one();
    if (here.visitors === FEWEST_VISITORS) this.known = undefined; // un lieu de plus à montrer
  }

  /** Une annonce groupée : dix arrivées en même temps ne font qu'un message par navigateur. */
  private announce(hit?: PulseHit): void {
    this.hit = hit ?? this.hit;
    if (this.announcing) return;
    this.announcing = true;
    setTimeout(() => {
      const beat: PulseMessage = { type: "beat", ...this.counts(), ...(this.hit && { hit: this.hit }) };
      this.announcing = false;
      this.hit = undefined;
      for (const socket of this.open()) send(socket, beat);
    }, announceAfter(this.open().length));
  }
}

function send(socket: WebSocket, message: PulseMessage): void {
  try {
    socket.send(JSON.stringify(message));
  } catch {
    // Connexion morte entre le tri et l'envoi : sa fermeture arrive juste après.
  }
}
