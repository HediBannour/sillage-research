"use client";

import "@fontsource-variable/newsreader/index.css";
import "@fontsource-variable/albert-sans/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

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

/** Ce qu'un site règle d'un coup : ses couleurs, ses polices, la forme de ses coins et de ses titres. */
interface Look {
  /** Le fond, et la surface posée dessus. */
  paper: string;
  card: string;
  /** Le texte, le texte second, les filets. */
  ink: string;
  soft: string;
  line: string;
  /** L'accent, et le texte posé dessus. */
  tint: string;
  onTint: string;
  /** Police des titres, puis du texte. */
  display: string;
  text: string;
  dark?: boolean;
  /** Coins des surfaces et des boutons, en pixels. */
  round?: number;
  press?: number;
  /** Titres : graisse, approche en em, interligne, taille la plus grande en rem. */
  weight?: number;
  track?: number;
  lead?: number;
  size?: number;
  /** Largeur du contenu et respiration des sections, en rem. */
  wide?: number;
  air?: number;
}

/** La luminance d'une couleur en #rrggbb, puis le contraste entre deux : la formule de la norme WCAG. */
const lit = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(lit(a), lit(b)) + 0.05) / (Math.min(lit(a), lit(b)) + 0.05);
/** La part de texte dans la surface d'une section de couleur. */
const SURFACE = 9;
/** `part` % de `a` dans `b`, comme le fait `color-mix(in srgb, …)`. */
const blend = (a: string, part: number, b: string) =>
  `#${[1, 3, 5].map((at) => Math.round((Number.parseInt(a.slice(at, at + 2), 16) * part + Number.parseInt(b.slice(at, at + 2), 16) * (100 - part)) / 100).toString(16).padStart(2, "0")).join("")}`;
/** Le texte second d'une section de couleur : aussi doux que possible, mais lisible jusque sur ses surfaces. Certaines paires n'en laissent presque pas la place. */
const softest = (ink: string, paper: string) => [80, 86, 92].map((part) => blend(ink, part, paper)).find((shade) => contrast(shade, blend(ink, SURFACE, paper)) >= 4.5) ?? ink;

/** Le réglage devient des variables CSS : les briques n'ont aucune couleur à elles. */
function dressed(look: Look): CSSProperties {
  // Dans une section d'encre, un accent trop proche de l'encre se perdrait : la couleur du fond le remplace.
  const lost = contrast(look.tint, look.ink) < 3;
  const { round = 16, press = 10, weight = 600, track = -0.02, lead = 1.08, size = 3.25, wide = 76, air = 8 } = look;
  return {
    ...SOURCES,
    "--page-lamp": lost ? look.paper : look.tint,
    "--page-on-lamp": lost ? look.ink : look.onTint,
    "--page-ink-soft": softest(look.paper, look.ink),
    "--page-tint-soft": softest(look.onTint, look.tint),
    "--paper": look.paper,
    "--card": look.card,
    "--ink": look.ink,
    "--soft": look.soft,
    "--line": look.line,
    "--tint": look.tint,
    "--on-tint": look.onTint,
    "--display": look.display,
    "--round": `${round}px`,
    "--press": `${press}px`,
    "--title-weight": weight,
    "--title-track": `${track}em`,
    "--title-lead": lead,
    "--title-size": `clamp(${Math.min(2, size * 0.68).toFixed(2)}rem, ${(size * 1.55).toFixed(2)}vw, ${size}rem)`,
    "--wide": `${wide}rem`,
    "--air": `clamp(${(air * 0.55).toFixed(2)}rem, ${(air * 1.25).toFixed(1)}vw, ${air}rem)`,
    colorScheme: look.dark ? "dark" : "light",
    fontFamily: look.text,
    lineHeight: 1.5,
    background: look.paper,
    color: look.ink,
  } as CSSProperties;
}

/** Une section peut porter d'autres couleurs que la page : la surface, le texte devenu fond, ou l'accent. */
type Tone = "paper" | "card" | "ink" | "tint";
const mixed = (a: string, part: number, b: string) => `color-mix(in oklab, var(${a}) ${part}%, var(${b}))`;
const swap = (paper: string, ink: string, soft: string, tint: string, onTint: string) =>
  ({
    "--paper": `var(${paper})`,
    "--ink": `var(${ink})`,
    "--card": mixed(ink, SURFACE, paper),
    "--soft": `var(${soft})`,
    "--line": mixed(ink, 26, paper),
    "--tint": `var(${tint})`,
    "--on-tint": `var(${onTint})`,
  }) as CSSProperties;
