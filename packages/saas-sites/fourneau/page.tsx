"use client";

import { useRef, useState } from "react";
import { EndCard, FootGiant } from "../kit/end";
import { FaqOpen } from "../kit/faq";
import { Spec } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavCorner } from "../kit/nav";
import { Act, Choice, Dial, Lead, Part, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofNames } from "../kit/proof";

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
