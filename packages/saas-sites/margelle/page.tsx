"use client";

import { useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { EndCard, FootLine } from "../kit/end";
import { FaqOpen } from "../kit/faq";
import { Rows } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavBar } from "../kit/nav";
import { Act, Choice, Glyph, Lead, Part, Title } from "../kit/parts";
import { PlanCards } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofWall } from "../kit/proof";

const LOOK: Look = {
  paper: "#f1f7f3",
  card: "#ffffff",
  ink: "#12291f",
  soft: "#4b6257",
  line: "#c6d8cd",
  tint: "#12694c",
  onTint: "#ffffff",
  display: "'Newsreader Variable', Newsreader, serif",
  text: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  round: 14,
  press: 8,
  weight: 520,
  track: -0.035,
  lead: 1.04,
  size: 3.5,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";

const PAGE = `# Brancher le capteur

Le capteur envoie une mesure toutes les **dix secondes**, sans fil et sans compte.

## Obtenir une clé

Ouvrez les réglages, puis «\u00a0Clés\u00a0». Une clé commence par \`mrg_\` et ne s’affiche qu’une fois.

## Envoyer une mesure

- \`puits\`\u00a0: le nom donné à l’installation
- \`niveau\`\u00a0: en mètres, du bord jusqu’à l’eau

## En cas d’erreur

Une réponse 429 veut dire que vous envoyez trop vite. Attendez dix secondes, puis recommencez.`;
const FIX = PAGE.replace("**dix secondes**", "**cinq secondes**").replace("Attendez dix secondes", "Attendez cinq secondes");
const ASKED = ["Pourquoi une erreur 429\u00a0?", "Où trouver ma clé\u00a0?", "Le niveau est en quelle unité\u00a0?"] as const;

interface Block {
  kind: "h1" | "h2" | "p" | "li";
  text: string;
  /** Le titre sous lequel il se trouve. */
  under: string;
}
/** Le strict nécessaire du Markdown : deux niveaux de titre, des paragraphes, des listes. */
function read(source: string): Block[] {
  let under = "";
  return source.split("\n").flatMap((raw): Block[] => {
    const line = raw.trim();
    if (!line) return [];
    if (line.startsWith("## ")) return [{ kind: "h2", text: (under = line.slice(3)), under }];
    if (line.startsWith("# ")) return [{ kind: "h1", text: (under = line.slice(2)), under }];
    return [line.startsWith("- ") ? { kind: "li", text: line.slice(2), under } : { kind: "p", text: line, under }];
  });
}
/** Le gras et le code dans une ligne. */
const rich = (text: string): ReactNode[] =>
  text.split(/(\*\*[^*]+\*\*|`[^`]+`)/).map((part, i) =>
    part.startsWith("**") ? <b key={i} className="font-semibold">{part.slice(2, -2)}</b> : part.startsWith("`") ? <code key={i} className={join(CODE, "rounded-[4px] bg-(--paper) px-1.5 py-0.5 text-[0.875em]")}>{part.slice(1, -1)}</code> : part,
  );

const EMPTY = new Set("dans avec pour quelle quel mon une des les est que qui sur comment pourquoi trouver".split(" "));
/** Des mots nus : sans accent, coupés à cinq lettres pour que « erreurs » trouve « erreur ». */
const roots = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((word) => word.length > 2 && !EMPTY.has(word)).map((word) => word.slice(0, 5));
/** La ligne de la page qui partage le plus de mots avec la question. Son titre compte aussi. */
function find(blocks: Block[], question: string): Block | undefined {
  const asked = roots(question);
  let best: { score: number; block?: Block } = { score: 0 };
  for (const block of blocks) {
    if (block.kind === "h1" || block.kind === "h2") continue;
    const own = roots(block.text);
    const above = roots(block.under);
    const score = asked.reduce((sum, word) => sum + (own.includes(word) ? 2 : 0) + (above.includes(word) ? 1 : 0), 0);
    if (score > best.score) best = { score, block };
  }
  return best.block;
}

const COURSES = [
  { near: 76, far: 97, count: 17, tones: ["#a9b8ae", "#c1cdc4", "#98a99e", "#b5c3b9"] },
  { near: 67, far: 75, count: 15, tones: ["#7d9086", "#6f8379", "#879a90"] },
  { near: 59.5, far: 66, count: 14, tones: ["#566b60", "#4b6055", "#5f7469"] },
  { near: 53, far: 58.7, count: 13, tones: ["#33483d", "#2b3f35", "#3b5146"] },
] as const;
/** Le puits vu d'en haut. Une question fait des ronds ; le ciel y passe en attendant. */
function Well({ asked, className }: { asked: number; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const drops = useRef<{ at: number; x: number; y: number }[]>([]);
  const last = useRef(asked);
  const seen = useRef(0);
  useDrawing(host, (c, { width: w, height: h, time, still }) => {
    seen.current = time;
    if (last.current !== asked) {
      last.current = asked;
      drops.current = [...drops.current, { at: time, x: 0.42 + (asked % 3) * 0.07, y: 0.46 + (asked % 2) * 0.08 }].slice(-7);
    }
    const [x, y, r] = [w / 2, h / 2, Math.min(w, h) * 0.26];
    c.save();
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.clip();
    // Au fond, l'eau rend le ciel : clair d'un côté, dans l'ombre du bord de l'autre.
    const deep = c.createLinearGradient(x - r * 0.7, y - r, x + r * 0.6, y + r);
    deep.addColorStop(0, "#0a3a2c");
    deep.addColorStop(0.42, "#2f8f74");
    deep.addColorStop(1, "#a9dcc8");
    c.fillStyle = deep;
    c.fillRect(0, 0, w, h);
    // Un nuage passe dans le reflet.
    c.fillStyle = "rgb(244 252 248 / 0.5)";
    for (const [dx, dy, wide] of [[0, 0, 0.34], [0.22, 0.05, 0.24], [-0.24, 0.06, 0.2], [0.05, -0.08, 0.2]] as const) {
      c.beginPath();
      c.ellipse(x - r * 1.4 + (((time * 0.05 + 0.32) % 1) * r * 2.8) + dx * r, y - r * 0.3 + dy * r, wide * r, wide * r * 0.42, 0, 0, Math.PI * 2);
      c.fill();
    }
    const falling = still ? [{ at: time - 0.9, x: 0.45, y: 0.52 }] : drops.current;
    for (const drop of falling) {
      const age = time - drop.at;
      for (let ring = 0; ring < 5; ring++) {
        const far = (age - ring * 0.17) * r * 0.75;
        if (far <= 0) continue;
        c.strokeStyle = `rgb(240 250 245 / ${Math.max(0, 0.85 - age * 0.3 - ring * 0.1)})`;
        c.lineWidth = Math.max(1, r * 0.018 * (1 - ring * 0.14));
        c.beginPath();
        c.arc(x + (drop.x - 0.5) * r, y + (drop.y - 0.5) * r, far, 0, Math.PI * 2);
        c.stroke();
      }
    }
    // L'ombre du bord sur l'eau : un croissant, du côté d'où vient la lumière.
    const shade = c.createRadialGradient(x + r * 0.28, y + r * 0.3, r * 0.82, x + r * 0.28, y + r * 0.3, r * 1.42);
    shade.addColorStop(0, "rgb(3 24 17 / 0)");
    shade.addColorStop(1, "rgb(3 24 17 / 0.9)");
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
    c.restore();
    return true;
  });
  const at = (angle: number, r: number) => `${(100 + Math.cos(angle) * r).toFixed(1)} ${(100 + Math.sin(angle) * r).toFixed(1)}`;
  // Le bord, puis les assises qui descendent : plus serrées et plus sombres à chaque rang.
  const stones = COURSES.flatMap(({ near, far, count, tones }, row) =>
    Array.from({ length: count }, (_, i) => {
      const gap = row ? 0.012 : 0.03;
      const [from, to] = [((i + row / 2) / count) * Math.PI * 2 + gap, ((i + 1 + row / 2) / count) * Math.PI * 2 - gap];
      const out = far - (row ? 0 : (i * 7) % 5);
      return <path key={`${row}-${i}`} d={`M${at(from, near)}A${near} ${near} 0 0 1 ${at(to, near)}L${at(to, out)}A${out} ${out} 0 0 0 ${at(from, out)}Z`} fill={tones[(i * 3) % tones.length]} />;
    }),
  );
  return (
    <div aria-hidden className={join("relative aspect-square", className)}>
      <div ref={host} className="absolute inset-0" />
      <svg viewBox="0 0 200 200" className="absolute inset-0 size-full stroke-(--ink) [stroke-linejoin:round] [stroke-width:1.2]">{stones}</svg>
    </div>
  );
}

function Docs({ onAsk }: { onAsk: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [source, setSource] = useState(PAGE);
  const [side, setSide] = useState<"write" | "read">("read");
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const blocks = useMemo(() => read(source), [source]);
  const found = asked ? find(blocks, asked) : undefined;
  const ask = (text: string) => {
    if (!text.trim()) return;
    setQuestion(text);
    setAsked(text);
    setSide("read");
    onAsk();
    // On ne fait défiler que la page de doc, jamais celle du site.
    requestAnimationFrame(() => {
      const mark = page.current?.querySelector<HTMLElement>("mark");
      if (mark && page.current) page.current.scrollBy({ top: mark.getBoundingClientRect().top - page.current.getBoundingClientRect().top - 90 });
    });
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    ask(question);
  };
  useTour(host, [
    [1400, () => setSource(FIX)],
    [2100, () => ask(ASKED[0])],
  ], 0.25);
  return (
    <div ref={host} data-part="demo" id="demo" className="overflow-hidden rounded-(--round) border border-(--line) bg-(--card) shadow-[0_40px_70px_-45px_rgb(18_41_31/0.55)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--line) px-4 py-2.5">
        <p className={join(CODE, "text-[0.875rem] text-(--soft)")}>docs/capteur.md</p>
        <Choice label="Écrire ou lire" className="lg:hidden" options={[["write", "Écrire"], ["read", "Lire"]]} value={side} onChange={setSide} />
        {source !== PAGE && <button type="button" onClick={() => setSource(PAGE)} className={join(RING, "min-h-11 cursor-pointer text-[0.9375rem] underline underline-offset-4")}>Revenir au texte d’origine</button>}
      </div>
      <div className="grid lg:h-[27rem] lg:grid-cols-[1fr_1.15fr]">
        <textarea value={source} onChange={(e) => setSource(e.currentTarget.value)} spellCheck={false} aria-label="Texte de la page, en Markdown" className={join(RING, CODE, "h-[24rem] resize-none border-(--line) bg-(--paper) p-5 text-[1rem] leading-relaxed -outline-offset-3! lg:h-full lg:border-e lg:text-[0.875rem]", side === "read" && "max-lg:hidden")} />
        <div ref={page} tabIndex={0} role="region" aria-label="La page publiée" className={join(RING, "relative h-[24rem] overflow-y-auto scroll-smooth p-6 motion-reduce:scroll-auto -outline-offset-3! [scrollbar-width:thin] sm:p-8 lg:h-full", side === "write" && "max-lg:hidden")}>
          {blocks.map((block, i) => {
            const lit = block === found;
            const words = lit ? <mark className="bg-[#ffe37a] box-decoration-clone px-1 text-inherit">{rich(block.text)}</mark> : rich(block.text);
            if (block.kind === "h1") return <p key={i} role="heading" aria-level={2} className="font-(family-name:--display) text-[2rem] leading-tight font-(--title-weight)">{words}</p>;
            if (block.kind === "h2") return <p key={i} role="heading" aria-level={3} className="mt-7 text-[1.1875rem] font-semibold">{words}</p>;
            return <p key={i} className={join("mt-3 leading-relaxed", block.kind === "li" && "relative ps-5 before:absolute before:start-0 before:top-[0.62em] before:size-1.5 before:rounded-full before:bg-(--tint)")}>{words}</p>;
          })}
        </div>
      </div>
      <form onSubmit={submit} className="grid gap-3 border-t border-(--line) bg-(--paper) p-4 lg:grid-cols-[1.1fr_1fr] lg:gap-6">
        <div className="min-w-0">
          <div className="flex gap-2">
            <input value={question} onChange={(e) => setQuestion(e.currentTarget.value)} aria-label="Une question sur cette page" placeholder="Une question sur cette page" className={join(RING, "h-11 min-w-0 flex-1 rounded-(--press) border border-(--line) bg-(--card) px-3.5 text-[1rem] placeholder:text-(--soft)")} />
            <Act type="submit"><Glyph name="search" />Demander</Act>
          </div>
          <p className="mt-2 flex flex-wrap gap-x-4 text-[0.9375rem]">{ASKED.map((one) => <button key={one} type="button" onClick={() => ask(one)} className={join(RING, "min-h-11 cursor-pointer text-(--soft) underline decoration-(--line) underline-offset-4 hover:text-(--ink)")}>{one}</button>)}</p>
        </div>
        <p aria-live="polite" className="self-center leading-snug">{!asked ? <span className="text-(--soft)">La réponse vient de la page, jamais d’ailleurs.</span> : found ? <><b className="font-semibold">{found.under}.</b> {rich(found.text)}</> : "Rien dans cette page ne répond à cette question. Margelle le note pour la personne qui écrit la doc."}</p>
      </form>
    </div>
  );
}

const Diff = () => (
  <div className={join(CODE, "overflow-hidden rounded-(--round) border border-(--line) bg-(--card) text-[0.875rem] leading-7")}>
    <p className="border-b border-(--line) px-5 py-2.5 text-(--soft)">capteur.ts, il y a six minutes</p>
    <p className="bg-[#fbe4e1] px-5">- const pause = 10_000;</p>
    <p className="bg-[#daf0e2] px-5">+ const pause = 5_000;</p>
    <p className="mt-2 border-t border-(--line) bg-(--paper) px-5 py-3 font-[Albert_Sans_Variable] text-[1rem] leading-snug"><b className="font-semibold">Deux phrases de la doc parlent de dix secondes.</b> <span className="text-(--soft)">Margelle propose de les corriger dans la même demande.</span></p>
  </div>
);
const Missing = () => (
  <dl className="grid gap-px overflow-hidden rounded-(--round) border border-(--line) bg-(--line)">
    {[["Comment changer la pile\u00a0?", 31], ["Fonctionne-t-il sous la pluie\u00a0?", 18], ["Peut-on relier deux puits\u00a0?", 7]].map(([what, times]) => (
      <div key={what} className="flex items-baseline justify-between gap-4 bg-(--card) px-5 py-4"><dt>{what}</dt><dd className="whitespace-nowrap text-(--soft) tabular-nums">{times} fois</dd></div>
    ))}
  </dl>
);
/** Des feuilles empilées : la plus récente devant, les autres dépassent. */
const Sheets = () => (
  <div className="relative h-64">
    {["Version 1", "Version 2", "Version 3", "Version 4"].map((name, i) => (
      <div key={name} className="absolute h-44 w-3/5 rounded-(--round) border border-(--line) bg-(--card) px-5 py-3 shadow-[0_10px_24px_-18px_rgb(18_41_31/0.6)]" style={{ insetInlineStart: `${i * 12}%`, top: `${i * 1.6}rem` }}>
        <p className={join("font-semibold", i === 3 ? "text-(--tint)" : "text-(--soft)")}>{name}</p>
        {i === 3 && <div aria-hidden className="mt-4 grid gap-2.5">{[72, 94, 88, 56].map((wide) => <span key={wide} className="h-2 rounded-full bg-(--line)" style={{ width: `${wide}%` }} />)}</div>}
      </div>
    ))}
  </div>
);

export function MargellePage() {
  const [asked, setAsked] = useState(0);
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none stroke-(--tint) stroke-3"><circle cx="12" cy="12" r="9" strokeDasharray="5 2.07" /><circle cx="12" cy="12" r="3.5" className="fill-(--tint)" strokeWidth="0" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Margelle" mark={mark} links={[["Essayer", "#demo"], ["Le métier", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Relier un dépôt", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-10 pb-(--air) sm:px-8 lg:px-12">
          <div className="mx-auto max-w-(--wide)">
            <div className="grid items-center gap-x-10 sm:grid-cols-[1fr_auto]">
              <div>
                <h1 className="max-w-[10em] font-(family-name:--display) text-[clamp(3rem,7.6vw,6.25rem)] leading-[0.94] font-(--title-weight) tracking-[-0.05em]">Penchez-vous, la réponse est au fond</h1>
                <Lead className="mt-6">Margelle publie la doc depuis votre dépôt, la corrige quand le code change et répond avec vos phrases à vous.</Lead>
              </div>
              <Well asked={asked} className="w-[clamp(11rem,25vw,20rem)] max-sm:mt-8" />
            </div>
            <div className="mt-10"><Docs onAsk={() => setAsked((n) => n + 1)} /></div>
          </div>
        </section>
        <Rows
          tone="card"
          title="Une doc juste est une doc qu’on n’a pas à surveiller"
          items={[
            { title: "Le code change, la phrase aussi", text: "À chaque demande de fusion, Margelle relit les pages qui parlent du code touché. Vous acceptez la correction ou vous la barrez.", figure: <Diff /> },
            { title: "Ce qu’on cherche sans trouver", text: "Les questions restées sans réponse arrivent chaque lundi, de la plus posée à la moins posée. C’est la liste de ce qu’il faut écrire.", figure: <Missing /> },
            { title: "Chaque version garde sa page", text: "La doc de la version 2 reste ouverte tant que quelqu’un s’en sert. Le lecteur sait toujours laquelle il lit.", figure: <Sheets /> },
          ]}
        />
        <ProofWall
          title="Des équipes qui écrivent peu, et bien"
          voices={[
            { text: "Le support posait un lien vers la doc dans une réponse sur dix. C’est une sur deux aujourd’hui, et les réponses sont plus courtes.", who: "Awa Delmas", role: "support chez Bruine" },
            { text: "J’ai supprimé quarante pages le premier mois. Personne ne les avait ouvertes, personne ne l’a remarqué.", who: "Yann Prigent", role: "rédacteur technique" },
            { text: "La doc vit dans le même dossier que le code. On ne discute plus de qui doit la mettre à jour.", who: "Lina Osei", role: "développeuse chez Quai 9" },
            { text: "Elle dit «\u00a0je ne sais pas\u00a0». Ça a l’air de rien, c’est ce qui nous a décidés.", who: "Marc Tissot", role: "directeur technique de Halage" },
          ]}
          note="Témoignages d’exemple&nbsp;: ces personnes et ces entreprises sont imaginaires."
        />
        <Part name="extra" tone="ink" inner="grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
          <Title>Lue par des gens, et par leurs outils</Title>
          <div className="grid gap-6 text-[1.125rem] leading-relaxed">
            <p>Beaucoup de vos lecteurs demandent à un assistant avant d’ouvrir la doc. Chaque page de Margelle existe donc deux fois&nbsp;: mise en forme pour les yeux, en texte nu pour les programmes.</p>
            <p className={join(CODE, "overflow-x-auto rounded-(--press) border border-(--line) px-4 py-3 text-[0.9375rem] whitespace-nowrap")}>docs.exemple.fr/capteur<b className="font-normal text-[#ffe37a]">.md</b></p>
            <p className="text-(--soft)">Ajoutez «&nbsp;.md&nbsp;» à l’adresse, vous avez le fichier. Un sommaire de toutes les pages attend à la racine, dans llms.txt.</p>
          </div>
        </Part>
        <PlanCards
          title="Gratuit tant que vous êtes seul à écrire"
          plans={[
            { name: "Seau", price: "0\u00a0€", per: "pour toujours", text: "Pour un projet ouvert ou une première version.", points: ["Une personne qui écrit", "Pages sans limite", "Votre propre adresse"], act: "Relier un dépôt" },
            { name: "Puits", price: "90\u00a0€", per: "par mois, pour toute l’équipe", text: "Pour un produit que des gens utilisent.", points: ["Relecture à chaque fusion", "Questions sans réponse, chaque lundi", "Pages privées et versions"], act: "Essayer un mois" },
          ]}
          note="Le nombre de lecteurs et de questions ne change jamais le prix."
        />
        <FaqOpen
          tone="card"
          title="Avant de vous pencher"
          items={[
            ["D’où viennent les réponses\u00a0?", "De vos pages, et de rien d’autre. Chaque réponse montre la phrase dont elle vient. Quand rien ne correspond, elle le dit."],
            ["Faut-il quitter nos fichiers\u00a0?", "Non. Ce sont des fichiers Markdown dans votre dépôt, avant comme après. Si vous partez, il n’y a rien à récupérer."],
            ["Qui a le dernier mot sur une correction\u00a0?", "Vous. Margelle ouvre une proposition, elle ne publie jamais seule."],
            ["Et plusieurs langues\u00a0?", "Une page, un fichier par langue. Celle qui a pris du retard porte un signe, avec la date de l’original."],
          ]}
        />
        <EndCard title="Posez votre doc au bord" lead="Un dépôt, un dossier, une adresse. Votre première page est en ligne avant la fin du café." act={["Relier un dépôt", "#haut"]} art={<Well asked={asked} className="mx-auto -mt-4 mb-6 w-40" />} />
      </main>
      <FootLine name="Margelle" mark={mark} links={[["Essayer", "#demo"], ["Le métier", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Margelle, ses clients et ses tarifs sont imaginaires. La recherche du haut est réelle&nbsp;: elle compare les mots de votre question à ceux de la page, dans votre navigateur." />
    </div>
  );
}