/** Les couleurs de la page gardent un second nom : une variable ne peut pas se définir par elle-même. */
const SOURCES = { "--page-paper": "var(--paper)", "--page-ink": "var(--ink)", "--page-card": "var(--card)", "--page-tint": "var(--tint)", "--page-on-tint": "var(--on-tint)" } as CSSProperties;
const TONES: Record<Tone, CSSProperties | undefined> = {
  paper: undefined,
  card: { background: "var(--card)" },
  ink: { ...swap("--page-ink", "--page-paper", "--page-ink-soft", "--page-lamp", "--page-on-lamp"), background: "var(--paper)", color: "var(--ink)" },
  tint: { ...swap("--page-tint", "--page-on-tint", "--page-tint-soft", "--page-on-tint", "--page-tint"), background: "var(--paper)", color: "var(--ink)" },
};

/** Le contour du clavier, partout le même : la couleur du texte. Sans « outline-none » : il éteindrait aussi celui-ci. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

let holds = 0;
let before = { overflow: "", gutter: "" };

function hold() {
  holds++;
  if (holds > 1) return;
  const { style, clientWidth } = document.documentElement;
  before = { overflow: style.overflow, gutter: style.scrollbarGutter };
  // La barre de défilement s'en va, sa place reste prise : rien ne se décale.
  if (window.innerWidth > clientWidth) style.scrollbarGutter = "stable";
  style.overflow = "hidden";
}
function release() {
  holds--;
  if (holds > 0) return;
  const { style } = document.documentElement;
  style.overflow = before.overflow;
  style.scrollbarGutter = before.gutter;
}

/** Retient la page derrière une fenêtre : elle ne défile plus tant que l'une d'elles est ouverte. */
function usePageHold(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    hold();
    return release;
  }, [active]);
}

/** Une section. Son nom sert à la fiche, qui y mène, et aux contrôles, qui la cherchent. */
function Part({ name, id, tone = "paper", className, inner, children }: { name: string; id?: string; tone?: Tone; className?: string; inner?: string; children: ReactNode }) {
  return (
    <section id={id} data-part={name} style={TONES[tone]} className={join("scroll-mt-16 px-5 py-(--air) sm:px-8 lg:px-12", className)}>
      <div className={join("mx-auto max-w-(--wide)", inner)}>{children}</div>
    </section>
  );
}

const TITLE = "font-(family-name:--display) text-(length:--title-size) leading-(--title-lead) font-(--title-weight) tracking-(--title-track) text-balance";
function Title({ className, children }: { className?: string; children: ReactNode }) {
  return <h2 className={join(TITLE, className)}>{children}</h2>;
}
/** Le texte sous un titre : une largeur de lecture, la couleur seconde. */
function Lead({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={join("max-w-[38em] text-[1.0625rem] leading-relaxed text-(--soft) sm:text-[1.125rem]", className)}>{children}</p>;
}

type PressKind = "solid" | "line" | "bare";
const PRESS: Record<PressKind, string> = {
  solid: "bg-(--tint) px-5 text-(--on-tint) hover:bg-[color-mix(in_oklab,var(--tint)_90%,var(--ink))]",
  line: "border border-(--line) px-5 hover:border-(--ink)",
  bare: "underline decoration-(--line) decoration-2 underline-offset-6 hover:decoration-(--ink)",
};
const pressed = (kind: PressKind, className?: string) =>
  join(RING, "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-(--press) text-[0.9375rem] font-semibold transition-[background-color,border-color,text-decoration-color,scale] duration-150 active:scale-[0.98]", PRESS[kind], className);
/** Un lien qui a l'air d'un bouton. */
function Go({ kind = "solid", className, ...rest }: ComponentProps<"a"> & { kind?: PressKind }) {
  return <a className={pressed(kind, className)} {...rest} />;
}
function Act({ kind = "solid", className, ...rest }: ComponentProps<"button"> & { kind?: PressKind }) {
  return <button type="button" className={pressed(kind, className)} {...rest} />;
}

const DRAWN = {
  check: "M4 12.5l5 5L20 6.5",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  cross: "M6 6l12 12M18 6L6 18",
  down: "M6 9l6 6 6-6",
  search: "M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM20 20l-4.8-4.8",
  play: "M8 5.5v13l11-6.5z",
  pause: "M8 5v14M16 5v14",
} as const;
/** Un pictogramme au trait, de la taille du texte. Toujours décoratif : le mot est à côté. */
function Glyph({ name, className }: { name: keyof typeof DRAWN; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.25em] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={DRAWN[name]} />
    </svg>
  );
}

