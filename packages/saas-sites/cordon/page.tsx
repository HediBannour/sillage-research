"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { EndPoster, FootLine } from "../kit/end";
import { FaqTalk } from "../kit/faq";
import { Bento } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavBar } from "../kit/nav";
import { Act, Flip, Glyph, Lead, Part, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofBand } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f4f4f4",
  ink: "#0a0a0a",
  soft: "#575757",
  line: "#d9d9d9",
  tint: "#0a0a0a",
  onTint: "#ffffff",
  display: "'Archivo Variable', Archivo, sans-serif",
  text: "'Archivo Variable', Archivo, sans-serif",
  round: 20,
  press: 10,
  weight: 760,
  track: -0.045,
  lead: 0.98,
  size: 4,
};
/** La seule couleur de la page, et elle n'est qu'au fil. */
const RED = "#e10600";

const SHARED = ["Solde", "Opérations sur 90 jours", "Nom du titulaire"] as const;
const NEVER = ["Votre identifiant", "Votre mot de passe", "Le droit de payer"] as const;
/** Trois banques inventées, et ce que chacune répondrait, dans l'ordre de SHARED. */
const BANKS = [
  { name: "Banque du Canal", at: "à la Banque du Canal", gives: ["2\u00a0418,07\u00a0€", "43 opérations", "Camille Fauvet"] },
  { name: "Crédit des Dunes", at: "au Crédit des Dunes", gives: ["611,30\u00a0€", "18 opérations", "C. Fauvet"] },
  { name: "Caisse Boréale", at: "à la Caisse Boréale", gives: ["12\u00a0050,00\u00a0€", "2 opérations", "Mlle Fauvet"] },
] as const;

interface Knot {
  x: number;
  y: number;
  /** Où il était à l'image d'avant : sa vitesse en découle. */
  px: number;
  py: number;
}
const KNOTS = 30;

