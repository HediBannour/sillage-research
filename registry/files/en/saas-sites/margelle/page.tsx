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

const PAGE = `# Connect the sensor

The sensor sends a reading every **ten seconds**, with no wire and no account.

## Get a key

Open the settings, then “Keys”. A key starts with \`mrg_\` and is shown only once.

## Send a reading

- \`well\`: the name given to the installation
- \`level\`: in meters, from the rim to the water

## In case of an error

A 429 response means you are sending too fast. Wait ten seconds, then start again.`;
const FIX = PAGE.replace("**ten seconds**", "**five seconds**").replace("Wait ten seconds", "Wait five seconds");
const ASKED = ["Why a 429 error?", "Where do I find my key?", "What unit is the level in?"] as const;

interface Block {
  kind: "h1" | "h2" | "p" | "li";
  text: string;
  /** The title it sits under. */
  under: string;
}
/** The bare minimum of Markdown: two levels of titles, paragraphs, lists. */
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
/** Bold and code within a line. */
const rich = (text: string): ReactNode[] =>
  text.split(/(\*\*[^*]+\*\*|`[^`]+`)/).map((part, i) =>
    part.startsWith("**") ? <b key={i} className="font-semibold">{part.slice(2, -2)}</b> : part.startsWith("`") ? <code key={i} className={join(CODE, "rounded-[4px] bg-(--paper) px-1.5 py-0.5 text-[0.875em]")}>{part.slice(1, -1)}</code> : part,
  );

const EMPTY = new Set("in with for which what my an the is are that who on how why where do does find and from you".split(" "));
/** Bare words: without accents, cut to five letters so that “errors” finds “error”. */
const roots = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((word) => word.length > 2 && !EMPTY.has(word)).map((word) => word.slice(0, 5));
/** The line of the page that shares the most words with the question. Its title counts too. */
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
/** The well seen from above. A question makes ripples; meanwhile the sky goes by in it. */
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
    // At the bottom, the water gives back the sky: light on one side, in the shadow of the rim on the other.
    const deep = c.createLinearGradient(x - r * 0.7, y - r, x + r * 0.6, y + r);
    deep.addColorStop(0, "#0a3a2c");
    deep.addColorStop(0.42, "#2f8f74");
    deep.addColorStop(1, "#a9dcc8");
    c.fillStyle = deep;
    c.fillRect(0, 0, w, h);
    // A cloud passes in the reflection.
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
    // The shadow of the rim on the water: a crescent, on the side the light comes from.
    const shade = c.createRadialGradient(x + r * 0.28, y + r * 0.3, r * 0.82, x + r * 0.28, y + r * 0.3, r * 1.42);
    shade.addColorStop(0, "rgb(3 24 17 / 0)");
    shade.addColorStop(1, "rgb(3 24 17 / 0.9)");
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
    c.restore();
    return true;
  });
  const at = (angle: number, r: number) => `${(100 + Math.cos(angle) * r).toFixed(1)} ${(100 + Math.sin(angle) * r).toFixed(1)}`;
  // The rim, then the courses going down: tighter and darker with each row.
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
    // Only the doc page scrolls, never the site's.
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
        <p className={join(CODE, "text-[0.875rem] text-(--soft)")}>docs/sensor.md</p>
        <Choice label="Write or read" className="lg:hidden" options={[["write", "Write"], ["read", "Read"]]} value={side} onChange={setSide} />
        {source !== PAGE && <button type="button" onClick={() => setSource(PAGE)} className={join(RING, "min-h-11 cursor-pointer text-[0.9375rem] underline underline-offset-4")}>Back to the original text</button>}
      </div>
      <div className="grid lg:h-[27rem] lg:grid-cols-[1fr_1.15fr]">
        <textarea value={source} onChange={(e) => setSource(e.currentTarget.value)} spellCheck={false} aria-label="Text of the page, in Markdown" className={join(RING, CODE, "h-[24rem] resize-none border-(--line) bg-(--paper) p-5 text-[1rem] leading-relaxed -outline-offset-3! lg:h-full lg:border-e lg:text-[0.875rem]", side === "read" && "max-lg:hidden")} />
        <div ref={page} tabIndex={0} role="region" aria-label="The published page" className={join(RING, "relative h-[24rem] overflow-y-auto scroll-smooth p-6 motion-reduce:scroll-auto -outline-offset-3! [scrollbar-width:thin] sm:p-8 lg:h-full", side === "write" && "max-lg:hidden")}>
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
            <input value={question} onChange={(e) => setQuestion(e.currentTarget.value)} aria-label="A question about this page" placeholder="A question about this page" className={join(RING, "h-11 min-w-0 flex-1 rounded-(--press) border border-(--line) bg-(--card) px-3.5 text-[1rem] placeholder:text-(--soft)")} />
            <Act type="submit"><Glyph name="search" />Ask</Act>
          </div>
          <p className="mt-2 flex flex-wrap gap-x-4 text-[0.9375rem]">{ASKED.map((one) => <button key={one} type="button" onClick={() => ask(one)} className={join(RING, "min-h-11 cursor-pointer text-(--soft) underline decoration-(--line) underline-offset-4 hover:text-(--ink)")}>{one}</button>)}</p>
        </div>
        <p aria-live="polite" className="self-center leading-snug">{!asked ? <span className="text-(--soft)">The answer comes from the page, never from anywhere else.</span> : found ? <><b className="font-semibold">{found.under}.</b> {rich(found.text)}</> : "Nothing on this page answers that question. Margelle notes it for the person who writes the docs."}</p>
      </form>
    </div>
  );
}