/** Un choix parmi quelques-uns, tous visibles. Des boutons radio : les flèches du clavier passent de l'un à l'autre. */
function Choice<T extends string>({ label, options, value, onChange, className, item }: { label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (value: T) => void; className?: string; item?: string }) {
  const name = useId();
  return (
    <fieldset className={join("flex flex-wrap gap-1.5", className)}>
      <legend className="sr-only">{label}</legend>
      {options.map(([key, text]) => (
        <label
          key={key}
          className={join(
            "relative inline-flex min-h-11 cursor-pointer items-center justify-center rounded-(--press) border px-4 text-[0.9375rem] transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-(--ink)",
            value === key ? "border-(--tint) bg-(--tint) text-(--on-tint)" : "border-(--line) hover:border-(--ink)",
            item,
          )}
        >
          <input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange(key)} className="absolute inset-0 cursor-pointer appearance-none rounded-[inherit] outline-none" />
          {text}
        </label>
      ))}
    </fieldset>
  );
}

/** Un mot, et l'endroit de la page où il mène. */
type Way = readonly [string, string];
interface NavProps {
  name: string;
  /** Le signe devant le nom. */
  mark?: ReactNode;
  links: readonly Way[];
  act: Way;
}

function Brand({ name, mark, className }: Pick<NavProps, "name" | "mark"> & { className?: string }) {
  return (
    <a href="#haut" className={join(RING, "inline-flex min-h-11 items-center gap-2.5 rounded-(--press) font-(family-name:--display) text-[1.25rem] font-(--title-weight) tracking-(--title-track)", className)}>
      {mark}
      {name}
    </a>
  );
}
const LINK = join(RING, "inline-flex min-h-11 items-center rounded-(--press) text-[0.9375rem] text-(--soft) transition-colors duration-150 hover:text-(--ink)");

/** Ouvert, un menu tient la page : elle ne défile plus derrière lui, et Tab en fait le tour. Un lien suivi, Échap ou un appui à côté le referment. */
function Menu({ className, children }: { className?: string; children: ReactNode }) {
  const box = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  usePageHold(open);
  const shut = () => {
    if (box.current) box.current.open = false;
    setOpen(false);
  };
  useEffect(() => {
    const menu = box.current;
    if (!open || !menu) return;
    const ears = new AbortController();
    const { signal } = ears;
    const keys = (event: globalThis.KeyboardEvent) => {
      const stops = [...menu.querySelectorAll<HTMLElement>("summary, a")];
      if (event.key === "Escape") {
        shut();
        stops[0]?.focus();
      }
      const at = stops.findIndex((stop) => stop === document.activeElement);
      if (event.key !== "Tab" || (at >= 0 && at !== (event.shiftKey ? 0 : stops.length - 1))) return;
      event.preventDefault();
      stops.at(event.shiftKey ? -1 : 0)?.focus();
    };
    const away = ({ target }: Event) => target instanceof Node && !menu.contains(target) && shut();
    // Une fenêtre élargie remplace le menu par ses liens : caché, il ne doit plus rien retenir.
    const fit = () => menu.getClientRects().length === 0 && shut();
    window.addEventListener("keydown", keys, { signal });
    window.addEventListener("pointerdown", away, { signal });
    window.addEventListener("resize", fit, { signal });
    return () => ears.abort();
  }, [open]);
  return (
    <details ref={box} onToggle={(event) => setOpen(event.currentTarget.open)} onClick={({ target }) => target instanceof Element && target.closest("a") && shut()} className={join("group", className)}>
      {children}
    </details>
  );
}

/** Sur téléphone, les liens se rangent derrière un bouton que le navigateur sait ouvrir seul. Couché, l'écran est plus court que la liste : elle défile. */
function Drawer({ links, act, className }: Pick<NavProps, "links" | "act"> & { className?: string }) {
  return (
    <Menu className={className}>
      <summary className={join(RING, "flex size-11 cursor-pointer list-none items-center justify-center rounded-(--press) [&::-webkit-details-marker]:hidden")}>
        <span className="sr-only">Menu</span>
        <span aria-hidden className="grid w-5 gap-1.5">
          <span className="h-0.5 rounded-full bg-current transition-[translate,rotate] duration-200 group-open:translate-y-1 group-open:rotate-45" />
          <span className="h-0.5 rounded-full bg-current transition-[translate,rotate] duration-200 group-open:-translate-y-1 group-open:-rotate-45" />
        </span>
      </summary>
      <div className="absolute inset-x-0 top-full z-60 max-h-[calc(100dvh-5.5rem)] overflow-y-auto overscroll-contain border-y border-(--line) bg-(--paper) px-5 pt-1 pb-5 text-(--ink) shadow-[0_24px_48px_-24px_rgb(0_0_0/0.35)]">
        {links.map(([label, href]) => (
          <a key={href} href={href} className={join(RING, "flex min-h-13 items-center border-b border-(--line) text-[1.125rem]")}>{label}</a>
        ))}
        <Go href={act[1]} className="mt-4 w-full">{act[0]}</Go>
      </div>
    </Menu>
  );
}

