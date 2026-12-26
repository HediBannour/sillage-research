"use client";

import "@fontsource-variable/archivo/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ead9b0",
  card: "#f4e8c9",
  ink: "#17130a",
  soft: "#5b4f33",
  line: "#cbb582",
  tint: "#17130a",
  onTint: "#ffd21f",
  display: "'Archivo Variable', Archivo, sans-serif",
  text: "'Archivo Variable', Archivo, sans-serif",
  round: 6,
  press: 4,
  weight: 900,
  track: -0.05,
  lead: 0.95,
  size: 4,
  wide: 84,
};

/** Random numbers that always give the same list. */
function dice(seed: number) {
  let n = seed;
  return () => {
    n = (n * 1664525 + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
const FIRST = "Inès Oumar Lucie Paul Awa Henri Salma Jules Nour Marc Élodie Karim Rosa Théo Mina Yann Léa Samir Odile Ivan Clara Malik Anouk Pierre Fatou Louis Zoé Adel Marthe Hugo Lina Basile".split(" ");
const LAST = "Aubry Benali Colin Diallo Estève Fabre Girard Haddad Imbert Joly Kovacs Lemoine Morel Nguyen Oster Perrin Quentin Roussel Sylla Tessier Urbain Vidal Weber Xavier Yilmaz Zeller Arnaud Bastide Cordier Delcourt Émery Faure Gauthier Hervé Issa Jourdan Klein Lacroix Mercier Noël".split(" ");
const SIEVES = [
  { name: "Trade", holes: ["Bread", "Wood", "Care", "School"] },
  { name: "Size", holes: ["1 to 9", "10 to 49", "50 and up"] },
  { name: "Role", holes: ["Manager", "Buyer", "Maker"] },
] as const;
const HOUSES = ["Bakery", "Joinery", "Practice", "School"];
interface Line {
  who: string;
  house: string;
  staff: number;
  /** The hole the row goes through, at each sieve. */
  fits: readonly [number, number, number];
}
/** Six hundred and forty rows, all different: 503 shares no divisor with 1,280. */
const LIST: readonly Line[] = (() => {
  const roll = dice(11);
  const pick = (parts: readonly number[]) => {
    const at = roll();
    let sum = 0;
    return Math.max(0, parts.findIndex((part) => (sum += part) > at));
  };
  return Array.from({ length: 640 }, (_, i) => {
    const n = (i * 503) % 1280;
    const fits = [pick([0.32, 0.27, 0.23, 0.18]), pick([0.52, 0.33, 0.15]), pick([0.27, 0.21, 0.52])] as const;
    const staff = [1 + Math.floor(roll() * 9), 10 + Math.floor(roll() * 40), 50 + Math.floor(roll() * 180)][fits[1]] ?? 1;
    return { who: `${FIRST[n % 32]} ${LAST[Math.floor(n / 32)]}`, house: `${LAST[(Math.floor(n / 32) + 13 + (i % 9)) % 40]} ${HOUSES[fits[0]]}`, staff, fits };
  });
})();
/** Enough to give each grain its size, its start, its stops and its place in the heap. */
const LUCK = (() => {
  const roll = dice(5);
  return LIST.map(() => Array.from({ length: 12 }, roll));
})();
const DUST = ["#17130a", "#3d3119", "#6f5929", "#8f7743", "#2a2212"];
const MESH = [0.185, 0.44, 0.695];
const TRAY = 0.93;

type Open = readonly (readonly number[])[];
/** The sieve where each row stops: 0, 1, 2, or 3 if it goes all the way through. */
const stops = (open: Open) => LIST.map(({ fits }) => { const at = fits.findIndex((hole, k) => !open[k]?.includes(hole)); return at < 0 ? 3 : at; });

/** The grains. Their place is a function of time: the final heap is therefore exact, one grain per row. */
function Fall({ level, run }: { level: readonly number[]; run: number }) {
  const host = useRef<HTMLDivElement>(null);
  const began = useRef({ run: -1, at: 0 });
  const rest = useMemo(() => {
    const many = [0, 1, 2, 3].map((k) => level.filter((one) => one === k).length);
    const place = level.map((k, i) => {
      const [, , , a = 0, b = 0, c = 0] = LUCK[i] ?? [];
      const wide = (k === 3 ? 0.5 : 0.52) * Math.min(k === 3 ? 1 : 1.4, Math.cbrt((many[k] ?? 1) / (k === 3 ? 60 : 200)));
      const far = Math.sqrt(a) * wide;
      return { x: Math.cos(b * 6.283) * far, y: Math.sin(b * 6.283) * far, z: (wide - far) * c * (k === 3 ? 0.42 : 0.34) * Math.min(1, (many[k] ?? 0) / (k === 3 ? 24 : 80)) };
    });
    // From back to front, and from the bottom of the heap to the top.
    return { place, order: level.map((_, i) => i).sort((i, j) => (place[i]?.y ?? 0) + (place[i]?.z ?? 0) * 0.4 - (place[j]?.y ?? 0) - (place[j]?.z ?? 0) * 0.4) };
  }, [level]);
  useDrawing(host, (c, { width: w, height: h, time, dpr, still }) => {
    if (began.current.run !== run) began.current = { run, at: time };
    const now = still ? 99 : time - began.current.at;
    const [cx, rx] = [w / 2, w * 0.47];
    const ry = rx * 0.135;
    const deck = (k: number) => h * (MESH[k] ?? TRAY);
    const band = 62 * dpr;
    const grain = (i: number, x: number, y: number) => {
      const [size = 0, , , , , turn = 0, tone = 0] = LUCK[i] ?? [];
      const gold = level[i] === 3;
      const r = (gold ? 4.6 : 2.3 + size * 2.5) * dpr * Math.min(1.15, Math.max(0.72, w / dpr / 560));
      c.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = turn * 6 + k * 1.047;
        const out = r * (0.78 + ((k * 7 + i) % 5) * 0.09);
        c.lineTo(x + Math.cos(a) * out, y + Math.sin(a) * out * 0.86);
      }
      c.closePath();
      c.fillStyle = gold ? "#ffc71f" : (DUST[Math.floor(tone * 5)] ?? "#17130a");
      c.fill();
      if (gold) {
        c.lineWidth = 1.2 * dpr;
        c.strokeStyle = "#17130a";
        c.stroke();
      }
    };
    const landed: [number, number, number][] = [];
    const land = (i: number, k: number): [number, number] => {
      const luck = LUCK[i] ?? [];
      const wide = k === 3 ? 0.3 : 0.74;
      return [cx + rx * wide * ((luck[7 + k] ?? 0) * 2 - 1), deck(k) + ry * 0.5 * ((luck[(8 + k) % 12] ?? 0) * 2 - 1)];
    };
    for (const i of rest.order) {
      const luck = LUCK[i] ?? [];
      const stop = level[i] ?? 0;
      const spot = rest.place[i];
      let left = now - (i / LIST.length) * 1.9;
      if (left < 0 || !spot) continue;
      let [x, y] = [-w * 0.04 - (luck[1] ?? 0) * 30 * dpr, -10 * dpr - (luck[2] ?? 0) * 60 * dpr];
      let flying = true;
      for (let k = 0; k <= stop; k++) {
        const [tx, ty] = land(i, k);
        const fall = k ? 0.42 : 0.62;
        if (left < fall) {
          const t = left / fall;
          [x, y] = [x + (tx - x) * t, y + (ty - y) * t * t];
          break;
        }
        left -= fall;
        [x, y] = [tx, ty];
        if (k === stop) {
          const t = 1 - (1 - Math.min(1, left / 0.4)) ** 3;
          const [ex, ey] = [cx + spot.x * rx, deck(k) + spot.y * ry - spot.z * rx];
          [x, y] = [x + (ex - x) * t, y + (ey - y) * t];
          flying = false;
          break;
        }
        const wait = 0.12 + (luck[10] ?? 0) * 0.5;
        if (left < wait) {
          // Shaken on the mesh, the grain slides before it finds its hole.
          x += Math.sin(left * 46 + i) * 5 * dpr;
          flying = false;
          break;
        }
        left -= wait;
      }
      if (flying) grain(i, x, y);
      else landed.push([i, x, y]);
    }
    for (let k = 0; k < 3; k++) {
      const y = deck(k);
      c.fillStyle = "#17130a";
      c.beginPath();
      c.moveTo(cx - rx, y);
      c.lineTo(cx - rx, y + band);
      c.ellipse(cx, y + band, rx, ry, 0, Math.PI, 0, true);
      c.lineTo(cx + rx, y);
      c.ellipse(cx, y, rx, ry, 0, 0, Math.PI);
      c.fill();
      c.beginPath();
      c.ellipse(cx, y, rx, ry, 0, 0, Math.PI * 2);
      c.fillStyle = "#e0cb97";
      c.fill();
      c.save();
      c.clip();
      c.strokeStyle = "rgb(23 19 10 / 0.42)";
      c.lineWidth = dpr;
      c.beginPath();
      const many = 13 + k * 9; // each mesh is tighter than the one above
      for (let j = -many; j <= many; j++) {
        c.moveTo(cx + (j / many) * rx * 1.05, y - ry);
        c.lineTo(cx + (j / many) * rx * 0.95, y + ry);
        c.moveTo(cx - rx, y + (j / many) * ry);
        c.lineTo(cx + rx, y + (j / many) * ry);
      }
      c.stroke();
      c.restore();
      c.beginPath();
      c.ellipse(cx, y, rx, ry, 0, 0, Math.PI * 2);
      c.strokeStyle = "#17130a";
      c.lineWidth = 3 * dpr;
      c.stroke();
    }
    // The pan, where what remains gets counted.
    c.beginPath();
    c.ellipse(cx, h * TRAY + 4 * dpr, rx * 0.62, ry * 0.72, 0, 0, Math.PI * 2);
    c.fillStyle = "#fffaf0";
    c.fill();
    c.lineWidth = 3 * dpr;
    c.stroke();
    for (const [i, x, y] of landed) grain(i, x, y);
    return now < 7;
  });
  return <div ref={host} aria-hidden className="absolute inset-0" />;
}

const Count = ({ when, many, children }: { when: string; many: number; children?: ReactNode }) => (
  <div className="border-t-4 border-(--ink) pt-3">
    <h2 className="flex items-baseline justify-between gap-4 text-[1.125rem] font-bold">{when}<span aria-live="polite" className="text-[2.75rem] leading-none font-black tracking-[-0.05em] tabular-nums">{many}</span></h2>
    {children}
  </div>
);

/** The raw list on the left, three sieves in the middle, what remains on the right. */
function Shake({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const [{ open, run }, setState] = useState<{ open: Open; run: number }>({ open: [[0, 1], [0, 1], [1, 2]], run: 0 });
  const level = useMemo(() => stops(open), [open]);
  const pass = [0, 1, 2].map((k) => level.filter((one) => one > k).length);
  const kept = LIST.filter((_, i) => level[i] === 3);
  const flip = (k: number, hole: number) => setState((last) => {
    const now = last.open[k] ?? [];
    const next = now.includes(hole) ? now.filter((one) => one !== hole) : [...now, hole];
    return { open: last.open.map((one, at) => (at === k ? next : one)), run: last.run + 1 };
  });
  useTour(host, [
    [6200, () => flip(1, 0)],
    [5200, () => flip(2, 2)],
  ], 0.3);
  return (
    <div ref={host} data-part="demo" id="demo" className="mx-auto grid max-w-(--wide) gap-x-10 gap-y-12 lg:grid-cols-[1.02fr_1.3fr_0.78fr]">
      <style href="tamis" precedence="low">{"@keyframes tamis-a{25%{translate:-4px 0}75%{translate:4px 0}}@keyframes tamis-b{25%{translate:-4px 0}75%{translate:4px 0}}"}</style>
      <div className="@container flex min-h-0 flex-col">
        {children}
        <div className="relative mt-10 min-h-0 flex-1 max-lg:hidden">
          <Count when="Before" many={LIST.length} />
          <ul aria-hidden className="absolute inset-x-0 top-18 bottom-0 overflow-hidden text-[0.875rem] leading-[1.7] whitespace-nowrap text-(--soft) [mask-image:linear-gradient(#000_30%,#0000)]">
            {LIST.slice(0, 26).map(({ who, house, staff, fits }) => <li key={who} className="overflow-hidden text-ellipsis">{who}, {house}, staff of {staff}, {SIEVES[2].holes[fits[2]]?.toLowerCase()}</li>)}
          </ul>
        </div>
      </div>
      <div className={join("@container relative mx-auto h-[44rem] w-full max-w-[34rem] sm:h-[52rem] lg:-mt-4 lg:max-w-none", "motion-reduce:animate-none!")} style={{ animation: `tamis-${run % 2 ? "b" : "a"} 0.13s linear 20` }}>
        <Fall level={level} run={run} />
        {SIEVES.map(({ name, holes }, k) => (
          <fieldset key={name} className="absolute inset-x-0 flex justify-center gap-1.5 px-[4%]" style={{ top: `calc(${(MESH[k] ?? 0) * 100}% + 6.35cqw + 7px)` }}>
            <legend className="sr-only">{name}</legend>
            {holes.map((hole, i) => {
              const on = open[k]?.includes(i);
              return <button key={hole} type="button" aria-pressed={on} onClick={() => flip(k, i)} className={join("min-h-11 cursor-pointer rounded-(--press) border-2 px-2.5 text-[0.9375rem] font-bold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f] sm:px-4", on ? "border-[#ffd21f] bg-[#ffd21f] text-[#17130a]" : "border-[#6b5d38] bg-[#17130a] text-[#ead9b0] hover:border-[#ead9b0]")}>{hole}</button>;
            })}
          </fieldset>
        ))}
        {pass.map((many, k) => <p key={k} aria-live="polite" className="absolute inset-x-0 text-center text-[0.9375rem] font-semibold" style={{ top: `calc(${(MESH[k] ?? 0) * 100}% + 12.8cqw + 66px)` }}><span className="rounded-(--press) bg-(--paper) px-2 py-0.5 tabular-nums">{many} {many < 2 ? "through" : "through"}, {(k ? (pass[k - 1] ?? 0) : LIST.length) - many} {(k ? (pass[k - 1] ?? 0) : LIST.length) - many < 2 ? "held back" : "held back"}</span></p>)}
      </div>
      <Count when="After" many={kept.length}>
        <ul key={run} className="mt-4 grid gap-x-8 sm:max-lg:grid-cols-2">
          {kept.slice(0, 8).map(({ who, house, staff, fits }, i) => (
            <li key={who} className="border-t border-(--line) py-3 leading-tight transition-[opacity,translate] delay-(--wait) duration-300 max-lg:delay-0 motion-reduce:transition-none starting:-translate-y-2 starting:opacity-0" style={{ "--wait": `${2600 + i * 160}ms` } as CSSProperties}>
              <b className="block text-[1.25rem] font-extrabold tracking-[-0.02em]">{who}</b>
              <span className="text-(--soft)">{house}, staff of {staff}, {SIEVES[2].holes[fits[2]]?.toLowerCase()}</span>
            </li>
          ))}
        </ul>
        {kept.length > 8 && <p className="mt-2 border-t border-(--line) pt-3 font-semibold">and {kept.length - 8} more</p>}
        {kept.length === 0 && <p className="mt-4 leading-snug">Nothing gets through. Open a hole again, or change lists.</p>}
      </Count>
    </div>
  );
}

const SAME = ["DUPRÉ Jeanne", "Jeanne Dupré", "jeanne dupre", "Dupré, J.", "Oumar Cissé", "CISSE Oumar", "Jean Dupré"] as const;
const RULES = ["Forget the capitals", "Forget the accents", "Forget the word order"] as const;
/** Before the sieves, the duplicates: two rows merge if their key is the same. */
function Twins() {
  const [on, setOn] = useState<readonly boolean[]>([true, false, false]);
  const groups = new Map<string, string[]>();
  for (const line of SAME) {
    let key: string = line.replace(/,/g, "");
    if (on[0]) key = key.toLowerCase();
    if (on[1]) key = key.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (on[2]) key = key.split(" ").sort().join(" ");
    groups.set(key, [...(groups.get(key) ?? []), line]);
  }
  return (
    <Part name="extra" tone="card" inner="grid gap-10 lg:grid-cols-[1fr_1.25fr] lg:gap-20">
      <div>
        <Title>Seven rows, <span aria-live="polite">{["", "one", "two", "three", "four", "five", "six", "seven"][groups.size]} people</span></Title>
        <Lead className="mt-6">Before shaking, we take out the pebbles. Choose what Tamis is allowed to forget when it recognizes someone.</Lead>
        <div className="mt-6 max-w-md">{RULES.map((rule, i) => <Flip key={rule} label={rule} on={on[i] ?? false} onChange={(value) => setOn(on.map((one, at) => (at === i ? value : one)))} className="border-b border-(--line)" />)}</div>
        <p className="mt-6 max-w-[34em] leading-relaxed text-(--soft)">“Dupré, J.” stays on its own, on purpose. It may be Jeanne, it may be Jean: Tamis doesn’t flip a coin, it asks you.</p>
      </div>
      <ul className="grid content-start gap-3">
        {[...groups].map(([key, lines]) => (
          <li key={key} className="relative rounded-(--round) bg-(--ink) px-5 py-4 text-[clamp(1.375rem,3vw,2rem)] leading-[1.2] font-extrabold tracking-[-0.03em] text-(--paper)">
            {lines.map((line) => <span key={line} className="block transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-x-4 starting:opacity-0">{line}</span>)}
            {lines.length > 1 && <span className="absolute end-4 top-4 rounded-(--press) bg-(--on-tint) px-2.5 py-0.5 text-[0.9375rem] tracking-normal text-(--ink)">{lines.length} rows, 1 person</span>}
          </li>
        ))}
      </ul>
    </Part>
  );
}

export function TamisPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M2 8v7c0 3 4.5 5 10 5s10-2 10-5V8" fill="#17130a" /><ellipse cx="12" cy="8" rx="10" ry="4.5" fill="#ffd21f" stroke="#17130a" strokeWidth="1.8" /><path d="M7 5l-1 6M12 4v8M17 5l1 6M3 7h18M3 9.5h18" stroke="#17130a" strokeWidth="1" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh overflow-x-clip text-balance">
      <NavTabs name="Tamis" mark={mark} links={[["The mesh", "#demo"], ["The details", "#fonctions"], ["Buy or sort", "#tarifs"], ["Questions", "#questions"]]} act={["Sift a list", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-10 pb-(--air) sm:px-8 lg:px-12">
          <Shake>
            <h1 className="text-[clamp(3rem,19.9cqw,5.75rem)] leading-[0.95] font-black tracking-[-0.065em]">Shake the list, keep the gold</h1>
            <Lead className="mt-6 text-(--ink)!">Six hundred and forty names go in at the top. Each grain is a row in your file, each sieve a question. At the bottom, the ones you have a reason to call.</Lead>
            <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Sift a list</Go><Go kind="bare" href="#tarifs">Or buy one?</Go></p>
          </Shake>
        </section>
        <ProofBand tone="ink" names={["Highland Sawmill", "Sunrise Co-op", "Northern Print", "Ozanne Mills", "Pivot Workshop", "Salin Freight"]} note="Sample companies: they do not exist." />
        <Twins />
        <PlanVersus
          title="Buy a list, or sort your own"
          lead="A file of ten thousand addresses sells by weight. Sorting is priced on results."
          sides={["A purchased list", "With Tamis"]}
          rows={[
            ["What you get", "Rows. Yours, and your neighbors’ too", "Yours, arranged by reason to call"],
            ["What people know", "Nothing. They find out they’re in a file", "You can tell them where their name comes from"],
            ["Monday morning", "You start with the letter A", "You start with someone"],
            ["The price", "By the thousand, whether you use it or not", "10 cents per name kept, nothing for the ones that stay on the mesh"],
          ]}
          foot={<Go href="#debut" className="mt-8">Sift a list</Go>}
          note="Sample pricing. A name kept and then dropped within thirty days is refunded."
        />
        <Spec
          tone="tint"
          title="Nothing is lost on the mesh"
          lead="In sifting, what goes through is called the throughs, and what stays behind, the overs. Tamis keeps both."
          items={[
            { title: "The overs get a second look", text: "Every row that was stopped says at which sieve, and why. Three months later, shake it again: companies grow." },
            { title: "A mesh of your own", text: "Trade, size and role to start with. Then “replied once”, “less than an hour away”, “do not disturb”." },
            { title: "Verified addresses", text: "We ask the server if the mailbox exists, without dropping anything in it. A silent address doesn’t make it to the pan." },
            { title: "Who said no", text: "A person who objects is removed from all your files, including the ones you’ll tip in tomorrow." },
            { title: "A log of the sorting", text: "The date, the mesh, the counts. Something to answer with when people ask how you chose." },
          ]}
        />
        <FaqLines
          title="Before you sift"
          items={[
            ["My file is a disaster.", "They usually are. Mixed-up columns, names in capitals, phone numbers with no country code: Tamis suggests a reading, you correct it once, it remembers."],
            ["Do you supply names?", "No. We sort yours. If your list is empty, start with your address book and your invoices."],
            ["What if I make the mesh too tight?", "You see it right away: the pan is empty. Open a hole again, and it all drops through within seconds."],
            ["Where is the list kept?", "On your side, in the European Union, and nowhere else. We erase our working copy the same evening."],
          ]}
        />
        <EndBand title="There’s already gold in your file" act={["Sift a list", "#haut"]} second={["Back to the mesh", "#demo"]} />
      </main>
      <FootGiant name="Tamis" letter={0.6} links={[["The mesh", "#demo"], ["The details", "#fonctions"], ["Buy or sort", "#tarifs"]]} note="Demo page. Tamis, its customers, its prices and the 640 people on the list are imaginary, drawn at random once and for all. The counts, though, are exact: one grain drawn is one row." />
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

/** Yes or no. The whole row responds. */
function Flip({ label, on, onChange, className }: { label: ReactNode; on: boolean; onChange: (on: boolean) => void; className?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={join(RING, "flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 text-start text-[0.9375rem]", className)}>
      <span>{label}</span>
      <span aria-hidden className={join("flex h-6 w-10 shrink-0 items-center rounded-full border p-0.5 transition-colors duration-150", on ? "border-(--tint) bg-(--tint)" : "border-(--soft)")}>
        <span className={join("size-4.5 rounded-full transition-[translate,background-color] duration-200", on ? "translate-x-4 bg-(--on-tint) rtl:-translate-x-4" : "bg-(--soft)")} />
      </span>
    </button>
  );
}

/** A small sign drawn from a name: two different names do not share one, and the same name keeps its own. */
function Crest({ name, className }: { name: string; className?: string }) {
  const seed = [...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);
  const turn = (seed >> 4) % 4;
  const shapes = [
    <path key="a" d="M4 20V4h8a8 8 0 010 16z" />,
    <path key="b" d="M12 3l9 9-9 9-9-9zM12 8.5L8.5 12l3.5 3.5 3.5-3.5z" fillRule="evenodd" />,
    <path key="c" d="M3 12a9 9 0 0118 0zM7 14h10v3H7zM9 18.5h6V21H9z" />,
    <path key="d" d="M3 3h8v8H3zM13 13h8v8h-8zM21 3v8a8 8 0 01-8-8zM3 21v-8a8 8 0 018 8z" />,
    <path key="e" d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 5a5 5 0 110 10z" fillRule="evenodd" />,
    <path key="f" d="M3 6h18v3H3zM6 11h12v3H6zM9 16h6v3H9z" />,
  ];
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.35em] shrink-0 fill-current", className)}>
      <g transform={`rotate(${turn * 90} 12 12)`}>{shapes[seed % shapes.length]}</g>
    </svg>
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

/** Folder tabs: the action's one sticks out. */
function NavTabs({ name, mark, links, act }: NavProps) {
  const tab = "min-h-11 items-center rounded-t-[12px] border border-b-0 border-(--line) bg-(--card) px-4 text-[0.9375rem]";
  return (
    <header data-part="nav" className="relative z-60 border-b border-(--line) pt-4">
      <nav aria-label="Main" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-end gap-2 px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} className="me-auto mb-1.5" />
        {links.map(([label, href]) => <a key={href} href={href} className={join(RING, tab, "hidden transition-[padding] duration-200 hover:pb-2 md:inline-flex")}>{label}</a>)}
        <a href={act[1]} className={join(RING, tab, "hidden border-(--tint) bg-(--tint)! pb-2.5 font-semibold text-(--on-tint) md:inline-flex")}>{act[0]}</a>
        <Drawer links={links} act={act} className="mb-1.5 md:hidden" />
      </nav>
    </header>
  );
}

interface EndBlock {
  title: string;
  lead?: string;
  tone?: Tone;
}
const HUGE = "font-(family-name:--display) font-(--title-weight) tracking-(--title-track) text-balance";

/** One last sentence, one button. The banner carries the accent. */
function EndBand({ title, lead, act, second, tone = "tint", art }: EndBlock & { act: Way; second?: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <Title className="max-w-[15em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href={act[1]}>{act[0]}</Go>{second && <Go kind="bare" href={second[1]}>{second[0]}</Go>}</p>
      {art}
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

/** The name, as wide as the page. `letter`: the average width of a letter, as a share of its size; a wide typeface needs 0.7 or more. */
function FootGiant({ name, links, note, tone = "paper", letter = 0.58 }: FootProps & { tone?: Tone; letter?: number }) {
  const size = Math.min(30, 92 / (letter * Math.max(4, name.length)));
  return (
    <footer data-part="foot" style={TONES[tone]} className="overflow-hidden px-5 pt-(--air) pb-6 sm:px-8 lg:px-12">
      <div className="flex flex-wrap gap-x-7">{links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}</div>
      <p className="mt-4 max-w-[44em] text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
      <p aria-hidden style={{ fontSize: `${size}vw` }} className={join(HUGE, "mt-8 -mb-[0.12em] leading-[0.8] whitespace-nowrap")}>{name}</p>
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

/** One question per row, the answer beside it: the honesty table. */
function FaqLines({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      <dl className="mt-10 border-t-2 border-(--ink)">
        {items.map(([question, answer]) => (
          <div key={question} className="grid gap-x-12 gap-y-2 border-b border-(--line) py-6 md:grid-cols-[1fr_1.5fr]">
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="leading-relaxed text-(--soft)">{answer}</dd>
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

/** A spec sheet: the name on the left, what it does on the right. Nothing to illustrate, everything to read. */
function Spec({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone} inner="grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <dl className="border-t border-(--line)">
        {items.map((item) => (
          <div key={item.title} className="grid gap-x-8 gap-y-1 border-b border-(--line) py-5 sm:grid-cols-[13rem_1fr]">
            <dt className="text-[1.125rem] font-semibold">{item.title}</dt>
            <dd className="leading-relaxed text-(--soft)">{item.text}{item.figure}</dd>
          </div>
        ))}
      </dl>
    </Part>
  );
}
interface PlanBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  note?: string;
}
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** What you do today, and what you would do tomorrow: two columns, the same question on each row. */
function PlanVersus({ title, lead, sides, rows, foot, tone, note }: PlanBlock & { sides: readonly [string, string]; rows: readonly (readonly [string, string, string])[]; foot?: ReactNode }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <div role="table" aria-label={title} className="mt-12 grid gap-px overflow-hidden rounded-(--round) border border-(--line) bg-(--line)">
        <div role="row" className="grid gap-px max-md:sr-only md:grid-cols-[1fr_1.3fr_1.3fr]">
          {/* An empty corner is not a heading. */}
          <span role="cell" className="bg-(--paper) p-5" />
          <span role="columnheader" className="bg-(--paper) p-5 font-semibold">{sides[0]}</span>
          <span role="columnheader" className="bg-(--tint) p-5 font-semibold text-(--on-tint)">{sides[1]}</span>
        </div>
        {rows.map(([label, before, after]) => (
          <div role="row" key={label} className="grid gap-px md:grid-cols-[1fr_1.3fr_1.3fr]">
            <span role="rowheader" className="bg-(--paper) p-5 font-semibold">{label}</span>
            <span role="cell" className="bg-(--paper) p-5 leading-snug text-(--soft)"><b className="mb-1 block font-semibold md:hidden">{sides[0]}</b>{before}</span>
            <span role="cell" className="bg-(--card) p-5 leading-snug"><b className="mb-1 block font-semibold md:hidden">{sides[1]}</b>{after}</span>
          </div>
        ))}
      </div>
      {foot}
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

/** A scrolling band. It stops under the pointer, or with a button for fingers and keyboards. With reduced motion, a still list. */
function ProofBand({ names, note, tone }: { names: readonly string[]; note: string; tone?: Tone }) {
  const [held, setHeld] = useState(false);
  // A row covers at least the screen: any shorter, it would leave a gap on the right at the end of each lap.
  const row = (copy: boolean) => (
    <ul aria-hidden={copy} className={join("flex min-w-[100vw] shrink-0 items-center justify-around gap-12 pe-12 motion-reduce:min-w-0 motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-4", copy && "motion-reduce:hidden")}>
      {names.map((name) => (
        <li key={name} className="flex items-center gap-3 font-(family-name:--display) text-[1.375rem] whitespace-nowrap font-(--title-weight)">
          <Crest name={name} />
          {name}
        </li>
      ))}
    </ul>
  );
  return (
    <Part name="proof" tone={tone} className="overflow-hidden border-y border-(--line) px-0! py-8!" inner="max-w-none">
      <style href="saas-band" precedence="low">{"@keyframes saas-band{to{translate:-50% 0}}"}</style>
      <div className={join("flex w-max animate-[saas-band_36s_linear_infinite] hover:[animation-play-state:paused] motion-reduce:w-auto motion-reduce:animate-none motion-reduce:px-5", held && "[animation-play-state:paused]")}>
        {row(false)}
        {row(true)}
      </div>
      <div className="mt-4 flex items-center justify-center gap-1 px-5 text-(--soft) motion-reduce:mt-6">
        <p className="text-center text-[0.9375rem]">{note}</p>
        <button type="button" aria-label={held ? "Resume scrolling" : "Stop scrolling"} onClick={() => setHeld(!held)} className={join(RING, "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 hover:text-(--ink) motion-reduce:hidden")}>
          <Glyph name={held ? "play" : "pause"} />
        </button>
      </div>
    </Part>
  );
}