const Diff = () => (
  <div className={join(CODE, "overflow-hidden rounded-(--round) border border-(--line) bg-(--card) text-[0.875rem] leading-7")}>
    <p className="border-b border-(--line) px-5 py-2.5 text-(--soft)">sensor.ts, six minutes ago</p>
    <p className="bg-[#fbe4e1] px-5">- const pause = 10_000;</p>
    <p className="bg-[#daf0e2] px-5">+ const pause = 5_000;</p>
    <p className="mt-2 border-t border-(--line) bg-(--paper) px-5 py-3 font-[Albert_Sans_Variable] text-[1rem] leading-snug"><b className="font-semibold">Two sentences in the docs mention ten seconds.</b> <span className="text-(--soft)">Margelle suggests fixing them in the same request.</span></p>
  </div>
);
const Missing = () => (
  <dl className="grid gap-px overflow-hidden rounded-(--round) border border-(--line) bg-(--line)">
    {[["How do I change the battery?", 31], ["Does it work in the rain?", 18], ["Can two wells be connected?", 7]].map(([what, times]) => (
      <div key={what} className="flex items-baseline justify-between gap-4 bg-(--card) px-5 py-4"><dt>{what}</dt><dd className="whitespace-nowrap text-(--soft) tabular-nums">{times} times</dd></div>
    ))}
  </dl>
);
/** Stacked sheets: the latest in front, the others stick out. */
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
      <NavBar name="Margelle" mark={mark} links={[["Try it", "#demo"], ["The craft", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Connect a repository", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-10 pb-(--air) sm:px-8 lg:px-12">
          <div className="mx-auto max-w-(--wide)">
            <div className="grid items-center gap-x-10 sm:grid-cols-[1fr_auto]">
              <div>
                <h1 className="max-w-[10em] font-(family-name:--display) text-[clamp(3rem,7.6vw,6.25rem)] leading-[0.94] font-(--title-weight) tracking-[-0.05em]">Lean over, the answer is at the bottom</h1>
                <Lead className="mt-6">Margelle publishes your docs from your repository, corrects them when the code changes and answers in your own words.</Lead>
              </div>
              <Well asked={asked} className="w-[clamp(11rem,25vw,20rem)] max-sm:mt-8" />
            </div>
            <div className="mt-10"><Docs onAsk={() => setAsked((n) => n + 1)} /></div>
          </div>
        </section>
        <Rows
          tone="card"
          title="Accurate docs are docs you don’t have to babysit"
          items={[
            { title: "The code changes, so does the sentence", text: "On every pull request, Margelle rereads the pages about the code it touches. You accept the correction or strike it out.", figure: <Diff /> },
            { title: "What people look for and can’t find", text: "Unanswered questions arrive every Monday, most asked first. That’s your list of what to write next.", figure: <Missing /> },
            { title: "Every version keeps its own page", text: "The docs for version 2 stay up as long as someone uses it. Readers always know which version they are reading.", figure: <Sheets /> },
          ]}
        />
        <ProofWall
          title="Teams that write little and write it well"
          voices={[
            { text: "Support used to link to the docs in one reply out of ten. Now it’s one in two, and the replies are shorter.", who: "Awa Delmas", role: "support at Bruine" },
            { text: "I deleted forty pages the first month. Nobody had opened them, nobody noticed.", who: "Yann Prigent", role: "technical writer" },
            { text: "The docs live in the same folder as the code. We no longer argue about who should update them.", who: "Lina Osei", role: "developer at Quai 9" },
            { text: "It says “I don’t know.” That sounds like nothing, and it’s what won us over.", who: "Marc Tissot", role: "CTO at Halage" },
          ]}
          note="Sample testimonials: these people and these companies are imaginary."
        />
        <Part name="extra" tone="ink" inner="grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
          <Title>Read by people, and by their tools</Title>
          <div className="grid gap-6 text-[1.125rem] leading-relaxed">
            <p>Many of your readers ask an assistant before opening the docs. So every Margelle page exists twice: laid out for the eyes, in plain text for programs.</p>
            <p className={join(CODE, "overflow-x-auto rounded-(--press) border border-(--line) px-4 py-3 text-[0.9375rem] whitespace-nowrap")}>docs.example.com/sensor<b className="font-normal text-[#ffe37a]">.md</b></p>
            <p className="text-(--soft)">Add “.md” to the address and you have the file. A table of contents of all the pages waits at the root, in llms.txt.</p>
          </div>
        </Part>
        <PlanCards
          title="Free as long as you are the only one writing"
          plans={[
            { name: "Bucket", price: "€0", per: "forever", text: "For an open source project or a first version.", points: ["One person writing", "Unlimited pages", "Your own address"], act: "Connect a repository" },
            { name: "Well", price: "€90", per: "per month, for the whole team", text: "For a product people use.", points: ["Review on every merge", "Unanswered questions, every Monday", "Private pages and versions"], act: "Try it for a month" },
          ]}
          note="The number of readers and questions never changes the price."
        />
        <FaqOpen
          tone="card"
          title="Before you lean over"
          items={[
            ["Where do the answers come from?", "From your pages, and nothing else. Each answer shows the sentence it comes from. When nothing matches, it says so."],
            ["Do we have to give up our files?", "No. They are Markdown files in your repository, before and after. If you leave, there is nothing to get back."],
            ["Who has the final say on a correction?", "You do. Margelle opens a proposal; it never publishes on its own."],
            ["What about several languages?", "One page, one file per language. The one that has fallen behind carries a mark, with the date of the original."],
          ]}
        />
        <EndCard title="Set your docs on the rim" lead="One repository, one folder, one address. Your first page is online before you finish your coffee." act={["Connect a repository", "#haut"]} art={<Well asked={asked} className="mx-auto -mt-4 mb-6 w-40" />} />
      </main>
      <FootLine name="Margelle" mark={mark} links={[["Try it", "#demo"], ["The craft", "#fonctions"], ["Pricing", "#tarifs"]]} note="Demo page. Margelle, its customers and its prices are imaginary. The search at the top is real: it compares the words of your question with those of the page, in your browser." />
    </div>
  );
}

/** What a site sets in one place: its colors, its typefaces, the shape of its corners and its titles. */
interface Look {
  /** The background, and the surface laid on it. */
  paper: string;
  card: string;
  /** The text, the secondary text, the hairlines. */
  ink: string;
  soft: string;
  line: string;
  /** The accent, and the text laid on it. */
  tint: string;
  onTint: string;
  /** Typeface of the titles, then of the text. */
  display: string;
  text: string;
  dark?: boolean;
  /** Corners of surfaces and buttons, in pixels. */
  round?: number;
  press?: number;
  /** Titles: weight, letter-spacing in em, line height, largest size in rem. */
  weight?: number;
  track?: number;
  lead?: number;
  size?: number;
  /** Content width and breathing room of the sections, in rem. */
  wide?: number;
  air?: number;
}

/** The luminance of an #rrggbb color, then the contrast between two: the formula of the WCAG standard. */
const lit = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(lit(a), lit(b)) + 0.05) / (Math.min(lit(a), lit(b)) + 0.05);
/** How much of the text color goes into the surface of a colored section. */
const SURFACE = 9;
/** `part` % of `a` into `b`, the way `color-mix(in srgb, …)` does it. */
const blend = (a: string, part: number, b: string) =>
  `#${[1, 3, 5].map((at) => Math.round((Number.parseInt(a.slice(at, at + 2), 16) * part + Number.parseInt(b.slice(at, at + 2), 16) * (100 - part)) / 100).toString(16).padStart(2, "0")).join("")}`;