/* Les barres ont la marge des sections : le nom tombe à l'aplomb des titres, à toute largeur. */

/** La barre la plus connue : le nom, les liens, l'action. Elle reste en haut. */
function NavBar({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper)">
      <nav aria-label="Principale" className="relative mx-auto flex h-16 max-w-[calc(var(--wide)+6rem)] items-center gap-8 px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <div className="hidden flex-1 gap-7 md:flex">{links.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>)}</div>
        <Go href={act[1]} className="ms-auto max-md:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="ms-auto md:hidden" />
      </nav>
    </header>
  );
}

interface EndBlock {
  title: string;
  lead?: string;
  tone?: Tone;
}

/** Un cadre centré, qui reprend un dessin du haut de la page. */
function EndCard({ title, lead, act, art, tone }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone}>
      <div className="relative overflow-hidden rounded-[calc(var(--round)*1.5)] border border-(--line) bg-(--card) px-6 py-14 text-center sm:px-12 sm:py-20">
        {art}
        <Title className="relative mx-auto max-w-[16em]">{title}</Title>
        {lead && <Lead className="relative mx-auto mt-5">{lead}</Lead>}
        <Go href={act[1]} className="relative mt-8">{act[0]}</Go>
      </div>
    </Part>
  );
}

// --- Pieds de page ----------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** Ce qui n'est pas vrai sur cette page. Toujours dit. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** Une seule ligne. */
function FootLine({ name, mark, links, note }: FootProps) {
  return (
    <footer data-part="foot" className="border-t border-(--line) px-5 py-8 sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-(--wide) flex-wrap items-center gap-x-7 gap-y-1">
        <span className="me-auto flex items-center gap-2.5 font-semibold">{mark}{name}</span>
        {links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}
        <p className="w-full pt-3 text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
      </div>
    </footer>
  );
}

/** Une question, et sa réponse. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

/** Tout est ouvert : rien à déplier, on lit en diagonale. */
function FaqOpen({ title, lead, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <dl className="mt-12 grid gap-x-14 gap-y-10 md:grid-cols-2">
        {items.map(([question, answer]) => (
          <div key={question}>
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="mt-2 leading-relaxed text-(--soft)">{answer}</dd>
          </div>
        ))}
      </dl>
    </Part>
  );
}

