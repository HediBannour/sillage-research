"use client";

import "@fontsource-variable/archivo/index.css";
import "@fontsource-variable/chivo-mono/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#a13822",
  card: "#8a2d1a",
  ink: "#fff4e8",
  soft: "#ffdccb",
  line: "#c4644d",
  tint: "#ffd9a0",
  onTint: "#4a1509",
  display: "'Archivo Variable', Archivo, sans-serif",
  text: "'Archivo Variable', Archivo, sans-serif",
  dark: true,
  round: 10,
  press: 6,
  weight: 760,
  track: -0.04,
  lead: 0.98,
  size: 3.75,
};
const MONO = "font-['Chivo_Mono_Variable','Chivo_Mono',monospace]";

/** Un hasard à graine : la même graine donne toujours la même pièce, sur toutes les machines. */
function dice(seed: number) {
  let state = (seed * 2654435761) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const GLAZES = [["#2f6f73", "#d9efe6"], ["#e8d9b8", "#7a3d1c"], ["#1f3f6e", "#e6edf5"], ["#7d8f5a", "#f3ecd2"], ["#d98b3a", "#4d1f12"], ["#efe9df", "#2d2b2a"], ["#8c2f4a", "#f6d3c8"], ["#4a5a52", "#e0b36a"]] as const;
const rgb = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
/** Sept façons de tourner la terre : des rayons, du col au pied. La graine en choisit une, puis la déforme. */
const SHAPES = [
  [0.07, 0.055, 0.06, 0.15, 0.29, 0.28, 0.17],
  [0.35, 0.33, 0.3, 0.26, 0.2, 0.12, 0.15],
  [0.15, 0.09, 0.15, 0.32, 0.28, 0.14, 0.12],
  [0.2, 0.17, 0.28, 0.34, 0.33, 0.27, 0.2],
  [0.09, 0.13, 0.19, 0.11, 0.27, 0.3, 0.18],
  [0.23, 0.22, 0.22, 0.23, 0.23, 0.22, 0.2],
  [0.22, 0.13, 0.085, 0.12, 0.28, 0.32, 0.2],
] as const;
interface Vase { top: number; radius: (v: number) => number; body: readonly number[]; glaze: readonly number[]; drip: (angle: number) => number; bands: number }
function vase(seed: number): Vase {
  const roll = dice(seed);
  const kind = Math.floor(roll() * SHAPES.length);
  const points = (SHAPES[kind] ?? SHAPES[0]).map((r) => r * (0.86 + roll() * 0.22));
  const near = (k: number) => points[Math.max(0, Math.min(6, k))] ?? 0;
  const [body, glaze] = GLAZES[Math.floor(roll() * GLAZES.length)] ?? GLAZES[0];
  const [low, a, b] = [0.34 + roll() * 0.3, roll() * 9, 2 + Math.floor(roll() * 3)];
  return {
    // Une coupe est basse ; les autres pièces montent plus ou moins haut.
    top: kind === 1 ? 0.46 : 0.02 + roll() * 0.16,
    radius: (v) => {
      const t = Math.max(0, Math.min(0.9999, v)) * 6;
      const i = Math.floor(t);
      const f = t - i;
      const [p, q, r, s] = [near(i - 1), near(i), near(i + 1), near(i + 2)];
      return q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p)));
    },
    body: rgb(body),
    glaze: rgb(glaze),
    drip: (angle) => low + 0.06 * Math.sin(angle * b + a) + 0.035 * Math.sin(angle * (b + 4) + a * 2),
    bands: roll() > 0.45 ? 2 + Math.floor(roll() * 4) : 0,
  };
}
const edge = (n: number) => Math.max(0, Math.min(1, n));
/** On regarde la pièce d'un peu plus haut : ses cercles deviennent des ellipses, et le col s'ouvre. */
const TILT = 0.2;
/** La pièce, point par point. `heat` va de 0, du bruit, à 1, une image nette : le grain s'affine puis se dissipe. */
function fire(pixels: Uint8ClampedArray, wide: number, tall: number, seed: number, heat: number, glow: boolean) {
  const made = vase(seed);
  const coarse = Math.max(1, Math.round((wide / 16) * (1 - heat) ** 1.6));
  const across = Math.ceil(wide / coarse);
  const grid = Float32Array.from({ length: across * Math.ceil(tall / coarse) * 3 }, dice(seed + 991));
  const rough = (1 - heat) ** 1.15;
  const high = 0.86 * (1 - made.top);
  const mouth = made.radius(0);
  for (let y = 0; y < tall; y++) for (let x = 0; x < wide; x++) {
    const u = (x + 0.5 - wide / 2) / tall;
    const v = ((y + 0.5) / tall - 0.06 - 0.86 * made.top) / high;
    const ember = glow ? Math.max(0, 1 - Math.hypot(u * 1.5, (y / tall - 0.95) * 1.2)) ** 2 : 0;
    const shade = 1 - 0.85 * Math.max(0, 1 - Math.hypot(u / (made.radius(1) * 1.9), ((v - 1) * high) / 0.075));
    let [r, g, b] = [(34 + ember * 200) * shade, (9 + ember * 80) * shade, (5 + ember * 24) * shade];
    const far = made.radius(v);
    const s = v - (TILT * far * Math.sqrt(Math.max(0, 1 - (u / far) ** 2))) / high;
    // Les bords sont adoucis : une part de pièce, une part de fond.
    const cover = s < 0 ? 0 : edge((far - Math.abs(u)) * tall) * edge((1 - s) * high * tall);
    if (cover > 0) {
      const nx = Math.max(-0.999, Math.min(0.999, u / made.radius(s)));
      const nz = Math.sqrt(1 - nx * nx);
      // La pente du profil dit si la terre regarde le ciel ou le feu ; les stries sont celles du tour.
      const up = (made.radius(s + 0.01) - made.radius(s - 0.01)) / 0.02 / high + 0.045 * Math.sin(s * 170);
      const long = Math.hypot(1, up);
      const over = s - made.drip(Math.asin(nx));
      const skin = over < 0 ? made.glaze : made.body;
      const line = over > 0 && over < 0.014 ? 0.62 : made.bands && over > 0.05 && Math.abs(((s * made.bands * 3) % 1) - 0.5) < 0.09 ? 0.74 : 1;
      const light = (0.15 + 0.98 * Math.max(0, (nx * -0.52 + up * 0.5 + nz * 0.68) / long)) * line;
      const shine = Math.max(0, (nx * -0.3 + up * 0.38 + nz * 0.875) / long) ** 70 * (over < 0 ? 200 : 26);
      const warm = glow ? Math.max(0, (0.25 - up) / long) * 0.55 : 0;
      r += ((skin[0] ?? 0) * light + shine + warm * 120 - r) * cover;
      g += ((skin[1] ?? 0) * light + shine + warm * 40 - g) * cover;
      b += ((skin[2] ?? 0) * light + shine + warm * 12 - b) * cover;
    }
    const rim = Math.hypot(u / mouth, (v * high) / (TILT * mouth));
    if (rim < 1) {
      const hole = edge((1 - rim) * mouth * tall * TILT * 1.4);
      const lit = rim > 0.86 ? 0.8 - u / mouth * 0.25 : 0.12 + 0.2 * edge(v * high * 6 + u * 1.5);
      r += ((made.glaze[0] ?? 0) * lit - r) * hole;
      g += ((made.glaze[1] ?? 0) * lit - g) * hole;
      b += ((made.glaze[2] ?? 0) * lit - b) * hole;
    }
    const cell = (Math.floor(y / coarse) * across + Math.floor(x / coarse)) * 3;
    const at = (y * wide + x) * 4;
    pixels[at] = r + ((grid[cell] ?? 0) * 255 - r) * rough;
    pixels[at + 1] = g + ((grid[cell + 1] ?? 0) * 190 - g) * rough;
    pixels[at + 2] = b + ((grid[cell + 2] ?? 0) * 150 - b) * rough;
    pixels[at + 3] = 255;
  }
}
/** Une image de la pièce, hors de l'écran : elle est ensuite posée à la bonne taille. */
function bake(off: HTMLCanvasElement, wide: number, seed: number, heat: number, glow: boolean) {
  const tall = wide * 1.2;
  if (off.width !== wide) [off.width, off.height] = [wide, tall];
  const ctx = off.getContext("2d");
  if (!ctx) return off;
  const image = ctx.createImageData(wide, tall);
  fire(image.data, wide, tall, seed, heat, glow);
  ctx.putImageData(image, 0, 0);
  return off;
}

