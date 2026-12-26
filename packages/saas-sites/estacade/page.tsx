"use client";

import { useEffect, useRef, useState } from "react";
import { EndBand, FootColumns } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Bento } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavBar } from "../kit/nav";
import { Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanCards } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofNames } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f3f6fd",
  ink: "#0b1638",
  soft: "#4a5677",
  line: "#d5dcec",
  tint: "#1c4dff",
  onTint: "#ffffff",
  display: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  round: 18,
  press: 999,
  weight: 620,
  track: -0.04,
  size: 3.5,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";

/** L'estacade vue du quai. Elle avance vers l'horizon, planche après planche ; au bout, le feu s'allume. */
function Pier({ built, className }: { built: number; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const now = useRef({ built: 0, side: 0, aim: 0 });
  useDrawing(host, (c, { width: w, height: h, dpr, time, delta, still }) => {
    const s = now.current;
    s.built = still ? 1 : s.built + (built - s.built) * (1 - Math.exp(-delta * 1.7));
    s.side += (s.aim - s.side) * (1 - Math.exp(-delta * 3));
    const horizon = h * 0.2;
    const lens = Math.min(w * 0.62, h * 1.35);
    // Un point du monde, posé sur l'écran : x de côté, y au-dessus du tablier, z vers le large.
    const at = (x: number, y: number, z: number) => [w / 2 + ((x - s.side * (1 - 2 / z)) * lens) / z, horizon + ((1.25 - y) * lens) / z] as const;
    const line = (from: readonly [number, number], to: readonly [number, number]) => {
      c.beginPath();
      c.moveTo(...from);
      c.lineTo(...to);
      c.stroke();
    };
    c.lineCap = "round";
    // L'eau : des traits qui se resserrent vers l'horizon.
    for (let i = 0; i < 46; i++) {
      const z = 1.6 + (i / 46) ** 2.6 * 70;
      const [, y] = at(0, -1.1, z);
      const sway = Math.sin(time * 0.7 + i * 1.9) * (w * 0.35) / z;
      c.strokeStyle = `rgb(28 77 255 / ${0.12 + 0.3 / z})`;
      c.lineWidth = Math.max(dpr * 0.6, (dpr * 2.6) / z);
      c.setLineDash([(w * 0.5) / z + 6 * dpr, (w * (0.16 + 0.1 * Math.sin(i * 7.3))) / z + 9 * dpr]);
      c.lineDashOffset = -sway - i * 57;
      line([0, y], [w, y]);
    }
    c.setLineDash([]);
    c.strokeStyle = "rgb(11 22 56 / 0.55)";
    c.lineWidth = dpr;
    line([0, horizon + (2.35 * lens) / 72], [w, horizon + (2.35 * lens) / 72]);
    // Les planches, de la plus loin à la plus proche, chacune sur ses deux pieux.
    const count = 44;
    const depth = (i: number) => 1.35 + i * 0.34 + (i / count) ** 2 * 7;
    for (let i = count - 1; i >= 0; i--) {
      const down = Math.min(1, Math.max(0, s.built * (count + 6) - i));
      if (down === 0) continue;
      const settle = 1 - (1 - down) ** 3;
      const lift = (1 - settle) * 1.1;
      const z = depth(i);
      const next = depth(i + 0.72);
      c.globalAlpha = settle;
      if (i % 3 === 0)
        for (const side of [-0.92, 0.92]) {
          c.strokeStyle = "#0b1638";
          c.lineWidth = Math.max(dpr, (lens * 0.055) / z);
          line(at(side, lift - 0.05, z), at(side, lift - 1.12, z));
        }
      c.beginPath();
      for (const point of [at(-1, lift, z), at(1, lift, z), at(1, lift, next), at(-1, lift, next)]) c.lineTo(...point);
      c.closePath();
      c.fillStyle = i % 2 ? "#1c4dff" : "#3b67ff";
      c.fill();
    }
    c.globalAlpha = 1;
    // Le feu, au bout, et son reflet.
    const lit = Math.max(0, s.built * 9 - 8);
    if (lit > 0) {
      const z = depth(count);
      const [x, y] = at(0, 0.95, z);
      c.strokeStyle = "#0b1638";
      c.lineWidth = 2.5 * dpr;
      line(at(0, 0, z), [x, y]);
      const glow = (14 + 3 * Math.sin(time * 3)) * dpr * Math.min(1, lit);
      const halo = c.createRadialGradient(x, y, 0, x, y, glow * 3.4);
      halo.addColorStop(0, "rgb(255 178 36 / 0.95)");
      halo.addColorStop(0.2, "rgb(255 178 36 / 0.45)");
      halo.addColorStop(1, "rgb(255 178 36 / 0)");
      c.fillStyle = halo;
      c.fillRect(x - glow * 4, y - glow * 4, glow * 8, glow * 8);
      c.fillStyle = "#ffb224";
      c.beginPath();
      c.arc(x, y, 4.5 * dpr, 0, Math.PI * 2);
      c.fill();
    }
    return true;
  });
  return (
    <div
      ref={host}
      aria-hidden
      className={join("relative", className)}
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        now.current.aim = ((e.clientX - box.left) / box.width - 0.5) * 0.9;
      }}
    />
  );
}

