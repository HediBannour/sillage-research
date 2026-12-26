import { useRef, useState, type ReactNode } from "react";
import { BASE } from "~/lib/lang";
import { LOCAL } from "~/lib/mcp";
import { Button } from "~/ui/button";
import { Line, Marked } from "~/ui/code";
import { McpSteps } from "~/ui/mcp-steps";

const TOOLS: [name: string, what: string][] = [
  ["search_catalog", "Cherche une pièce à partir d’un besoin, décrit en français ou en anglais. Il corrige une faute de frappe, et dit quand un mot ne donne rien."],
  ["get_item", "Rend une pièce entière\u00a0: sa fiche pour décider, son code et ses variables pour copier, ou sa consigne pour déléguer."],
  ["get_saas_site", "Rend un site SaaS entier\u00a0: l’analyse de ce qui le fait tenir, sa consigne, ou la page en un seul fichier. Une page longue arrive en plusieurs réponses."],
  ["get_prompt", "Rend la consigne d’une pièce ou d’un site, prête à confier à un agent."],
  ["catalog_overview", "Donne les familles, leur nombre de pièces et les règles communes. Votre agent l’appelle une fois, avant de choisir."],
];

export function McpPage() {
  return (
    <div className="mx-auto max-w-[96rem] px-5 pt-10 pb-28 sm:px-8 sm:pt-16">
      <h1 className="title text-3xl">Serveur MCP</h1>
      <p className="mt-5 max-w-2xl text-lg text-ink-2">Votre agent cherche dans le catalogue et prend les pièces lui-même. Gratuit, open source, sans compte ni clé API.</p>

      <div className="mt-14 grid gap-x-16 gap-y-20 xl:grid-cols-2">
        <Part id="connect" title="Brancher">
          <McpSteps />
          <p className="mt-6 max-w-prose text-sm text-ink-2"><Marked text="La même adresse répond en anglais avec `/en` devant&nbsp;: `/en/mcp`." /></p>
        </Part>
        <Part id="ask" title="Interroger d’ici">
          <Ask />
        </Part>
      </div>

      <Part id="tools" title="Les cinq outils" className="pt-24">
        <dl className="max-w-5xl">
          {TOOLS.map(([name, what]) => (
            <div key={name} className="grid gap-x-8 gap-y-1 border-b border-rule py-4 sm:grid-cols-[13rem_minmax(0,1fr)]">
              <dt className="font-code text-sm leading-7">{name}</dt>
              <dd className="max-w-prose text-ink-2">{what}</dd>
            </div>
          ))}
        </dl>
      </Part>

      <div className="grid gap-x-16 gap-y-20 pt-24 xl:grid-cols-2">
        <Part id="sees" title="Ce qu’il voit">
          <div className="grid max-w-prose gap-4 text-ink-2">
            <p>Les mots que votre agent cherche, et le nom des pièces qu’il prend. Rien d’autre ne lui est envoyé, et surtout pas votre code.</p>
            <p>Ses cinq outils sont en lecture&nbsp;: il ne peut rien écrire dans votre projet, c’est votre agent qui copie. Il ne garde ni demande, ni adresse, ni journal.</p>
          </div>
        </Part>
        <Part id="local" title="Sur votre machine">
          <p className="mb-5 max-w-prose text-ink-2">Le même serveur se lance aussi depuis une copie du dépôt, sans passer par ce site. À la racine, après <code className="text-sm text-ink">pnpm install</code>&nbsp;:</p>
          <Line text={LOCAL} />
        </Part>
      </div>
      <p className="mt-24 max-w-prose text-sm text-ink-2">Claude, ChatGPT, Codex et Cursor sont les marques de leurs propriétaires. Ce projet n’est lié à aucun d’eux.</p>
    </div>
  );
}

function Part({ id, title, className = "", children }: { id: string; title: string; className?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={`min-w-0 ${className}`}>
      <h2 id={id} className="title mb-6 text-xl">{title}</h2>
      {children}
    </section>
  );
}

const NEEDS = ["faire valider une action par une personne", "tiroir sur téléphone", "suivre un coût dans le temps"];
interface Reply {
  text: string;
  /** Le temps de réponse mesuré ici, en millisecondes. Absent quand il n'a pas répondu. */
  took?: number;
}

/** La même demande que celle d'un agent, à la même adresse. */
async function seek(query: string): Promise<Reply> {
  const start = performance.now();
  try {
    const answer = await fetch(`${BASE}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "search_catalog", arguments: { query, limit: 5 } } }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = await answer.text();
    const line = body.split("\n").find((l) => l.startsWith("data: "))?.slice(6) ?? body;
    const { result } = JSON.parse(line) as { result?: { content?: { text?: string }[] } };
    const text = result?.content?.[0]?.text;
    if (!text) throw new Error("réponse vide");
    return { text, took: Math.max(1, Math.round(performance.now() - start)) };
  } catch {
    return { text: "Le serveur n’a pas répondu. Cette copie du site est peut-être servie par un hébergeur qui ne lit que des fichiers\u00a0: le serveur demande Cloudflare Pages, ou une copie du dépôt." };
  }
}

/** Un essai pour de vrai : ce qui s'affiche est ce que votre agent lirait. */
function Ask() {
  const [query, setQuery] = useState(NEEDS[0] ?? "");
  const [reply, setReply] = useState<Reply>();
  const [busy, setBusy] = useState(false);
  const last = useRef(0);
  const ask = async (words: string) => {
    const mine = ++last.current;
    setQuery(words);
    setBusy(true);
    const next = await seek(words.trim());
    // Une réponse lente ne remplace pas celle d'une demande plus récente.
    if (mine !== last.current) return;
    setReply(next);
    setBusy(false);
  };
  return (
    <div className="overflow-hidden rounded-panel border border-rule bg-surface">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          void ask(query);
        }}
        className="border-b border-rule p-5"
      >
        <label htmlFor="mcp-need" className="text-sm font-medium">Le besoin, comme vous le diriez</label>
        <div className="mt-2 flex gap-2">
          <input
            id="mcp-need"
            type="search"
            maxLength={200}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-11 min-w-0 flex-1 rounded-control border border-edge bg-card px-3 pointer-coarse:text-base"
          />
          <Button look="primary" type="submit" className="min-h-11!">Chercher</Button>
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {NEEDS.map((need) => (
            <li key={need}><button type="button" onClick={() => void ask(need)} className="min-h-6 text-start text-ink-2 underline decoration-rule-strong underline-offset-4 hover:text-ink hover:decoration-ink">{need}</button></li>
          ))}
        </ul>
      </form>
      <div className="min-h-52 p-5">
        <p aria-live="polite" className="text-sm text-ink-2">
          {busy ? "Il cherche…" : reply?.took ? `Répondu en ${reply.took.toLocaleString("fr-FR")}\u00a0ms. Voici ce que lit votre agent\u00a0:` : reply ? "Pas de réponse" : "Sa réponse s’affichera ici, telle que votre agent la lit."}
        </p>
        {reply && <pre tabIndex={0} className={`mt-4 font-code text-xs leading-relaxed whitespace-pre-wrap transition-opacity duration-(--sr-dur-quick) ${busy ? "opacity-50" : ""}`}>{reply.text}</pre>}
      </div>
    </div>
  );
}