function Wall() {
  const host = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cable = useRef<HTMLDivElement>(null);
  const jack = useRef<HTMLSpanElement>(null);
  const plug = useRef<HTMLDivElement>(null);
  const holes = useRef<(HTMLSpanElement | null)[]>([]);
  const rope = useRef<Knot[]>([]);
  const hand = useRef<{ x: number; y: number } | null>(null);
  const seat = useRef({ in: false, since: 0 });
  const [bank, setBank] = useState<number | null>(null);
  const [near, setNear] = useState<number | null>(null);
  const [live, setLive] = useState(false);
  const [share, setShare] = useState<readonly boolean[]>([true, true, false]);

  const redraw = useDrawing(cable, (c, { width, height, dpr, time, delta, still }) => {
    const box = stage.current?.getBoundingClientRect();
    const spot = (el: Element | null | undefined) => {
      const at = el?.getBoundingClientRect();
      return at && box ? { x: at.left + at.width / 2 - box.left, y: at.top + at.height / 2 - box.top } : { x: 0, y: 0 };
    };
    const [W, H] = [width / dpr, height / dpr];
    const from = spot(jack.current);
    const sockets = holes.current.map(spot);
    // Assez long pour la prise la plus loin, avec un peu de mou.
    const step = (Math.max(...sockets.map(({ x, y }) => Math.hypot(x - from.x, y - from.y))) * 1.16 + 30) / (KNOTS - 1);
    const goal = bank === null ? null : (sockets[bank] ?? null);
    // Prises en colonne : grand écran. En ligne : le fil se pose sur le bord de l’application, au lieu de cacher son texte.
    const wide = Math.abs((sockets[0]?.x ?? 0) - (sockets[1]?.x ?? 0)) < 9;
    const ground = (i: number) => (wide ? H - 34 : from.y - (i === KNOTS - 1 ? 25 : 5));
    let all = rope.current;
    if (!all.length) rope.current = all = Array.from({ length: KNOTS }, (_, i) => {
      const u = i / (KNOTS - 1);
      const [x, y] = [from.x + (W * (wide ? 0.6 : 0.62) - from.x) * u, from.y + ((wide ? H * 0.86 : from.y - 90) - from.y) * u + Math.sin(u * Math.PI) * (wide ? 60 : -40)];
      return { x, y, px: x, py: y };
    });
    const last = all[KNOTS - 1];
    if (!last) return false;
    const rounds = still ? 260 : 3;
    for (let round = 0; round < rounds; round++) {
      all.forEach((knot, i) => {
        if (!i) return;
        const [vx, vy] = [(knot.x - knot.px) * 0.986, (knot.y - knot.py) * 0.986];
        const floor = ground(i);
        [knot.px, knot.py] = [knot.x, knot.y];
        knot.x += vx;
        knot.y = Math.min(floor, knot.y + vy + (i === KNOTS - 1 ? 0.32 : 0.22));
        if (knot.y === floor) knot.px += (knot.x - knot.px) * 0.4;
      });
      const pull = hand.current ?? goal;
      if (pull) {
        const ease = hand.current || still ? 1 : 1 - Math.exp(-delta * 2.6);
        last.x = last.px += (pull.x - last.px) * ease;
        last.y = last.py += (pull.y - last.py) * ease;
      }
      for (let pass = 0; pass < 26; pass++) {
        const head = all[0];
        if (head) [head.x, head.y] = [from.x, from.y];
        for (let i = 1; i < KNOTS; i++) {
          const [a, b] = [all[i - 1], all[i]];
          if (!a || !b) continue;
          const [dx, dy] = [b.x - a.x, b.y - a.y];
          const far = Math.hypot(dx, dy) || 1;
          const fix = (far - step) / far / 2;
          const stuck = i === KNOTS - 1 && pull;
          a.x += dx * fix * (i === 1 ? 0 : stuck ? 2 : 1);
          a.y += dy * fix * (i === 1 ? 0 : stuck ? 2 : 1);
          b.x -= dx * fix * (stuck ? 0 : i === 1 ? 2 : 1);
          b.y -= dy * fix * (stuck ? 0 : i === 1 ? 2 : 1);
        }
      }
    }
    const seated = Boolean(goal && !hand.current && Math.hypot(goal.x - last.x, goal.y - last.y) < 3);
    if (seated !== seat.current.in) {
      seat.current = { in: seated, since: time };
      setLive(seated);
    }
    plug.current?.style.setProperty("translate", `${last.x}px ${last.y}px`);

    c.scale(dpr, dpr);
    c.lineCap = c.lineJoin = "round";
    const bank_ = seated && goal;
    if (bank_) {
      // La fiche, vue de dos, et l'onde du déclic.
      const age = time - seat.current.since;
      if (age < 0.6 && !still) {
        c.strokeStyle = `rgb(225 6 0 / ${1 - age / 0.6})`;
        c.lineWidth = 3;
        c.beginPath();
        c.arc(goal.x, goal.y, 40 + age * 110, 0, Math.PI * 2);
        c.stroke();
      }
      c.fillStyle = "#0a0a0a";
      c.beginPath();
      c.arc(goal.x, goal.y, 37, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#5c5c5c";
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(goal.x, goal.y, 29, 0, Math.PI * 2);
      c.stroke();
    }
    const trace = () => {
      c.beginPath();
      all.forEach((knot, i) => {
        const next = all[i + 1];
        if (!i) c.moveTo(knot.x, knot.y);
        else if (next) c.quadraticCurveTo(knot.x, knot.y, (knot.x + next.x) / 2, (knot.y + next.y) / 2);
        else c.lineTo(knot.x, knot.y);
      });
      c.stroke();
    };
    c.strokeStyle = RED;
    c.lineWidth = 9;
    trace();
    c.save();
    c.translate(-1.2, -1.8);
    c.strokeStyle = "rgb(255 255 255 / 0.55)";
    c.lineWidth = 1.6;
    trace();
    c.restore();
    if (bank_) {
      // Une perle par chose partagée : elle va de la banque vers l'application, jamais dans l'autre sens.
      c.fillStyle = "#ffffff";
      share.forEach((on, i) => {
        const at = (1 - ((time * 0.34 + i / 3) % 1)) * (KNOTS - 1);
        const [a, b] = [all[Math.floor(at)], all[Math.ceil(at)]];
        if (!on || !a || !b) return;
        c.beginPath();
        c.arc(a.x + (b.x - a.x) * (at % 1), a.y + (b.y - a.y) * (at % 1), 3.1, 0, Math.PI * 2);
        c.fill();
      });
      c.fillStyle = "#0a0a0a";
      c.beginPath();
      c.arc(goal.x, goal.y, 9, 0, Math.PI * 2);
      c.fill();
    } else {
      const before = all[KNOTS - 3] ?? last;
      c.save();
      c.translate(last.x, last.y);
      c.rotate(Math.atan2(last.y - before.y, last.x - before.x));
      c.fillStyle = "#0a0a0a";
      c.fill(new Path2D("M-24-7h10v14h-10zM-12-9q18-14 32-14h16v46H20Q6 23-12 9z"));
      c.fill(new Path2D("M36-14h22a3 3 0 010 6H36zM36 8h22a3 3 0 010 6H36z"));
      c.strokeStyle = "#ffffff";
      c.lineWidth = 1.4;
      c.stroke(new Path2D("M-20-6v12M-16-7v14M26-17v34"));
      c.restore();
    }
    return true;
  });

  const plugIn = (index: number | null) => {
    hand.current = null;
    setBank(index);
    // En mouvement réduit, la fiche lâchée dans le vide ne change aucun état : l'image se redemande.
    redraw();
  };
  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const box = stage.current?.getBoundingClientRect();
    if (!box) return;
    if (event.type === "pointerdown") {
      event.currentTarget.setPointerCapture(event.pointerId);
      setBank(null);
    } else if (!event.buttons && event.type !== "pointerup") return;
    const at = { x: event.clientX - box.left, y: event.clientY - box.top };
    const away = holes.current.map((el) => {
      const hole = el?.getBoundingClientRect();
      return hole ? Math.hypot(hole.left + hole.width / 2 - event.clientX, hole.top + hole.height / 2 - event.clientY) : Infinity;
    });
    const best = Math.min(...away);
    const caught = best < 95 ? away.indexOf(best) : null;
    if (event.type === "pointerup") {
      setNear(null);
      plugIn(caught);
    } else {
      hand.current = at;
      setNear(caught);
      redraw();
    }
  };
  useTour(host, [[1700, () => setBank(0)], [3600, () => setShare([true, true, true])], [2600, () => setShare([true, false, false])], [2600, () => setBank(2)]], 0.3);
  const plugged = live && bank !== null ? BANKS[bank] : null;
  return (
    <section ref={host} data-part="hero" className="overflow-hidden">
      <div ref={stage} id="demo" data-part="demo" className="relative mx-auto grid max-w-[90rem] grid-cols-[minmax(0,1fr)] gap-x-10 px-5 pt-8 pb-14 sm:px-8 lg:grid-cols-[1fr_13rem] lg:grid-rows-[auto_1fr] lg:px-12 xl:px-[7rem]">
        <div>
          <h1 className="text-[clamp(3rem,14.5vw,4.75rem)] leading-[0.88] font-[800] tracking-[-0.065em] [font-stretch:112%] lg:text-[clamp(5rem,8vw,7.5rem)]">Un fil vers<br />la banque, et<br />rien de plus</h1>
          <Lead className="mt-6 max-w-[29em] text-(--ink)!">Cordon relie une application à un compte, en lecture seule. On branche, on choisit ce qui passe, on débranche. Prenez la fiche et essayez.</Lead>
        </div>
        <ul className="mt-8 flex items-end justify-between gap-3 lg:row-span-2 lg:mt-3 lg:flex-col lg:items-center lg:justify-around">
          {BANKS.map(({ name }, i) => (
            <li key={name}>
              <button type="button" aria-pressed={bank === i} onClick={() => plugIn(bank === i ? null : i)} className={join(RING, "group flex w-[min(6rem,26vw)] cursor-pointer flex-col items-center gap-3 rounded-(--round) text-center text-[1rem] leading-tight font-semibold max-lg:flex-col-reverse sm:w-36 lg:text-[1.0625rem]")}>
                <span aria-hidden className={join("flex size-[min(6rem,26vw)] items-center justify-center rounded-(--round) border-2 bg-(--paper) transition-[scale,box-shadow] duration-200 sm:size-36", near === i ? "scale-108 border-(--ink) shadow-[0_0_0_4px_#0a0a0a]" : "border-(--ink) group-hover:shadow-[0_0_0_3px_#d9d9d9]")}>
                  <span ref={(el) => { holes.current[i] = el; }} className="relative flex size-[min(4.75rem,20vw)] items-center justify-center gap-5.5 rounded-full border-2 border-(--ink) bg-(--card) shadow-[inset_0_5px_0_#d9d9d9] sm:size-24 sm:gap-7"><span className="size-2.5 rounded-full bg-(--ink)" /><span className="size-2.5 rounded-full bg-(--ink)" /><span className="absolute top-2.5 size-3 rounded-full border-2 border-(--ink) bg-(--paper)" /></span>
                </span>
                <span className="relative z-30 [text-shadow:2px_0_#fff,-2px_0_#fff,0_2px_#fff,0_-2px_#fff,1.5px_1.5px_#fff,-1.5px_-1.5px_#fff,1.5px_-1.5px_#fff,-1.5px_1.5px_#fff]">{name}</span>
              </button>
            </li>
          ))}
        </ul>
        <div data-fil className="relative z-10 mt-44 w-full max-w-[29rem] self-end rounded-(--round) border-2 border-(--ink) bg-(--paper) p-5 sm:p-6 lg:mt-12">
          <span ref={jack} aria-hidden className="absolute -top-1.5 left-1/2 size-3 rounded-full bg-(--ink) lg:top-1/3 lg:-right-1.5 lg:left-auto" />
          <p aria-live="polite" className="text-[1.25rem] leading-snug font-bold tracking-[-0.02em]">{plugged ? (share.includes(true) ? `Lutine lit votre compte ${plugged.at}` : "Le fil est branché, mais rien n’y passe") : "Lutine, un carnet de dépenses, attend un compte"}</p>
          <div className="mt-3">
            {SHARED.map((what, i) => (
              <Flip key={what} on={share[i] ?? false} onChange={(on) => setShare(share.map((old, at) => (at === i ? on : old)))} className="border-t border-(--line) py-1.5" label={<span className="flex flex-wrap justify-between gap-x-4"><span>{what}</span><b className="font-semibold tabular-nums">{!share[i] ? <span className="font-normal text-(--soft)">Ne passe pas</span> : plugged ? plugged.gives[i] : <span className="font-normal text-(--soft)">En attente</span>}</b></span>} />
            ))}
          </div>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-4 border-t-2 border-(--ink) pt-3">
            <ul className="text-[0.9375rem] text-(--soft)"><li className="font-semibold text-(--ink)">Jamais dans ce fil</li>{NEVER.map((what) => <li key={what} className="flex items-center gap-1.5"><Glyph name="cross" className="size-3.5!" />{what}</li>)}</ul>
            <Act onClick={() => plugIn(bank === null ? 0 : null)}>{bank === null ? "Brancher" : "Débrancher"}</Act>
          </div>
        </div>
        <div ref={cable} aria-hidden className="pointer-events-none absolute inset-0 z-20" />
        <div ref={plug} aria-hidden onPointerDown={drag} onPointerMove={drag} onPointerUp={drag} onPointerCancel={() => { setNear(null); plugIn(null); }} className="absolute top-0 left-0 z-20 -m-11 size-22 cursor-grab touch-none rounded-full active:cursor-grabbing" />
      </div>
    </section>
  );
}