interface Feature {
  title: string;
  text: string;
  /** Ce qui le montre : un vrai morceau du produit, dessiné par le site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** De grandes rangées, l'image d'un côté puis de l'autre. */
function Rows({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-14 grid gap-16 lg:gap-24">
        {items.map((item, i) => (
          <li key={item.title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className={join("min-w-0", i % 2 === 1 && "lg:order-2")}>{item.figure}</div>
            <div className="max-w-md">
              <h3 className="font-(family-name:--display) text-[clamp(1.5rem,2.6vw,2.125rem)] leading-[1.15] font-(--title-weight) tracking-(--title-track)">{item.title}</h3>
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </Part>
  );
}

interface Plan {
  name: string;
  price: string;
  /** Ce qui suit le prix : « par mois », « pour toujours ». */
  per: string;
  text: string;
  points: readonly string[];
  act: string;
}
interface PlanBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  note?: string;
}
const Points = ({ points, className }: { points: readonly string[]; className?: string }) => (
  <ul className={join("grid content-start gap-2.5", className)}>
    {points.map((point) => <li key={point} className="flex gap-2.5 leading-snug"><Glyph name="check" className="mt-px text-(--tint)" />{point}</li>)}
  </ul>
);
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Les offres côte à côte. Celle que l'on conseille est posée sur l'accent. */
function PlanCards({ title, lead, plans, best, tone, note }: PlanBlock & { plans: readonly Plan[]; best?: number }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className={join("mt-12 grid grid-cols-[minmax(0,1fr)] gap-5", plans.length > 2 ? "lg:grid-cols-3" : "md:grid-cols-2")}>
        {plans.map((plan, i) => (
          <li key={plan.name} style={i === best ? TONES.tint : undefined} className={join("flex flex-col rounded-(--round) border p-7", i === best ? "border-transparent" : "border-(--line) bg-(--card)")}>
            <h3 className="text-[1.125rem] font-semibold">{plan.name}</h3>
            <p className="mt-4 flex flex-wrap items-baseline gap-2"><span className="font-(family-name:--display) text-[2.75rem] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums min-[360px]:whitespace-nowrap">{plan.price}</span>{plan.per}</p>
            <p className="mt-4 leading-relaxed text-(--soft)">{plan.text}</p>
            <Points points={plan.points} className="mt-6 mb-8" />
            <Go href="#debut" kind={i === best ? "solid" : "line"} className="mt-auto">{plan.act}</Go>
          </li>
        ))}
      </ul>
      <Note>{note}</Note>
    </Part>
  );
}

const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Vrai si le système demande moins de mouvement, ou si l'élément vit sous un
 * conteneur `data-motion="reduce"`. Se met à jour si l'un des deux change.
 */
function useReducedMotion(ref?: RefObject<Element | null>): boolean {
  const subscribe = useCallback((notify: () => void) => {
    const media = window.matchMedia(QUERY);
    const observer = new MutationObserver(notify);
    media.addEventListener("change", notify);
    observer.observe(document.documentElement, {
      attributes: true,
      subtree: true,
      attributeFilter: ["data-motion"],
    });
    return () => {
      media.removeEventListener("change", notify);
      observer.disconnect();
    };
  }, []);

  const read = useCallback(() => {
    if (window.matchMedia(QUERY).matches) return true;
    const from = ref?.current ?? document.documentElement;
    return from.closest('[data-motion="reduce"]') !== null;
  }, [ref]);

  return useSyncExternalStore(subscribe, read, () => false);
}

/**
 * canvas-surface : cycle de vie d'un canvas décoratif, en 2D ou en WebGL2.
 *
 * - devicePixelRatio plafonné à 2 ;
 * - résolution baissée, jusqu'à la moitié, si la machine reste sous 24 images par seconde, et rendue si cela n'a rien changé ;
 * - aucune image calculée hors viewport ou onglet masqué ;
 * - rendu à la demande : la scène ne continue que si `draw` renvoie true ;
 * - une image isolée est dessinée deux fois : WebKit montre sinon la précédente ;
 * - cadre redimensionné : redessiné dans la même image, sans clignotement ;
 * - couleurs lues dans les tokens CSS, quel que soit leur format, et relues quand le thème change ;
 * - shader compilé à côté du fil principal, quand le navigateur sait le faire : la page ne se fige pas à l'ouverture ;
 * - contexte WebGL perdu (veille, pilote relancé) : la scène se reconstruit dès qu'il revient ;
 * - `destroy()` rend tout au navigateur, contexte WebGL compris.
 */

type Rgba = [number, number, number, number];

interface Frame {
  /** Taille du tampon, en pixels physiques. */
  width: number;
  height: number;
  /** Ce que `bleed` ajoute en bas, compris dans `height`. */
  below: number;
  dpr: number;
  /** Secondes de rendu effectif : l'horloge s'arrête quand la scène est en pause. */
  time: number;
  delta: number;
  /** Couleurs demandées dans `colors`, dans le même ordre, composantes de 0 à 1. */
  colors: Rgba[];
}

interface Surface {
  /** Demande une image. Sans effet hors viewport : elle sera calculée au retour. */
  invalidate: () => void;
  destroy: () => void;
}

interface LoopOptions {
  /** Densité maximale de la scène. 2 par défaut ; moins pour un shader lourd, dont les formes sont douces. */
  maxDpr?: number;
  /** Densité minimale : un shader n'a pas d'anticrénelage, il s'adoucit en dessinant plus fin que l'écran. 1 par défaut. */
  minDpr?: number;
  /** Images par seconde sous lesquelles la résolution baisse. 24 par défaut. */
  floor?: number;
  /** Variables CSS à lire, quatre au plus, par leur nom. */
  colors?: string[];
  /** Longueur CSS dessinée en plus sous l'hôte. Rien par défaut. */
  bleed?: string;
  /** Renvoie true pour demander l'image suivante. */
  draw: (frame: Frame) => boolean;
}

const MAX_DPR = 2;
/** Sous ce rythme, la machine peine. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Propriétés qui acceptent une couleur sans effet visible sur un canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

/** Convertit "rgb(1 2 3)", "rgba(1, 2, 3, .5)" ou "color(srgb .1 .2 .3)" en composantes 0-1. */
function parseColor(value: string): Rgba {
  const numbers = (value.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const scale = value.startsWith("color(") ? 1 : 255;
  // Une couleur plus vive que l'écran ne sait montrer dépasse 0 ou 1.
  const part = (i: number) => Math.max(0, Math.min(1, (numbers[i] ?? 0) / scale));
  return [part(0), part(1), part(2), numbers[3] ?? 1];
}

/** Ce qui change les couleurs sans transition : un thème posé sur la page alors que les transitions sont coupées, ou celui du système. */
const readers = new Set<() => void>();
let unwatch: (() => void) | undefined;

/** Un seul guetteur pour toute la page, quel que soit le nombre de scènes. */
function onThemeChange(read: () => void): () => void {
  readers.add(read);
  if (!unwatch) {
    let frame = 0;
    const tell = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        readers.forEach((one) => one());
      });
    };
    const observer = new MutationObserver(tell);
    for (const el of [document.documentElement, document.body]) observer.observe(el, { attributes: true });
    const dark = matchMedia("(prefers-color-scheme: dark)");
    dark.addEventListener("change", tell);
    unwatch = () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      dark.removeEventListener("change", tell);
      unwatch = undefined;
    };
  }
  return () => {
    readers.delete(read);
    if (readers.size === 0) unwatch?.();
  };
}

