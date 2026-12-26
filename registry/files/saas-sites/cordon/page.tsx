"use client";

import "@fontsource-variable/archivo/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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
const HUGE = "font-(family-name:--display) font-(--title-weight) tracking-(--title-track) text-balance";

/** Le titre prend toute la largeur : la page finit plus fort qu'elle n'a commencé. */
function EndPoster({ title, act, tone, art }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <h2 className={join(HUGE, "text-[clamp(3rem,12.5vw,11rem)] leading-[0.92]")}>{title}</h2>
      <Go href={act[1]} className="mt-10 min-h-14! px-8! text-[1.125rem]!">{act[0]}</Go>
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

/** On choisit la question, la réponse arrive comme dans une conversation. */
function FaqTalk({ title, items, tone }: FaqBlock) {
  const [open, setOpen] = useState(0);
  return (
    <Part name="faq" id="questions" tone={tone} inner="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div>
        <Title>{title}</Title>
        <ul className="mt-8 grid justify-items-start gap-2.5">
          {items.map(([question], i) => (
            <li key={question}>
              <button type="button" aria-pressed={i === open} onClick={() => setOpen(i)} className={join(RING, "min-h-11 cursor-pointer rounded-(--round) border px-4 py-2 text-start transition-colors duration-150", i === open ? "border-(--tint) bg-(--tint) text-(--on-tint)" : "border-(--line) hover:border-(--ink)")}>{question}</button>
            </li>
          ))}
        </ul>
      </div>
      <div aria-live="polite" className="flex min-h-64 flex-col justify-end gap-4 rounded-(--round) border border-(--line) bg-(--card) p-6 text-[1.125rem] leading-relaxed sm:p-8">
        <p className="ms-auto max-w-[85%] rounded-(--round) rounded-ee-[6px] bg-(--tint) px-5 py-3 text-(--on-tint)">{items[open]?.[0]}</p>
        <p key={open} className="me-auto max-w-[92%] transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">{items[open]?.[1]}</p>
      </div>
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

/** Des cases de tailles inégales. `spans` : la place de chacune sur six colonnes. */
function Bento({ title, lead, items, spans, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[]; spans: readonly string[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-4 md:grid-cols-6">
        {items.map((item, i) => (
          <li key={item.title} className={join("flex min-w-0 flex-col overflow-hidden rounded-(--round) border border-(--line) bg-(--card)", spans[i])}>
            <div className="p-6 sm:p-7">
              <h3 className="text-[1.25rem] leading-snug font-semibold">{item.title}</h3>
              <p className="mt-2 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
            {item.figure && <div className="mt-auto min-w-0 px-6 pb-6 sm:px-7 sm:pb-7">{item.figure}</div>}
          </li>
        ))}
      </ul>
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
    let finger: globalThis.PointerEvent | null = null;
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
    const press = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== "touch") return stop(event);
      if (!ours(event)) return;
      finger = event;
      window.clearTimeout(timer);
    };
    const lift = (event: globalThis.PointerEvent) => {
      if (!finger) return;
      const pulled = event.type === "pointerup" && Math.hypot(event.clientX - finger.clientX, event.clientY - finger.clientY) > 8;
      finger = null;
      if (pulled) end();
      else next();
    };
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
    const hover = (event: globalThis.PointerEvent) => {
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