/** Le fil sort de l'application et descend toute la page, d'une marge à l'autre. On le tire en défilant. */
function Thread() {
  const host = useRef<SVGSVGElement>(null);
  const line = useRef<SVGPathElement>(null);
  const head = useRef<SVGGElement>(null);
  const [way, setWay] = useState("");
  useEffect(() => {
    const main = host.current?.parentElement;
    if (!main) return;
    const watch = new ResizeObserver(() => {
      const base = main.getBoundingClientRect();
      const [from, button] = ["[data-fil]", "#debut a"].map((what) => main.querySelector(what)?.getBoundingClientRect());
      if (!from || !button) return;
      const left = Math.max(9, (base.width - 1216) / 2 - 44);
      const r = Math.min(34, left * 0.9);
      let x = from.left - base.left + from.width / 2;
      let path = `M${x} ${from.bottom - base.top}`;
      const turn = (y: number, next: number, side: number) => {
        path += `V${y - r}Q${x} ${y} ${x + side * r} ${y}H${next - side * r}Q${next} ${y} ${next} ${y + r}`;
        x = next;
      };
      [...main.querySelectorAll(":scope > [data-part]")].slice(1).forEach((part, i) => turn(part.getBoundingClientRect().top - base.top, i % 2 ? base.width - left : left, i % 2 ? 1 : -1));
      const y = button.top - base.top + button.height / 2;
      setWay(`${path}V${y - r}Q${x} ${y} ${x - r} ${y}H${button.right - base.left + 26}`);
    });
    watch.observe(main);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    const path = line.current;
    if (!path || !way) return;
    const full = path.getTotalLength();
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pull = () => {
      const goal = innerHeight * 0.7 - (host.current?.getBoundingClientRect().top ?? 0);
      let [low, high] = [0, full];
      if (calm) low = full;
      else for (let i = 0; i < 14; i++) {
        const half = (low + high) / 2;
        if (path.getPointAtLength(half).y < goal) low = half;
        else high = half;
      }
      const [tip, before] = [path.getPointAtLength(low), path.getPointAtLength(Math.max(0, low - 6))];
      path.style.strokeDasharray = `${low} ${full + 9}`;
      head.current?.setAttribute("transform", `translate(${tip.x} ${tip.y}) rotate(${(Math.atan2(tip.y - before.y, tip.x - before.x) * 180) / Math.PI})`);
    };
    pull();
    addEventListener("scroll", pull, { passive: true });
    return () => removeEventListener("scroll", pull);
  }, [way]);
  return (
    <svg ref={host} aria-hidden className="pointer-events-none absolute inset-0 z-20 size-full">
      {way && <><path ref={line} d={way} fill="none" stroke={RED} strokeWidth="5" /><g ref={head}><path d="M-3-6h14q5 0 5 5v2q0 5-5 5H-3z" fill={RED} /><path d="M15-4h9M15 4h9" stroke={RED} strokeWidth="3" strokeLinecap="round" /></g></>}
    </svg>
  );
}

