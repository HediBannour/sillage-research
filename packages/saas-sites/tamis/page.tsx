"use client";

import { useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { EndBand, FootGiant } from "../kit/end";
import { FaqLines } from "../kit/faq";
import { Spec } from "../kit/features";
import { dressed, join, type Look } from "../kit/look";
import { NavTabs } from "../kit/nav";
import { Flip, Go, Lead, Part, Title } from "../kit/parts";
import { PlanVersus } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofBand } from "../kit/proof";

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

/** Un hasard qui rend toujours la même liste. */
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
  { name: "Métier", holes: ["Pain", "Bois", "Soin", "École"] },
  { name: "Taille", holes: ["1 à 9", "10 à 49", "50 et plus"] },
  { name: "Rôle", holes: ["Direction", "Achats", "Atelier"] },
] as const;
const HOUSES = ["Fournil", "Menuiserie", "Cabinet", "École"];
interface Line {
  who: string;
  house: string;
  staff: number;
  /** Le trou où passe la ligne, à chaque tamis. */
  fits: readonly [number, number, number];
}
/** Six cent quarante lignes, toutes différentes : 503 n'a pas de diviseur commun avec 1 280. */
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
    return { who: `${FIRST[n % 32]} ${LAST[Math.floor(n / 32)]}`, house: `${HOUSES[fits[0]]} ${LAST[(Math.floor(n / 32) + 13 + (i % 9)) % 40]}`, staff, fits };
  });
})();
/** De quoi donner à chaque grain sa taille, son départ, ses haltes et sa place dans le tas. */
const LUCK = (() => {
  const roll = dice(5);
  return LIST.map(() => Array.from({ length: 12 }, roll));
})();
const DUST = ["#17130a", "#3d3119", "#6f5929", "#8f7743", "#2a2212"];
const MESH = [0.185, 0.44, 0.695];
const TRAY = 0.93;

type Open = readonly (readonly number[])[];
/** Le tamis où chaque ligne s'arrête : 0, 1, 2, ou 3 si elle passe partout. */
const stops = (open: Open) => LIST.map(({ fits }) => { const at = fits.findIndex((hole, k) => !open[k]?.includes(hole)); return at < 0 ? 3 : at; });

/** Les grains. Leur place est une fonction du temps : le tas final est donc exact, un grain par ligne. */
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
    // Du fond vers l'avant, et du bas du tas vers le haut.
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
          // Secoué sur la toile, le grain glisse avant de trouver son trou.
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
      const many = 13 + k * 9; // chaque toile est plus serrée que la précédente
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
    // Le plat, où l'on compte ce qui reste.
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

/** La liste brute à gauche, trois tamis au milieu, ce qui reste à droite. */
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
          <Count when="Avant" many={LIST.length} />
          <ul aria-hidden className="absolute inset-x-0 top-18 bottom-0 overflow-hidden text-[0.875rem] leading-[1.7] whitespace-nowrap text-(--soft) [mask-image:linear-gradient(#000_30%,#0000)]">
            {LIST.slice(0, 26).map(({ who, house, staff, fits }) => <li key={who} className="overflow-hidden text-ellipsis">{who}, {house}, {staff} pers., {SIEVES[2].holes[fits[2]]?.toLowerCase()}</li>)}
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
        {pass.map((many, k) => <p key={k} aria-live="polite" className="absolute inset-x-0 text-center text-[0.9375rem] font-semibold" style={{ top: `calc(${(MESH[k] ?? 0) * 100}% + 12.8cqw + 66px)` }}><span className="rounded-(--press) bg-(--paper) px-2 py-0.5 tabular-nums">{many} {many < 2 ? "passe" : "passent"}, {(k ? (pass[k - 1] ?? 0) : LIST.length) - many} {(k ? (pass[k - 1] ?? 0) : LIST.length) - many < 2 ? "reste" : "restent"}</span></p>)}
      </div>
      <Count when="Après" many={kept.length}>
        <ul key={run} className="mt-4 grid gap-x-8 sm:max-lg:grid-cols-2">
          {kept.slice(0, 8).map(({ who, house, staff, fits }, i) => (
            <li key={who} className="border-t border-(--line) py-3 leading-tight transition-[opacity,translate] delay-(--wait) duration-300 max-lg:delay-0 motion-reduce:transition-none starting:-translate-y-2 starting:opacity-0" style={{ "--wait": `${2600 + i * 160}ms` } as CSSProperties}>
              <b className="block text-[1.25rem] font-extrabold tracking-[-0.02em]">{who}</b>
              <span className="text-(--soft)">{house}, {staff} pers., {SIEVES[2].holes[fits[2]]?.toLowerCase()}</span>
            </li>
          ))}
        </ul>
        {kept.length > 8 && <p className="mt-2 border-t border-(--line) pt-3 font-semibold">et {kept.length - 8} {kept.length === 9 ? "autre" : "autres"}</p>}
        {kept.length === 0 && <p className="mt-4 leading-snug">Rien ne passe. Rouvrez un trou, ou changez de liste.</p>}
      </Count>
    </div>
  );
}