/** The second text of a colored section: as soft as possible, yet readable even on its surfaces. Some pairs leave it almost no room. */
const softest = (ink: string, paper: string) => [80, 86, 92].map((part) => blend(ink, part, paper)).find((shade) => contrast(shade, blend(ink, SURFACE, paper)) >= 4.5) ?? ink;

/** The settings become CSS variables: the bricks have no color of their own. */
function dressed(look: Look): CSSProperties {
  // In an ink section, an accent too close to the ink would get lost: the background color replaces it.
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

/** A section can wear other colors than the page: the surface, the text turned background, or the accent. */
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
/** The page's colors keep a second name: a variable cannot be defined by itself. */
const SOURCES = { "--page-paper": "var(--paper)", "--page-ink": "var(--ink)", "--page-card": "var(--card)", "--page-tint": "var(--tint)", "--page-on-tint": "var(--on-tint)" } as CSSProperties;
const TONES: Record<Tone, CSSProperties | undefined> = {
  paper: undefined,
  card: { background: "var(--card)" },
  ink: { ...swap("--page-ink", "--page-paper", "--page-ink-soft", "--page-lamp", "--page-on-lamp"), background: "var(--paper)", color: "var(--ink)" },
  tint: { ...swap("--page-tint", "--page-on-tint", "--page-tint-soft", "--page-on-tint", "--page-tint"), background: "var(--paper)", color: "var(--ink)" },
};

/** The keyboard outline, the same everywhere: the text color. Without “outline-none”: it would turn this one off too. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

let holds = 0;
let before = { overflow: "", gutter: "" };

function hold() {
  holds++;
  if (holds > 1) return;
  const { style, clientWidth } = document.documentElement;
  before = { overflow: style.overflow, gutter: style.scrollbarGutter };
  // The scrollbar goes away, its place stays taken: nothing shifts.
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

/** Holds the page behind a dialog: it no longer scrolls as long as one of them is open. */
function usePageHold(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    hold();
    return release;
  }, [active]);
}