const CORES = [
  { x: 50, y: 26, text: "Un nombre, et son heure. Sans vous, on ne le relit pas plus de quatre fois par jour\u00a0: c’est la règle européenne." },
  { x: 70.8, y: 62, text: "La date, le libellé, la somme. Quatre-vingt-dix jours en arrière, pas un de plus." },
  { x: 29.2, y: 62, text: "De quoi vérifier que le compte est bien le vôtre. Ni adresse, ni téléphone." },
] as const;
/** Le cordon coupé net : trois conducteurs, et la place vide de ce qui n'y sera jamais. */
function Section() {
  const [open, setOpen] = useState(0);
  return (
    <Part name="extra" id="coupe" inner="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
      <div className="relative mx-auto aspect-square w-full max-w-[34rem]">
        <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0">
          <circle cx="50" cy="50" r="46" fill="#fff" stroke={RED} strokeWidth="6.5" />
          <circle cx="50" cy="50" r="42" fill="none" stroke="#0a0a0a" strokeWidth=".4" />
          {[[50, 74.5], [29.5, 38], [70.5, 38]].map(([x = 0, y = 0]) => <g key={x} fill="none" stroke="#8a8a8a" strokeWidth=".5"><circle cx={x} cy={y} r="6.5" strokeDasharray="1.5 1.2" /><path d={`M${x - 2.4} ${y - 2.4}l4.8 4.8m0-4.8l-4.8 4.8`} /></g>)}
          {CORES.map(({ x, y }, i) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <circle r="14.5" fill={open === i ? "#0a0a0a" : "#fff"} stroke="#0a0a0a" strokeWidth=".9" className="transition-[fill] duration-200" />
              {[[0, 1], [4.1, 6], [8.2, 12]].flatMap(([far = 0, many = 1]) => Array.from({ length: many }, (_, k) => <circle key={`${far}-${k}`} cx={far * Math.cos((k / many) * Math.PI * 2)} cy={far * Math.sin((k / many) * Math.PI * 2)} r="1.85" fill={open === i ? "#fff" : "#0a0a0a"} />))}
            </g>
          ))}
        </svg>
        {CORES.map(({ x, y }, i) => <button key={x} type="button" aria-pressed={open === i} onClick={() => setOpen(i)} className={join(RING, "absolute size-[30%] -translate-1/2 cursor-pointer rounded-full")} style={{ left: `${x}%`, top: `${y}%` }}><span className="sr-only">{SHARED[i]}</span></button>)}
      </div>
      <div>
        <Title>Coupé net, voici tout ce qu’il contient</Title>
        <div role="group" aria-label="Les conducteurs" className="mt-8 border-t-2 border-(--ink)">
          {SHARED.map((what, i) => (
            <button key={what} type="button" aria-expanded={open === i} onClick={() => setOpen(i)} className={join(RING, "block w-full cursor-pointer border-b border-(--line) py-4 text-start")}>
              <span className="text-[1.25rem] font-bold tracking-[-0.02em]">{what}</span>
              <span className={join("grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none", open === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}><span className="overflow-hidden"><span className="block pt-2 text-[1.0625rem] leading-relaxed text-(--soft)">{CORES[i]?.text}</span></span></span>
            </button>
          ))}
        </div>
        <Lead className="mt-6">Les trois places vides sont pour l’identifiant, le mot de passe et le droit de payer. Elles le resteront&nbsp;: vous les donnez à votre banque, sur sa page, et à personne d’autre.</Lead>
      </div>
    </Part>
  );
}