/**
 * Le canvas est créé ici, et non par React : un contexte WebGL rendu au navigateur
 * ne peut pas être repris sur le même canvas (double montage de StrictMode).
 */
function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  return canvas;
}

/** Fait vivre un canvas déjà créé : taille, pauses et rythme. `mountCanvas2d` et `mountGlSurface` s'en servent, un moteur 3D aussi. */
function startLoop(host: HTMLElement, canvas: HTMLCanvasElement, options: LoopOptions): Surface {
  const tokens = (options.colors ?? []).slice(0, COLOR_SLOTS.length);
  const slots = COLOR_SLOTS.slice(0, tokens.length);
  // Le mélange d'une couleur avec elle-même la rend en sRGB, même écrite en oklch : le canvas ne sait lire que cela.
  tokens.forEach((token, i) => canvas.style.setProperty(slots[i] ?? "", `color-mix(in srgb, var(${token}), var(${token}))`));
  // Une transition minuscule transforme tout changement de thème en évènement.
  canvas.style.transition = slots.map((slot) => `${slot} 1ms`).join(",");
  if (options.bleed) canvas.style.height = `calc(100% + ${options.bleed})`;
  host.append(canvas);

  let colors: Rgba[] = [];
  let raf = 0;
  let last = 0;
  let time = 0;
  let visible = false;
  let known = false;
  let wanted = true;
  let repeat = false;
  let dead = false;
  let size = { width: 0, height: 0 };
  let below = 0;
  let quality = 1;
  let slow = 0;
  /** Durée au-delà de laquelle une image est lente, durée moyenne des dernières, et celle d'avant la première baisse. */
  let limit = 1000 / (options.floor ?? FLOOR);
  let pace = 0;
  let before = 0;

  /** Densité réelle du tampon : celle de l'écran, plafonnée, puis baissée si la machine ne suit pas. */
  const density = () => Math.min(Math.max(window.devicePixelRatio || 1, options.minDpr ?? 1), options.maxDpr ?? MAX_DPR, MAX_DPR) * quality;
  const fit = () => {
    const width = Math.round(size.width * density());
    const height = Math.round(size.height * density());
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  /** Une saccade isolée ne compte pas : il faut une lenteur qui dure, plus d'une seconde. */
  const spare = (interval: number) => {
    pace += (interval - pace) * 0.1;
    slow = interval > limit ? slow + 1 : Math.max(0, slow - 2);
    if (slow < SLOW_COUNT) return;
    slow = 0;
    if (quality > MIN_QUALITY) {
      before ||= pace;
      quality = Math.max(MIN_QUALITY, quality - 0.25);
    } else {
      // Rien gagné : l'écran va à son propre rythme, ou la lenteur vient d'ailleurs. Autant garder une image nette.
      limit = Infinity;
      if (pace > before * 0.85) quality = 1;
    }
    fit();
  };

  const readColors = () => {
    const style = getComputedStyle(canvas);
    colors = slots.map((slot) => parseColor(style.getPropertyValue(slot)));
  };
  const tick = (now: number) => {
    raf = 0;
    if (dead || canvas.width === 0 || canvas.height === 0) return;
    // Après une pause, le delta est plafonné : la scène reprend, elle ne saute pas.
    const delta = last === 0 ? 1 / 60 : Math.max(0, Math.min((now - last) / 1000, 0.05));
    const alone = last === 0 && !repeat;
    if (last !== 0) spare(now - last);
    last = now;
    time += delta;
    wanted = options.draw({ width: canvas.width, height: canvas.height, below: Math.round(below * density()), dpr: density(), time, delta, colors });
    // Vu dans WebKit : après un dessin seul, l'écran garde l'image d'avant jusqu'au dessin suivant.
    repeat = alone && !wanted;
    if (repeat) wanted = true;
    if (wanted) schedule();
    else last = 0;
  };
  const schedule = () => {
    if (!raf && !dead && visible && !document.hidden) raf = requestAnimationFrame(tick);
  };
  const invalidate = () => {
    wanted = true;
    schedule();
  };
  const pause = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  };

  /** L'observateur répond une image trop tard pour la première : on regarde soi-même. */
  const onScreen = () => {
    const box = host.getBoundingClientRect();
    return box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };
  const resize = new ResizeObserver((entries) => {
    // Le canvas se mesure lui-même : il couvre aussi la marge intérieure de l'hôte, et ce que `bleed` ajoute.
    const own = entries.find((entry) => entry.target === canvas)?.contentRect;
    if (own) size = { width: own.width, height: own.height };
    const sunk = below;
    below = options.bleed ? canvas.offsetHeight - host.clientHeight : 0;
    if (!fit() && below === sunk) return;
    if (!known) visible = onScreen();
    // Changer la taille d'un canvas l'efface. On redessine tout de suite : attendre l'image suivante le ferait clignoter.
    cancelAnimationFrame(raf);
    raf = 0;
    if (visible && !document.hidden) tick(performance.now());
    else wanted = true;
  });
  const intersection = new IntersectionObserver((entries) => {
    known = true;
    visible = entries.at(-1)?.isIntersecting ?? false;
    if (!visible) pause();
    else if (wanted) schedule();
  });
  const onVisibility = () => {
    if (document.hidden) pause();
    else if (wanted) schedule();
  };
  const onTheme = () => {
    const old = colors.join();
    readColors();
    if (colors.join() !== old) invalidate();
  };

  readColors();
  resize.observe(canvas);
  // Quand la barre du navigateur prend sa place, l'hôte raccourcit et `bleed` s'allonge d'autant : le canvas garde sa taille, la scène non.
  if (options.bleed) resize.observe(host);
  intersection.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("transitionend", onTheme);
  // En 2D, le navigateur rend le canvas tout seul, mais vide.
  canvas.addEventListener("contextrestored", invalidate);
  const forget = onThemeChange(onTheme);

  return {
    invalidate,
    destroy() {
      if (dead) return;
      dead = true;
      pause();
      resize.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("transitionend", onTheme);
      canvas.removeEventListener("contextrestored", invalidate);
      forget();
      canvas.remove();
    },
  };
}