function Kiln({ seed, steps, run }: { seed: number; steps: number; run: number }) {
  const host = useRef<HTMLDivElement>(null);
  const now = useRef<{ run: number; at: number; off?: HTMLCanvasElement; shown: string }>({ run, at: 1e9, shown: "" });
  useDrawing(host, (c, { width: w, height: h, delta, still }) => {
    const s = now.current;
    if (s.run !== run) [s.run, s.at] = [run, 0];
    s.at = still ? steps : Math.min(steps, s.at + delta * Math.max(9, steps / 2.4));
    const step = Math.floor(s.at);
    const key = `${seed}-${step}-${steps}`;
    s.off ??= document.createElement("canvas");
    if (key !== s.shown) {
      s.shown = key;
      bake(s.off, 260, seed, step / steps, true);
    }
    // Au début, des carrés francs ; à la fin, une image lisse.
    c.imageSmoothingEnabled = step / steps > 0.6;
    c.drawImage(s.off, 0, 0, w, h);
    return s.at < steps;
  });
  return <div ref={host} role="img" aria-label={`Un vase émaillé, tiré de la graine ${seed} en ${steps} étapes`} className="relative aspect-[5/6] w-full" />;
}

const SPEAK = [["shell", "Terminal"], ["js", "JavaScript"], ["python", "Python"]] as const;
type Speech = (typeof SPEAK)[number][0];
const spoken: Record<Speech, (seed: number, steps: number) => string> = {
  shell: (seed, steps) => `$ fourneau cuire potier/vase \\\n    --graine ${seed} \\\n    --etapes ${steps}`,
  js: (seed, steps) => `const vase = await fourneau.cuire(\n  "potier/vase",\n  { graine: ${seed}, etapes: ${steps} },\n);`,
  python: (seed, steps) => `vase = fourneau.cuire(\n    "potier/vase",\n    graine=${seed}, etapes=${steps},\n)`,
};
const cents = (n: number) => `${n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 3 })}\u00a0c`;