/** A section. Its name serves the sheet, which links to it, and the checks, which look for it. */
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
/** The text under a title: a reading width, the secondary color. */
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
/** A link that looks like a button. */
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
/** A line icon, the size of the text. Always decorative: the word is next to it. */
function Glyph({ name, className }: { name: keyof typeof DRAWN; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.25em] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={DRAWN[name]} />
    </svg>
  );
}

/** One choice among a few, all visible. Radio buttons: the arrow keys move from one to the next. */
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

/** A word, and the place on the page it leads to. */
type Way = readonly [string, string];
interface NavProps {
  name: string;
  /** The sign before the name. */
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

/** While open, a menu holds the page: it no longer scrolls behind it, and Tab goes around it. Following a link, pressing Escape or tapping outside closes it. */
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
    // A wider window swaps the menu for its links: once hidden, it must not hold anything back.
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

/** On a phone, the links tuck behind a button that the browser can open by itself. Held sideways, the screen is shorter than the list: the list scrolls. */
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

/* The bars share the sections' margin: the name lines up with the titles, at any width. */

/** The best-known bar: the name, the links, the action. It stays at the top. */
function NavBar({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper)">
      <nav aria-label="Main" className="relative mx-auto flex h-16 max-w-[calc(var(--wide)+6rem)] items-center gap-8 px-5 sm:px-8 lg:px-12">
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

/** A centered frame that brings back a drawing from the top of the page. */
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

// --- Footers ----------------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** What is not true on this page. Always said. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** A single line. */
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

/** A question, and its answer. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

/** Everything is open: nothing to unfold, you skim. */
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
  /** What shows it: a real piece of the product, drawn by the site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Large rows, the image on one side then the other. */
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
  /** What follows the price: “per month”, “forever”. */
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

/** The plans side by side. The recommended one sits on the accent. */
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
 * True if the system asks for less motion, or if the element lives under a
 * `data-motion="reduce"` container. Updates if either one changes.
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
 * canvas-surface: the life cycle of a decorative canvas, in 2D or in WebGL2.
 *
 * - devicePixelRatio capped at 2;
 * - resolution lowered, down to half, if the machine stays under 24 frames per second, and restored if that changed nothing;
 * - no frame computed outside the viewport or in a hidden tab;
 * - drawn on demand: the scene only goes on if `draw` returns true;
 * - a lone picture is drawn twice: WebKit would otherwise show the previous one;
 * - resized frame: redrawn within the same frame, without flicker;
 * - colors read from the CSS tokens, whatever their format, and read again when the theme changes;
 * - shader compiled off the main thread, when the browser can do it: the page does not freeze on opening;
 * - WebGL context lost (sleep, driver restarted): the scene rebuilds itself as soon as it comes back;
 * - `destroy()` gives everything back to the browser, WebGL context included.
 */

type Rgba = [number, number, number, number];

interface Frame {
  /** Size of the buffer, in physical pixels. */
  width: number;
  height: number;
  /** What `bleed` adds at the bottom, included in `height`. */
  below: number;
  dpr: number;
  /** Seconds of actual rendering: the clock stops when the scene is paused. */
  time: number;
  delta: number;
  /** Colors requested in `colors`, in the same order, components from 0 to 1. */
  colors: Rgba[];
}

interface Surface {
  /** Requests a frame. No effect outside the viewport: it will be computed on return. */
  invalidate: () => void;
  destroy: () => void;
}

interface LoopOptions {
  /** Maximum density of the scene. 2 by default; less for a heavy shader whose shapes are soft. */
  maxDpr?: number;
  /** Lowest density: a shader has no antialiasing, it gets smoother by drawing finer than the screen. 1 by default. */
  minDpr?: number;
  /** Frames per second below which the resolution drops. 24 by default. */
  floor?: number;
  /** CSS variables to read, four at most, by name. */
  colors?: string[];
  /** CSS length drawn in addition below the host. None by default. */
  bleed?: string;
  /** Returns true to request the next frame. */
  draw: (frame: Frame) => boolean;
}

const MAX_DPR = 2;
/** Below this pace, the machine struggles. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Properties that accept a color without any visible effect on a canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

/** Converts "rgb(1 2 3)", "rgba(1, 2, 3, .5)" or "color(srgb .1 .2 .3)" into 0-1 components. */
function parseColor(value: string): Rgba {
  const numbers = (value.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const scale = value.startsWith("color(") ? 1 : 255;
  // A color more vivid than the screen can show goes beyond 0 or 1.
  const part = (i: number) => Math.max(0, Math.min(1, (numbers[i] ?? 0) / scale));
  return [part(0), part(1), part(2), numbers[3] ?? 1];
}

/** What changes colors without a transition: a theme set on the page while transitions are off, or the system's. */
const readers = new Set<() => void>();
let unwatch: (() => void) | undefined;

/** A single watcher for the whole page, however many scenes there are. */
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
 * The canvas is created here, and not by React: a WebGL context given back to the browser
 * cannot be taken again on the same canvas (StrictMode mounts twice).
 */
function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  return canvas;
}

/** Keeps a canvas already created alive: size, pauses and pace. `mountCanvas2d` and `mountGlSurface` use it, and so can a 3D engine. */
function startLoop(host: HTMLElement, canvas: HTMLCanvasElement, options: LoopOptions): Surface {
  const tokens = (options.colors ?? []).slice(0, COLOR_SLOTS.length);
  const slots = COLOR_SLOTS.slice(0, tokens.length);
  // Mixing a color with itself returns it in sRGB, even when written in oklch: that is all the canvas can read.
  tokens.forEach((token, i) => canvas.style.setProperty(slots[i] ?? "", `color-mix(in srgb, var(${token}), var(${token}))`));
  // A tiny transition turns any theme change into an event.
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
  /** Duration beyond which a frame is slow, average duration of the latest ones, and the one before the first drop. */
  let limit = 1000 / (options.floor ?? FLOOR);
  let pace = 0;
  let before = 0;

  /** Actual density of the buffer: that of the screen, capped, then lowered if the machine cannot keep up. */
  const density = () => Math.min(Math.max(window.devicePixelRatio || 1, options.minDpr ?? 1), options.maxDpr ?? MAX_DPR, MAX_DPR) * quality;
  const fit = () => {
    const width = Math.round(size.width * density());
    const height = Math.round(size.height * density());
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  /** An isolated stutter does not count: it takes a slowness that lasts, more than a second. */
  const spare = (interval: number) => {
    pace += (interval - pace) * 0.1;
    slow = interval > limit ? slow + 1 : Math.max(0, slow - 2);
    if (slow < SLOW_COUNT) return;
    slow = 0;
    if (quality > MIN_QUALITY) {
      before ||= pace;
      quality = Math.max(MIN_QUALITY, quality - 0.25);
    } else {
      // Nothing gained: the screen runs at its own pace, or the slowness comes from elsewhere. Better to keep a sharp picture.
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
    // After a pause, the delta is capped: the scene resumes, it does not jump.
    const delta = last === 0 ? 1 / 60 : Math.max(0, Math.min((now - last) / 1000, 0.05));
    const alone = last === 0 && !repeat;
    if (last !== 0) spare(now - last);
    last = now;
    time += delta;
    wanted = options.draw({ width: canvas.width, height: canvas.height, below: Math.round(below * density()), dpr: density(), time, delta, colors });
    // Seen in WebKit: after a lone drawing, the screen keeps the previous picture until the next one.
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

  /** The observer answers one frame too late for the first one: look for ourselves. */
  const onScreen = () => {
    const box = host.getBoundingClientRect();
    return box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };
  const resize = new ResizeObserver((entries) => {
    // The canvas measures itself: it also covers the host's padding, and what `bleed` adds.
    const own = entries.find((entry) => entry.target === canvas)?.contentRect;
    if (own) size = { width: own.width, height: own.height };
    const sunk = below;
    below = options.bleed ? canvas.offsetHeight - host.clientHeight : 0;
    if (!fit() && below === sunk) return;
    if (!known) visible = onScreen();
    // Changing the size of a canvas erases it. Draw again right away: waiting for the next frame would make it flicker.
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
  // When the browser bar takes its place, the host gets shorter and `bleed` grows by the same amount: the canvas keeps its size, the scene does not.
  if (options.bleed) resize.observe(host);
  intersection.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("transitionend", onTheme);
  // In 2D, the browser gives the canvas back on its own, but empty.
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

/** Mounts a 2D scene in `host`, which must be positioned. */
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

/** The part to see before starting. Taller than the screen, a frame never fits enough of itself: covering half of it is enough. */
const enough = (el: Element, part: number) => Math.min(part, (window.innerHeight * 0.5) / Math.max(1, el.getBoundingClientRect().height));

/** A wait in milliseconds, then what happens. */
type Beat = readonly [number, () => void];
/** Touching one, even next to the frame, means taking over. */
const CONTROLS = ":is(button,input,select,textarea,label,summary)";
/**
 * A demo plays by itself once, when it reaches the screen. It stops at the person's first gesture, inside its
 * frame or on a control of the same section, waits while off screen, and does not start in reduced motion: the opening scene
 * must therefore make sense without it. Returns a way to stop it yourself, for a gesture it cannot see.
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
    // A finger on the screen pauses it. If it scrolls the page, the browser takes it back and the rest goes on; if it taps or drags, that is the end.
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
    // A slider laid over a chart follows the mouse that hovers over it: the mouse is already holding it.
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

/** A drawing in `host`, which must be positioned. `still`: reduced motion, a single frame, already formed. Returning `false` stops the loop. */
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

/** What is read under each proof: these customers do not exist. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

interface Voice {
  text: string;
  who: string;
  role: string;
}

/** Notes of unequal lengths, laid out in columns. */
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