/** Monte une scène 2D dans `host`, qui doit être positionné. */
function mountCanvas2d(
  host: HTMLElement,
  options: { colors?: string[]; draw: (context: CanvasRenderingContext2D, frame: Frame) => boolean },
): Surface | null {
  const canvas = createCanvas();
  const context = canvas.getContext("2d");
  if (!context) return null;
  return startLoop(host, canvas, {
    ...options,
    draw: (frame) => {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, frame.width, frame.height);
      return options.draw(context, frame);
    },
  });
}

/** La part à voir pour partir. Plus haut que l'écran, un cadre n'y entre jamais assez : qu'il en couvre la moitié suffit. */
const enough = (el: Element, part: number) => Math.min(part, (window.innerHeight * 0.5) / Math.max(1, el.getBoundingClientRect().height));

/** Une attente en millisecondes, puis ce qui se passe. */
type Beat = readonly [number, () => void];
/** Y toucher, même à côté du cadre, c'est prendre la main. */
const CONTROLS = ":is(button,input,select,textarea,label,summary)";
/**
 * Une démonstration se joue seule une fois, quand elle arrive à l'écran. Elle s'arrête au premier geste de la personne, dans son
 * cadre ou sur un réglage de la même section, attend hors de l'écran, et ne part pas en mouvement réduit : la scène de départ
 * doit donc se comprendre sans elle. Rend de quoi l'arrêter soi-même, pour un geste qu'elle ne peut pas voir.
 */