const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
/** Un libellé de banque devient une phrase : on retire le jargon, on lit la date, on rend ses minuscules au nom. */
function plain(raw: string): string {
  const [, day = "1", month = "1"] = /(\d{2})(\d{2})\b/.exec(raw) ?? [];
  const name = raw.replace(/\b(CB|PRLV|SEPA|VIR|INST|FR|\d+)\b/g, "").trim().toLowerCase().replace(/^\S|(?<=\s)\S(?=\S{3})/g, (letter) => letter.toUpperCase());
  return `${name}, ${Number(day) === 1 ? "1er" : Number(day)} ${MONTHS[Number(month) - 1] ?? ""}`;
}
const Code = ({ children }: { children: string }) => <pre className="rounded-[12px] bg-(--ink) p-4 font-['Commit_Mono',monospace] text-[0.9375rem] leading-relaxed wrap-anywhere whitespace-pre-wrap text-[#fff]">{children}</pre>;

export function CordonPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none" strokeWidth="2.6" strokeLinecap="round"><path d="M2 19c8 4 3-13 11-10" stroke={RED} /><path d="M13 5h4a4 4 0 010 8h-4zM18.5 7H23M18.5 11H23" className="fill-(--ink) stroke-(--ink)" strokeWidth="1.8" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Cordon" mark={mark} links={[["La prise", "#demo"], ["La coupe", "#coupe"], ["Pour vos équipes", "#fonctions"], ["Tarif", "#tarifs"], ["Questions", "#questions"]]} act={["Se brancher", "#debut"]} />
      <main className="relative">
        <Wall />
        <ProofBand names={["Lutine", "Carnet Rayé", "Loyer Franc", "Trois Colonnes", "Tirelire & Cie", "Pas Après Pas"]} note="Applications d’exemple&nbsp;: aucune n’existe." />
        <Section />
        <Bento
          tone="card"
          title="De votre côté du mur"
          spans={["md:col-span-4", "md:col-span-2", "md:col-span-2", "md:col-span-4"]}
          items={[
            { title: "Un seul appel", text: "Le même pour toutes les banques. La réponse aussi.", figure: <Code>{"GET /comptes/cpt_1/solde\n\n{ \"solde\":\u00a02418.07, \"devise\":\u00a0\"EUR\", \"lu\":\u00a0\"09:41\" }"}</Code> },
            { title: "Il prévient", text: "Une opération arrive, votre serveur est appelé. Inutile de demander toutes les minutes si c’est l’heure." },
            { title: "Il se débranche", text: "Depuis l’application, depuis la banque, ou de lui-même\u00a0: au bout de 180 jours, il faut redonner son accord." },
            { title: "Il traduit", text: "Les banques écrivent comme des télégrammes. Nous rendons des phrases.", figure: <dl className="grid gap-2">{["CB BOULANGERIE DU COIN 1207 FR", "PRLV SEPA SALLE DE BOXE 0109", "VIR INST LOYER BUREAU 0503"].map((raw) => <div key={raw} className="grid gap-x-6 border-t border-(--line) pt-2 sm:grid-cols-2"><dt className="font-['Commit_Mono',monospace] text-[0.9375rem] text-(--soft)">{raw}</dt><dd className="font-semibold">{plain(raw)}</dd></div>)}</dl> },
          ]}
        />
        <PlanMeter
          title="On compte les fils branchés"
          lead="Cent comptes reliés sont offerts, pour de bon. Un fil débranché ne coûte plus rien."
          dial={{ label: "Comptes reliés", min: 0, max: 20_000, step: 100, from: 2_500, show: (value) => value.toLocaleString("fr-FR") }}
          price={(value) => `${(Math.max(0, value - 100) * 0.18).toLocaleString("fr-FR", { maximumFractionDigits: 0 })}\u00a0€`}
          lines={(value) => [["Offerts", Math.min(100, value).toLocaleString("fr-FR")], ["Comptés, 18 centimes chacun", Math.max(0, value - 100).toLocaleString("fr-FR")], ["Lectures", "Sans compter"]]}
          act="Se brancher"
          note="Par mois, hors taxes. Aucun engagement&nbsp;: le bouton pour partir est au même endroit que celui pour venir."
        />
        <FaqTalk
          tone="card"
          title="Avant de mettre les doigts dans la prise"
          items={[
            ["L’application peut-elle payer à ma place\u00a0?", "Non. Ce fil est en lecture seule. Pour payer, il en faudrait un autre, et un autre accord de votre part."],
            ["Voyez-vous mon mot de passe\u00a0?", "Non. Vous le tapez chez votre banque, sur sa page. Elle nous répond par oui ou par non."],
            ["Comment savoir ce qui est branché\u00a0?", "Une page liste vos fils, avec la date et ce qui passe dans chacun. Tirez dessus pour débrancher."],
            ["Et si ma banque est en panne\u00a0?", "Le fil reste en place, sans rien transporter. L’application voit l’heure de la dernière lecture, et peut le dire."],
          ]}
        />
        <EndPoster tone="tint" title="Branchez-vous" act={["Essayer la prise", "#haut"]} />
        <Thread />
      </main>
      <FootLine name="Cordon" mark={mark} links={[["La prise", "#demo"], ["Tarif", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Cordon, Lutine, les trois banques et la titulaire du compte sont imaginaires&nbsp;; rien n’est relié et aucun numéro n’est demandé. Les quatre lectures par jour sans vous et l’accord à renouveler tous les 180 jours sont de vraies règles européennes." />
    </div>
  );
}
