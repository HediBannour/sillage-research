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

/** Oui ou non. Toute la ligne répond. */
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

/** Des onglets de chemise cartonnée : celui de l'action dépasse. */
function NavTabs({ name, mark, links, act }: NavProps) {
  const tab = "min-h-11 items-center rounded-t-[12px] border border-b-0 border-(--line) bg-(--card) px-4 text-[0.9375rem]";
  return (
    <header data-part="nav" className="relative z-60 border-b border-(--line) pt-4">
      <nav aria-label="Principale" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-end gap-2 px-5 sm:px-8 lg:px-12">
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

/** Une dernière phrase, un bouton. Le bandeau porte l'accent. */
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

/** Une question par ligne, la réponse à côté : le tableau de l'honnêteté. */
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

/** Ce que l'on fait aujourd'hui, et ce que l'on ferait demain : deux colonnes, la même question à chaque ligne. */
function PlanVersus({ title, lead, sides, rows, foot, tone, note }: PlanBlock & { sides: readonly [string, string]; rows: readonly (readonly [string, string, string])[]; foot?: ReactNode }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <div role="table" aria-label={title} className="mt-12 grid gap-px overflow-hidden rounded-(--round) border border-(--line) bg-(--line)">
        <div role="row" className="grid gap-px max-md:sr-only md:grid-cols-[1fr_1.3fr_1.3fr]">
          {/* Un coin vide n’est pas un titre. */}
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

/** Une bande qui défile. Elle s'arrête sous le pointeur, ou d'un bouton pour le doigt et le clavier. En mouvement réduit, une liste posée. */
function ProofBand({ names, note, tone }: { names: readonly string[]; note: string; tone?: Tone }) {
  const [held, setHeld] = useState(false);
  // Une rangée couvre au moins l'écran : plus courte, elle laisserait un trou à droite à la fin de chaque tour.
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
        <button type="button" aria-label={held ? "Reprendre le défilement" : "Arrêter le défilement"} onClick={() => setHeld(!held)} className={join(RING, "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 hover:text-(--ink) motion-reduce:hidden")}>
          <Glyph name={held ? "play" : "pause"} />
        </button>
      </div>
    </Part>
  );
}