function useTour(host: RefObject<HTMLElement | null>, beats: readonly Beat[], part = 0.4): () => void {
  const reduced = useReducedMotion(host);
  const latest = useRef(beats);
  const leave = useRef(() => {});
  useEffect(() => {
    latest.current = beats;
  });
  useEffect(() => {
    const el = host.current;
    if (!el || reduced) return;
    const scene = el.closest("section") ?? el;
    let at = 0;
    let timer = 0;
    let seen = false;
    let over = false;
    let finger: PointerEvent | null = null;
    const next = () => {
      window.clearTimeout(timer);
      const beat = latest.current[at];
      if (over || finger || !seen || !beat) return;
      timer = window.setTimeout(() => {
        at++;
        latest.current[at - 1]?.[1]();
        next();
      }, beat[0]);
    };
    const end = () => {
      over = true;
      window.clearTimeout(timer);
    };
    const ours = ({ isTrusted, target }: Event) => isTrusted && target instanceof Element && (el.contains(target) || target.closest(CONTROLS) !== null);
    const stop = (event: Event) => {
      if (ours(event)) end();
    };
    // Un doigt posé suspend. S'il fait défiler la page, le navigateur le reprend et la suite repart ; s'il touche ou tire, c'est fini.
    const press = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return stop(event);
      if (!ours(event)) return;
      finger = event;
      window.clearTimeout(timer);
    };
    const lift = (event: PointerEvent) => {
      if (!finger) return;
      const pulled = event.type === "pointerup" && Math.hypot(event.clientX - finger.clientX, event.clientY - finger.clientY) > 8;
      finger = null;
      if (pulled) end();
      else next();
    };
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
    const hover = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.target instanceof HTMLInputElement && event.target.type === "range") stop(event);
    };
    const watch = new IntersectionObserver(
      ([entry]) => {
        const now = entry?.isIntersecting ?? false;
        if (now === seen) return;
        seen = now;
        next();
      },
      { threshold: enough(el, part) },
    );
    watch.observe(el);
    leave.current = end;
    const ears = new AbortController();
    const { signal } = ears;
    for (const gesture of ["click", "keydown", "input"]) scene.addEventListener(gesture, stop, { signal });
    scene.addEventListener("pointerdown", press, { signal });
    scene.addEventListener("pointerup", lift, { signal });
    scene.addEventListener("pointercancel", lift, { signal });
    el.addEventListener("pointermove", hover, { signal });
    return () => {
      end();
      watch.disconnect();
      ears.abort();
    };
  }, [host, reduced, part]);
  return () => leave.current();
}

/** Un dessin dans `host`, qui doit être positionné. `still` : mouvement réduit, une seule image, déjà formée. Renvoyer `false` arrête la boucle. */
function useDrawing(host: RefObject<HTMLElement | null>, draw: (context: CanvasRenderingContext2D, frame: Frame & { still: boolean }) => boolean): () => void {
  const reduced = useReducedMotion(host);
  const latest = useRef(draw);
  const surface = useRef<Surface | null>(null);
  useEffect(() => {
    latest.current = draw;
    surface.current?.invalidate();
  });
  useEffect(() => {
    if (!host.current) return;
    const loop = mountCanvas2d(host.current, { draw: (context, frame) => latest.current(context, { ...frame, still: reduced }) && !reduced });
    surface.current = loop;
    return () => {
      loop?.destroy();
      surface.current = null;
    };
  }, [host, reduced]);
  return () => surface.current?.invalidate();
}

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

interface Voice {
  text: string;
  who: string;
  role: string;
}

/** Des billets de longueurs inégales, posés en colonnes. */
function ProofWall({ title, voices, note, tone }: { title: string; voices: readonly Voice[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title className="max-w-[16em]">{title}</Title>
      <div className="mt-10 gap-5 sm:columns-2 lg:columns-3">
        {voices.map((voice) => (
          <figure key={voice.who} className="mb-5 break-inside-avoid rounded-(--round) border border-(--line) bg-(--card) p-6">
            <blockquote className="text-[1.0625rem] leading-relaxed">{voice.text}</blockquote>
            <figcaption className="mt-5 text-[0.9375rem]"><b className="font-semibold">{voice.who}</b>, <span className="text-(--soft)">{voice.role}</span></figcaption>
          </figure>
        ))}
      </div>
      <Sample>{note}</Sample>
    </Part>
  );
}