function Bake({ seed, own, onSeed, run, onRun }: { seed: number; own: boolean; onSeed: (n: number) => void; run: number; onRun: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [speech, setSpeech] = useState<Speech>("shell");
  const [steps, setSteps] = useState(28);
  const again = (n: number) => {
    onSeed(n);
    onRun();
  };
  useTour(host, own ? [] : [[1000, onRun], [3600, () => again(212)], [3600, () => setSpeech("js")], [900, () => again(77)]], 0.25);
  return (
    <div ref={host} data-part="demo" id="demo" className="grid items-stretch gap-6 md:grid-cols-[1.25fr_1fr] lg:gap-10">
      <div className="flex min-w-0 flex-col rounded-(--round) bg-[#3b1109] p-5 sm:p-7">
        <Choice label="Langage" options={SPEAK} value={speech} onChange={setSpeech} item="border-[#7c3a2a]!" />
        <pre tabIndex={0} role="region" aria-label="La commande" className={join(MONO, RING, "my-6 min-h-32 overflow-x-auto text-[1rem] leading-8 text-[#ffe3c7] [scrollbar-width:thin] sm:text-[1.125rem]")}>{spoken[speech](seed, steps)}</pre>
        <div className="mt-auto grid gap-x-8 gap-y-2 sm:grid-cols-2">
          <Dial label="Graine" shown={String(seed)} value={seed} min={1} max={999} onChange={again} />
          <Dial label="Étapes" shown={String(steps)} value={steps} min={4} max={60} onChange={(n) => (setSteps(n), onRun())} />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4"><Act onClick={onRun}>Cuire</Act><p aria-live="polite" className="tabular-nums">{(steps * 0.075).toLocaleString("fr-FR", { maximumFractionDigits: 1 })}&nbsp;s de four, {cents(steps * 0.0045)}</p></div>
      </div>
      {/* La gueule du four : une voûte de briques, et la pièce au fond. */}
      <div className="relative mx-auto w-full max-w-[25rem] self-end">
        <div className="overflow-hidden rounded-t-[50%_38%] border-[1.5rem] border-b-0 border-[#5f1c0e] bg-[#220905] [border-style:solid] sm:border-[2rem] sm:border-b-0"><Kiln seed={seed} steps={steps} run={run} /></div>
        <svg viewBox="0 0 400 480" aria-hidden preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full fill-none stroke-(--paper)" strokeWidth="3">{Array.from({ length: 17 }, (_, i) => { const a = Math.PI * (1 + i / 16); return <path key={i} d={`M${200 + Math.cos(a) * 168} ${183 + Math.sin(a) * 151}L${200 + Math.cos(a) * 200} ${183 + Math.sin(a) * 183}`} />; })}{[260, 340, 420].map((y) => <path key={y} d={`M0 ${y}h32M368 ${y}h32`} />)}</svg>
        <div className="h-5 bg-[#5f1c0e]" />
      </div>
    </div>
  );
}

const SHELF = [17, 48, 104, 233, 290, 318, 402, 455, 519, 608, 731, 886];
/** L'étagère du matin : douze graines, douze pièces. En toucher une la remet au four, en haut. */
function Shelf({ onPick }: { onPick: (seed: number) => void }) {
  return (
    <ul className="mt-12 grid grid-cols-3 gap-x-3 gap-y-8 sm:grid-cols-4 lg:grid-cols-6">
      {SHELF.map((seed) => <li key={seed} className="border-b-8 border-[#5f1c0e]"><button type="button" onClick={() => onPick(seed)} aria-label={`Reprendre la graine ${seed}`} className={join(RING, "group block w-full cursor-pointer text-start")}><Piece seed={seed} /><span className={join(MONO, "mt-2 mb-1 block text-center text-[0.9375rem] group-hover:underline")}>{seed}</span></button></li>)}
    </ul>
  );
}
function Piece({ seed }: { seed: number }) {
  const host = useRef<HTMLSpanElement>(null);
  useDrawing(host, (c, { width: w, height: h }) => {
    c.imageSmoothingQuality = "high";
    c.drawImage(bake(document.createElement("canvas"), 150, seed, 1, false), 0, 0, w, h);
    return false;
  });
  return <span ref={host} aria-hidden className="relative block aspect-[5/6] w-full overflow-hidden rounded-t-[40%_24%] transition-[scale] duration-200 group-hover:scale-[1.03]" />;
}

export function FourneauPage() {
  const [seed, setSeed] = useState(481);
  const [run, setRun] = useState(0);
  // Une pièce prise sur l'étagère, plus bas : la visite du four ne la remplace pas.
  const [own, setOwn] = useState(false);
  const cook = () => setRun((n) => n + 1);
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-(--ink)"><path d="M2 21V12a10 10 0 0120 0v9h-5v-8a5 5 0 00-10 0v8zM12 12c3 3 3 5 2 9h-4c-1-4-1-6 2-9z" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavCorner name="Fourneau" mark={mark} links={[["Cuire une pièce", "#demo"], ["L’étagère", "#etagere"], ["Ce qui chauffe", "#fonctions"], ["Le prix", "#tarifs"]]} act={["Prendre une clé", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-26 pb-(--air) sm:px-8 lg:px-12">
          <div className="mx-auto max-w-(--wide)">
            <div className="mb-10 grid items-end gap-6 lg:grid-cols-[1.8fr_1fr]">
              <h1 className="text-[clamp(3rem,8vw,7rem)] leading-[0.95] font-(--title-weight) tracking-[-0.05em]">Un modèle s’allume en une ligne</h1>
              <Lead className="lg:pb-2">Fourneau garde les modèles au chaud. Vous envoyez une demande, il vous rend une image, une voix ou un texte, et s’éteint.</Lead>
            </div>
            <Bake seed={seed} own={own} onSeed={setSeed} run={run} onRun={cook} />
          </div>
        </section>
        <Part name="extra" id="etagere" tone="card">
          <Title>Sorties du four ce matin</Title>
          <Lead className="mt-4">Une graine est un numéro. Elle rend toujours la même pièce&nbsp;: donnez-la à quelqu’un, il aura la vôtre. Touchez-en une pour la remettre au feu.</Lead>
          <Shelf onPick={(n) => { setOwn(true); setSeed(n); cook(); document.getElementById("demo")?.scrollIntoView({ block: "center" }); }} />
        </Part>
        <Spec
          title="Ce qui chauffe"
          lead="Vous n’avez pas de machine à louer, ni de pilote à installer."
          items={[
            { title: "Des modèles prêts", text: "Ceux que d’autres ont ouverts, avec leur licence, leur auteur et un essai dans la page." },
            { title: "Le vôtre", text: "Un dossier, un fichier de réglage\u00a0: il devient une adresse que l’on appelle comme les autres." },
            { title: "Un four qui grandit", text: "Mille demandes à la fois\u00a0? Mille fours. Plus une seule\u00a0? Tous froids, et plus rien à payer." },
            { title: "Affiner", text: "Trente photos de vos pièces suffisent souvent pour que le modèle prenne votre tour de main." },
            { title: "Le journal de cuisson", text: "Chaque essai garde sa graine, ses réglages et son prix. On refait la pièce réussie un an plus tard." },
          ]}
        />
        <ProofNames tone="ink" say="Ils n’ont pas de carte graphique, et ne s’en plaignent pas" names={["Céramiques Odile", "Papier Peint Sud", "Studio Brasero", "Cabinet des Sons", "Jeux Tourbillon"]} note="Clients d’exemple&nbsp;: ces ateliers n’existent pas." />
        <PlanMeter
          title="On paie la chaleur, à la seconde"
          lead="Un four éteint ne coûte rien. Un four qui se réchauffe non plus&nbsp;: le démarrage est pour nous."
          dial={{ label: "Pièces cuites par mois", min: 100, max: 20000, step: 100, from: 3000, show: (n) => n.toLocaleString("fr-FR") }}
          price={(n) => `${(n * 0.00126).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\u00a0€`}
          lines={(n) => [["Une pièce, 28 étapes", "0,126\u00a0c"], ["Temps de four", `${Math.round((n * 2.1) / 60).toLocaleString("fr-FR")}\u00a0min`], ["Démarrages", "0\u00a0€"], ["Abonnement", "Aucun"]]}
          act="Prendre une clé"
          note="Par mois, au tarif imaginaire de cette page&nbsp;: 0,06 centime la seconde."
        />
        <FaqOpen
          tone="card"
          title="Avant d’allumer"
          items={[
            ["Combien de temps pour démarrer\u00a0?", "Un modèle demandé souvent répond tout de suite. Un modèle froid met de quelques secondes à une minute, selon son poids. Vous pouvez en garder un au chaud."],
            ["Ai-je le droit de vendre ce qui sort\u00a0?", "Cela dépend de la licence du modèle. Elle est écrite en clair, au-dessus du bouton, avant le premier essai."],
            ["Mes images servent-elles à entraîner\u00a0?", "Non. Elles sont effacées au bout d’une heure, à moins que vous ne demandiez à les garder."],
            ["Et si une cuisson rate\u00a0?", "Une erreur de notre côté ne se paie pas. Une pièce laide, si\u00a0: le four a chauffé."],
          ]}
        />
        <EndCard title="Le four est chaud" lead="Dix cuissons pour rien, le temps de trouver votre graine." act={["Prendre une clé", "#haut"]} />
      </main>
      <FootGiant name="Fourneau" links={[["Cuire une pièce", "#demo"], ["L’étagère", "#etagere"], ["Le prix", "#tarifs"]]} note="Page de démonstration. Fourneau, ses clients, ses prix et ses durées sont imaginaires. Les vases sont calculés dans votre navigateur, point par point, à partir de leur graine&nbsp;; aucun modèle d’intelligence artificielle ne tourne ici." />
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

/** Un réglage continu : son nom, sa valeur lisible, et un curseur que le clavier déplace aussi. */
function Dial({ label, shown, value, min, max, step = 1, onChange, className }: { label: string; shown: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void; className?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-4 text-[0.9375rem]">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="font-semibold tabular-nums">{shown}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={shown}
        onChange={(e) => onChange(e.currentTarget.valueAsNumber)}
        style={{ "--at": `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
        className={join(
          RING,
          "block h-11 w-full cursor-pointer appearance-none rounded-full bg-transparent",
          "[&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-[linear-gradient(90deg,var(--tint)_var(--at),var(--line)_var(--at))]",
          "[&::-webkit-slider-thumb]:mt-[-7px] [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-(--tint) [&::-webkit-slider-thumb]:bg-(--paper)",
          "[&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-[linear-gradient(90deg,var(--tint)_var(--at),var(--line)_var(--at))]",
          "[&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-(--tint) [&::-moz-range-thumb]:bg-(--paper)",
        )}
      />
    </div>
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

/** Un petit signe tiré d'un nom : deux noms différents n'ont pas le même, et le même nom garde le sien. */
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

/** Le nom, un seul mot, et rien d'autre : tout tient derrière « Menu ». */
function NavCorner({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="absolute inset-x-0 top-0 z-60">
      <nav aria-label="Principale" className="mx-auto flex h-20 max-w-[calc(var(--wide)+6rem)] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <Menu>
          <summary className={join(RING, "relative z-20 flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-end rounded-(--press) text-[0.9375rem] font-semibold underline decoration-2 underline-offset-6 [&::-webkit-details-marker]:hidden")}>
            <span className="group-open:hidden">Menu</span>
            <span className="hidden group-open:inline">Fermer</span>
          </summary>
          {/* La marge pousse la liste en bas. « justify-end » en sortirait le début, sans moyen d'y remonter, dès qu'elle dépasse l'écran. */}
          <div className="fixed inset-0 z-10 flex flex-col gap-2 overflow-y-auto overscroll-contain bg-(--paper) px-5 pt-24 pb-10 text-(--ink) sm:px-8 lg:px-12">
            {links.map(([label, href]) => (
              <a key={href} href={href} className={join(RING, "w-fit rounded-(--press) font-(family-name:--display) first:mt-auto text-[clamp(2.25rem,8vw,5.5rem)] leading-[1.08] font-(--title-weight) tracking-(--title-track) underline-offset-8 hover:underline")}>{label}</a>
            ))}
            <Go href={act[1]} className="mt-6 w-fit">{act[0]}</Go>
          </div>
        </Menu>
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

/** Le nom, aussi large que la page. `letter` : la largeur moyenne d'une lettre, en part de son corps ; une police large demande 0,7 ou plus. */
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

/** Une fiche technique : le nom à gauche, ce qu'il fait à droite. Rien à illustrer, tout à lire. */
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

/** Le prix suit l'usage : on règle ce que l'on consomme, la somme change sous les yeux. */
function PlanMeter({ title, lead, dial, price, lines, act, tone, note }: PlanBlock & { dial: { label: string; min: number; max: number; step?: number; from: number; show: (value: number) => string }; price: (value: number) => string; lines: (value: number) => readonly (readonly [string, string])[]; act: string }) {
  const [value, setValue] = useState(dial.from);
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-start gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
        <Dial className="mt-10" label={dial.label} shown={dial.show(value)} value={value} min={dial.min} max={dial.max} step={dial.step} onChange={setValue} />
        <Note>{note}</Note>
      </div>
      <div className="rounded-(--round) border border-(--line) bg-(--card) p-7 sm:p-9">
        <p aria-live="polite" className="font-(family-name:--display) text-[clamp(3rem,7vw,4.75rem)] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums">{price(value)}</p>
        <dl className="mt-8 border-t border-(--line)">
          {lines(value).map(([what, much]) => (
            <div key={what} className="flex justify-between gap-6 border-b border-(--line) py-3"><dt className="text-(--soft)">{what}</dt><dd className="font-semibold tabular-nums">{much}</dd></div>
          ))}
        </dl>
        <Go href="#debut" className="mt-7 w-full">{act}</Go>
      </div>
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

/** Une phrase, puis les noms sur une ligne. Chacun a son signe. */
function ProofNames({ say, names, note, tone }: { say: ReactNode; names: readonly string[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone} className="py-[calc(var(--air)*0.5)]!">
      <p className="text-[1.0625rem] font-semibold">{say}</p>
      <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:flex lg:flex-wrap lg:justify-between">
        {names.map((name) => (
          <li key={name} className="flex items-center gap-2.5 font-(family-name:--display) text-[1.125rem] font-(--title-weight)">
            <Crest name={name} />
            {name}
          </li>
        ))}
      </ul>
      <Sample>{note}</Sample>
    </Part>
  );
}