const SAME = ["DUPRÉ Jeanne", "Jeanne Dupré", "jeanne dupre", "Dupré, J.", "Oumar Cissé", "CISSE Oumar", "Jean Dupré"] as const;
const RULES = ["Oublier les majuscules", "Oublier les accents", "Oublier l’ordre des mots"] as const;
/** Avant les tamis, les doublons : deux lignes se confondent si leur clé est la même. */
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
        <Title>Sept lignes, <span aria-live="polite">{["", "une", "deux", "trois", "quatre", "cinq", "six", "sept"][groups.size]} personnes</span></Title>
        <Lead className="mt-6">Avant de secouer, on retire les cailloux. Choisissez ce que Tamis a le droit d’oublier pour reconnaître quelqu’un.</Lead>
        <div className="mt-6 max-w-md">{RULES.map((rule, i) => <Flip key={rule} label={rule} on={on[i] ?? false} onChange={(value) => setOn(on.map((one, at) => (at === i ? value : one)))} className="border-b border-(--line)" />)}</div>
        <p className="mt-6 max-w-[34em] leading-relaxed text-(--soft)">«&nbsp;Dupré, J.&nbsp;» reste seul, exprès. C’est peut-être Jeanne, c’est peut-être Jean&nbsp;: Tamis ne tire pas à pile ou face, il vous demande.</p>
      </div>
      <ul className="grid content-start gap-3">
        {[...groups].map(([key, lines]) => (
          <li key={key} className="relative rounded-(--round) bg-(--ink) px-5 py-4 text-[clamp(1.375rem,3vw,2rem)] leading-[1.2] font-extrabold tracking-[-0.03em] text-(--paper)">
            {lines.map((line) => <span key={line} className="block transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-x-4 starting:opacity-0">{line}</span>)}
            {lines.length > 1 && <span className="absolute end-4 top-4 rounded-(--press) bg-(--on-tint) px-2.5 py-0.5 text-[0.9375rem] tracking-normal text-(--ink)">{lines.length} lignes, 1 personne</span>}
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
      <NavTabs name="Tamis" mark={mark} links={[["Les mailles", "#demo"], ["Le détail", "#fonctions"], ["Acheter ou trier", "#tarifs"], ["Questions", "#questions"]]} act={["Verser une liste", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-10 pb-(--air) sm:px-8 lg:px-12">
          <Shake>
            <h1 className="text-[clamp(3rem,19.9cqw,5.75rem)] leading-[0.95] font-black tracking-[-0.065em]">Secouez la liste, gardez l’or</h1>
            <Lead className="mt-6 text-(--ink)!">Six cent quarante noms entrent par le haut. Chaque grain est une ligne de votre fichier, chaque tamis une question. Au fond, ceux que vous avez une raison d’appeler.</Lead>
            <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Verser une liste</Go><Go kind="bare" href="#tarifs">Ou en acheter une&nbsp;?</Go></p>
          </Shake>
        </section>
        <ProofBand tone="ink" names={["Scierie Haute", "Coop du Levant", "Imprimerie Nord", "Meunerie Ozanne", "Atelier Pivot", "Transports Salin"]} note="Maisons d’exemple&nbsp;: elles n’existent pas." />
        <Twins />
        <PlanVersus
          title="Acheter une liste, ou trier la vôtre"
          lead="Un fichier de dix mille adresses se vend au poids. Le tri, lui, se paie au résultat."
          sides={["Une liste achetée", "Avec Tamis"]}
          rows={[
            ["Ce que vous recevez", "Des lignes. Les vôtres, et celles de vos voisins", "Les vôtres, rangées par raison d’appeler"],
            ["Ce que savent les gens", "Rien. Ils découvrent qu’ils sont dans un fichier", "Vous pouvez leur dire d’où vient leur nom"],
            ["Le lundi matin", "On commence par la lettre A", "On commence par quelqu’un"],
            ["Le prix", "Au millier, qu’on s’en serve ou non", "10 centimes par nom gardé, rien pour ceux qui restent sur la toile"],
          ]}
          foot={<Go href="#debut" className="mt-8">Verser une liste</Go>}
          note="Tarifs d’exemple. Un nom gardé puis jeté sous trente jours est remboursé."
        />
        <Spec
          tone="tint"
          title="Rien ne se perd sur la toile"
          lead="En tamisage, ce qui passe s’appelle le tamisat, et ce qui reste, le refus. Tamis garde les deux."
          items={[
            { title: "Le refus se relit", text: "Chaque ligne arrêtée dit à quel tamis, et pourquoi. Trois mois plus tard, secouez-la de nouveau\u00a0: les entreprises grandissent." },
            { title: "Des mailles à vous", text: "Métier, taille et rôle pour commencer. Puis «\u00a0a répondu une fois\u00a0», «\u00a0à moins d’une heure\u00a0», «\u00a0ne pas déranger\u00a0»." },
            { title: "Des adresses vérifiées", text: "On demande au serveur si la boîte existe, sans rien y déposer. Une adresse muette ne descend pas." },
            { title: "Qui a dit non", text: "Une personne qui s’oppose est retirée de tous vos fichiers, y compris de ceux que vous verserez demain." },
            { title: "Un journal du tri", text: "La date, les mailles, les comptes. De quoi répondre quand on vous demande comment vous avez choisi." },
          ]}
        />
        <FaqLines
          title="Avant de verser"
          items={[
            ["Mon fichier est un champ de bataille.", "C’est l’usage. Colonnes mélangées, noms en capitales, téléphones sans indicatif\u00a0: Tamis propose une lecture, vous la corrigez une fois, il s’en souvient."],
            ["Fournissez-vous des noms\u00a0?", "Non. Nous trions les vôtres. Si votre liste est vide, commencez par votre carnet d’adresses et vos factures."],
            ["Et si je serre trop les mailles\u00a0?", "Vous le voyez tout de suite\u00a0: le plat est vide. Rouvrez un trou, tout retombe en quelques secondes."],
            ["Où est gardée la liste\u00a0?", "Chez vous, dans l’Union européenne, et nulle part ailleurs. Nous effaçons notre copie de travail le soir même."],
          ]}
        />
        <EndBand title="Votre fichier contient déjà de l’or" act={["Verser une liste", "#haut"]} second={["Revoir les mailles", "#demo"]} />
      </main>
      <FootGiant name="Tamis" letter={0.6} links={[["Les mailles", "#demo"], ["Le détail", "#fonctions"], ["Acheter ou trier", "#tarifs"]]} note="Page de démonstration. Tamis, ses clients, ses tarifs et les 640 personnes de la liste sont imaginaires, tirés au sort une fois pour toutes. Les comptes, eux, sont exacts&nbsp;: un grain dessiné vaut une ligne." />
    </div>
  );
}