const BRANCHES = [
  { name: "principale", words: "La boutique telle qu’elle est en ligne", button: "Ajouter au panier", tone: "bg-[#0b1638] text-[#fff]", extra: "" },
  { name: "refonte-panier", words: "Le panier reste sous le pouce", button: "Au panier, 48\u00a0€", tone: "bg-[#1c4dff] text-[#fff]", extra: "Livré jeudi si vous commandez avant midi" },
  { name: "soldes-hiver", words: "Un bandeau et un prix barré", button: "En profiter, 36\u00a0€", tone: "bg-[#c2185b] text-[#fff]", extra: "Moins 25\u00a0% jusqu’à dimanche" },
] as const;
const STAGES = [
  ["Dépendances reprises du cache", "0,8\u00a0s"],
  ["Construction de 214 fichiers", "6,1\u00a0s"],
  ["Types, liens et poids vérifiés", "2,4\u00a0s"],
  ["Certificat posé", "0,3\u00a0s"],
] as const;

/** Le même magasin, dans la version d'une branche. */
function Shop({ branch }: { branch: number }) {
  const { button, tone, extra } = BRANCHES[branch] ?? BRANCHES[0];
  return (
    <div className="flex h-full flex-col bg-[#fff] text-[#0b1638]">
      {branch === 2 && <p className="bg-[#c2185b] px-4 py-2 text-center text-[0.875rem] font-semibold text-[#fff]">{extra}</p>}
      <div className="flex flex-1 gap-4 p-4 sm:p-6">
        <svg viewBox="0 0 120 120" aria-hidden className="w-2/5 self-center">
          <circle cx="60" cy="60" r="52" fill="#e8edfb" />
          <path d="M38 40h38a0 0 0 010 0v26a19 19 0 01-19 19 19 19 0 01-19-19zM76 48h8a9 9 0 010 18h-8" fill="none" stroke="#0b1638" strokeWidth="5" />
          <path d="M50 20c-5 6 5 8 0 14M64 20c-5 6 5 8 0 14" fill="none" stroke="#1c4dff" strokeWidth="4" strokeLinecap="round" />
        </svg>
        <div className="flex flex-1 flex-col justify-center">
          <p className="text-[1.125rem] leading-tight font-semibold sm:text-[1.25rem]">Tasse du matin</p>
          <p className="mt-1 text-[0.875rem]">{branch === 2 ? <><s>48&nbsp;€</s> 36&nbsp;€</> : "48\u00a0€"}</p>
          {branch === 1 && <p className="mt-2 text-[0.875rem] leading-snug">{extra}</p>}
          <span className={join("mt-4 rounded-[8px] px-3 py-2.5 text-center text-[0.875rem] font-semibold", tone, branch === 1 && "py-3.5!")}>{button}</span>
        </div>
      </div>
    </div>
  );
}

function Launch() {
  const host = useRef<HTMLDivElement>(null);
  const [branch, setBranch] = useState(0);
  /** Étapes finies ; au-delà de la dernière, l'adresse répond. */
  const [done, setDone] = useState(STAGES.length + 1);
  const [split, setSplit] = useState(50);
  const run = useRef<number[]>([]);
  useEffect(() => () => run.current.forEach((timer) => window.clearTimeout(timer)), []);
  const push = (to: number) => {
    run.current.forEach(window.clearTimeout);
    setBranch(to);
    setDone(0);
    run.current = [...STAGES, 0].map((_, i) => window.setTimeout(() => setDone(i + 1), 520 + i * 560));
  };
  useTour(host, [
    [700, () => push(1)],
    [4200, () => setSplit(80)],
    [1000, () => setSplit(20)],
  ]);
  const live = done > STAGES.length;
  const { name, words } = BRANCHES[branch] ?? BRANCHES[0];
  return (
    <div ref={host} className="mt-12 grid overflow-hidden rounded-(--round) border border-(--line) lg:grid-cols-[1fr_1.25fr]">
      <div className="flex flex-col border-(--line) p-5 max-lg:border-b sm:p-7 lg:border-e">
        <p className="font-semibold">Branches</p>
        <ul className="mt-3 grid gap-2">
          {BRANCHES.map((one, i) => (
            <li key={one.name}>
              <button type="button" aria-pressed={i === branch} onClick={() => push(i)} className={join(RING, "flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-[12px] border px-4 py-2 text-start transition-colors duration-150", i === branch ? "border-(--tint) bg-(--card)" : "border-(--line) hover:border-(--ink)")}>
                <span className="min-w-0"><span className={join(CODE, "block text-[0.9375rem]")}>{one.name}</span><span className="block text-[0.9375rem] text-(--soft)">{one.words}</span></span>
                <span className="shrink-0 font-semibold text-(--tint)">Pousser</span>
              </button>
            </li>
          ))}
        </ul>
        <ol className={join(CODE, "mt-6 grid gap-1.5 text-[0.9375rem]")}>
          {STAGES.map(([what, took], i) => (
            <li key={what} className={join("flex justify-between gap-4 transition-opacity duration-300", done > i ? "opacity-100" : "opacity-35")}>
              <span className="flex gap-2.5">{done > i ? <Glyph name="check" className="text-(--tint)" /> : <span aria-hidden className="w-[1.25em] shrink-0" />}{what}</span>
              <span className="whitespace-nowrap tabular-nums">{took}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="flex min-w-0 flex-col bg-(--card) p-5 sm:p-7">
        <p aria-live="polite" className={join(CODE, "flex min-h-11 items-center gap-2.5 truncate rounded-full border border-(--line) bg-(--paper) px-4 text-[0.875rem]")}>
          <span aria-hidden className={join("size-2.5 shrink-0 rounded-full transition-colors duration-300", live ? "bg-[#16a05d]" : "bg-[#ffb224]")} />
          {live ? `${name}.estacade.example` : "Mise en ligne…"}
        </p>
        <div className="relative mt-4 min-h-64 flex-1 overflow-hidden rounded-[12px] border border-(--line) bg-[#fff]">
          <Shop branch={0} />
          <div className="absolute inset-0 transition-[clip-path] duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)]" style={{ clipPath: live ? `inset(0 0 0 ${branch ? split : 100}%)` : "inset(0 0 0 100%)" }}><Shop branch={branch} /></div>
          {live && branch > 0 && <span aria-hidden className="absolute inset-y-0 w-0.5 bg-(--tint) transition-[inset-inline-start] duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)]" style={{ insetInlineStart: `${split}%` }} />}
        </div>
        <label className="mt-4 block text-[0.9375rem]">
          Comparer avec la version en ligne
          <input type="range" min={0} max={100} value={split} disabled={!live || branch === 0} onChange={(e) => setSplit(e.currentTarget.valueAsNumber)} className={join(RING, "mt-1 block h-11 w-full cursor-pointer rounded-full accent-(--tint) disabled:cursor-default disabled:opacity-40")} />
        </label>
        <p className="mt-2 text-[0.9375rem] text-(--soft)">{branch ? words : "Poussez une autre branche pour voir ce qui change."}</p>
      </div>
    </div>
  );
}

/** Trois versions gardées : on revient à l'une d'elles sans reconstruire. */
function Rollback() {
  const [live, setLive] = useState(0);
  const kept = [["Panier sous le pouce", "il y a 4\u00a0min"], ["Photos plus légères", "hier"], ["Nouvelle page d’accueil", "lundi"]] as const;
  return (
    <ul className="grid gap-2">
      {kept.map(([what, when], i) => (
        <li key={what}>
          <button type="button" aria-pressed={i === live} onClick={() => setLive(i)} className={join(RING, "flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-[12px] border bg-(--paper) px-4 text-start text-[0.9375rem] transition-colors duration-150", i === live ? "border-(--tint)" : "border-(--line) hover:border-(--ink)")}>
            <span><b className="font-semibold">{what}</b> <span className="text-(--soft)">{when}</span></span>
            <span className={join("whitespace-nowrap", i === live ? "font-semibold text-(--tint)" : "text-(--soft)")}>{i === live ? "En ligne" : "Remettre"}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
const Took = ({ rows }: { rows: readonly (readonly [string, number, string])[] }) => (
  <dl className="grid gap-3 text-[0.9375rem]">
    {rows.map(([what, part, much]) => (
      <div key={what} className="grid grid-cols-[1fr_auto]">
        <dt>{what}</dt><dd className="font-semibold tabular-nums">{much}</dd>
        <dd aria-hidden className="col-span-2 mt-1.5 h-2 rounded-full bg-(--line)"><div className="h-full rounded-full bg-(--tint)" style={{ width: `${part}%` }} /></dd>
      </div>
    ))}
  </dl>
);

export function EstacadePage() {
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Estacade" mark={<svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-(--tint)"><path d="M2 8h20v3H2zM4 11h3v10H4zM10.5 11h3v7h-3zM17 11h3v4h-3z" /></svg>} links={[["Démonstration", "#demo"], ["Fonctions", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Relier un dépôt", "#debut"]} />
      <main>
        <section data-part="hero" className="relative overflow-hidden pt-16 text-center sm:pt-24">
          <div className="relative z-10 mx-auto max-w-4xl px-5">
            <h1 className="text-[clamp(2.75rem,8.2vw,6rem)] leading-[0.96] font-(--title-weight) tracking-[-0.055em]">Chaque branche a son adresse</h1>
            <Lead className="mx-auto mt-6 max-w-[32em]!">Vous poussez du code. Estacade le construit, le vérifie et lui donne une adresse que vos collègues ouvrent dans la minute.</Lead>
            <p className="mt-8 flex flex-wrap justify-center gap-3"><Go href="#debut">Relier un dépôt</Go><Go kind="line" href="#demo">Voir une mise en ligne</Go></p>
          </div>
          <Pier built={1} className="mt-2 h-[clamp(15rem,40vw,30rem)] w-full" />
        </section>
        <ProofNames tone="card" say="Ces équipes montrent leur travail avant de le publier" names={["Moulin Vert", "Atelier Corvo", "Radio Quai", "Lunetier Sud", "Papeterie Oda"]} note="Clients d’exemple&nbsp;: ces entreprises n’existent pas." />
        <Part name="demo" id="demo">
          <Title>Du commit à l’adresse, sous vos yeux</Title>
          <Lead className="mt-5">Poussez une branche, puis glissez le curseur&nbsp;: à gauche ce qui est en ligne, à droite ce que vous proposez.</Lead>
          <Launch />
        </Part>
        <Bento
          title="Ce que vous n’aurez plus à demander"
          items={[
            { title: "Revenir en arrière", text: "Chaque version reste prête. Remettre celle d’hier ne reconstruit rien.", figure: <Rollback /> },
            { title: "Ne reconstruire que ce qui bouge", text: "Le cache est partagé par toute l’équipe.", figure: <Took rows={[["Première fois", 100, "48\u00a0s"], ["Ensuite", 19, "9\u00a0s"]]} /> },
            { title: "Un regard avant la fusion", text: "Un commentaire posé sur l’adresse arrive dans la demande de fusion, avec la capture et la taille de l’écran." },
            { title: "Vos variables, par branche", text: "La branche d’essai parle à la base d’essai. Celle qui est en ligne ne voit jamais ses clés." },
            { title: "Rien à régler pour commencer", text: "Estacade lit votre projet et reconnaît son outil. Vous gardez la main dans un seul fichier." },
          ]}
          spans={["md:col-span-3", "md:col-span-3", "md:col-span-2", "md:col-span-2", "md:col-span-2"]}
        />
        <PlanCards
          title="Trois formules, sans engagement"
          best={1}
          plans={[
            { name: "Seul", price: "0\u00a0€", per: "pour toujours", text: "Pour un site à soi et ses essais.", points: ["Branches illimitées", "Un projet en ligne", "Retour arrière sur 7 jours"], act: "Commencer" },
            { name: "Équipe", price: "18\u00a0€", per: "par personne et par mois", text: "Pour montrer son travail avant de le publier.", points: ["Commentaires sur les adresses", "Cache partagé", "Retour arrière sur un an"], act: "Essayer 14 jours" },
            { name: "Maison", price: "Sur devis", per: "", text: "Pour garder l’hébergement chez vous.", points: ["Dans votre propre nuage", "Connexion de l’entreprise", "Un interlocuteur nommé"], act: "Écrire à Estacade" },
          ]}
        />
        <FaqSplit
          tone="card"
          title="Avant de vous lancer"
          items={[
            ["Mes adresses d’essai sont-elles publiques\u00a0?", "Non, sauf si vous le décidez. Par défaut, seule votre équipe les ouvre, et les moteurs de recherche ne les voient pas."],
            ["Que se passe-t-il si une construction échoue\u00a0?", "La version en ligne ne bouge pas. Vous recevez la ligne qui a cassé, et la dernière qui passait."],
            ["Puis-je partir\u00a0?", "Oui. Votre code reste dans votre dépôt et le fichier de réglage se lit ailleurs. Il n’y a rien à exporter."],
            ["Et si nous n’avons pas de développeur\u00a0?", "Alors Estacade n’est pas fait pour vous\u00a0: il part d’un dépôt de code. Un outil de création de sites vous servira mieux."],
          ]}
        />
        <EndBand title="Votre prochaine branche peut déjà se visiter" lead="Reliez un dépôt, poussez, envoyez l’adresse. Le premier projet est gratuit." act={["Relier un dépôt", "#haut"]} second={["Relire les tarifs", "#tarifs"]} />
      </main>
      <FootColumns name="Estacade" line="Une adresse pour chaque branche, dès qu’elle est poussée." links={[["Démonstration", "#demo"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Estacade, ses clients, ses tarifs et ses durées sont imaginaires." />
    </div>
  );
}
