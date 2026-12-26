import type { ReactNode } from "react";
import { ReelPlayer, type ReelChapter } from "@/sections/reel-player";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
/** Une boucle dessinée. Elle suit la lecture par la variable --reel que pose le lecteur. */
const Loop = ({ ground, children }: { ground: string; children: ReactNode }) => (
  <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" className="size-full [&_*]:[transform-box:view-box]" fill="none">
    <style>{"@keyframes reel-swing{to{transform:rotate(-38deg)}}@keyframes reel-spin{to{transform:rotate(1turn)}}@keyframes reel-rise{to{transform:translateY(-120px)}}@keyframes reel-ring{from{transform:scale(0.05);opacity:1}to{transform:scale(1);opacity:0}}"}</style>
    <path d="M0 0h800v450H0z" fill={ground} />{children}
  </svg>
);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const CHAPTERS: ReelChapter[] = [
  { id: "pendulum", title: "Neuf pendules", text: "Un même départ, neuf longueurs de fil.", seconds: 6, scene: <Loop ground="#141a2e">{range(9).map((i) => <g key={i} style={{ transformOrigin: "400px -60px", transform: "rotate(38deg)", animation: `reel-swing ${(1.5 + i * 0.11).toFixed(2)}s cubic-bezier(.45,0,.55,1) infinite alternate var(--reel)` }}><path d={`M400-60V${150 + i * 26}`} stroke="#fff" strokeOpacity="0.16" /><circle cx="400" cy={150 + i * 26} r={11 + i * 1.6} fill={["#ffd9a0", "#ffb871", "#ff9a55", "#ff7a45", "#f25c3f", "#d9453f", "#b5374a", "#8a3056", "#5f2c5c"][i]} /></g>)}</Loop> },
  { id: "gears", title: "Cent quarante-quatre dents", text: "Deux roues, un seul mouvement.", seconds: 5, scene: <Loop ground="#e9e2d3">{([[290, 225, 150, 96, 1], [507.5, 225, 75, 48, -1]] as const).map(([x, y, r, teeth, way]) => <g key={x} style={{ transformOrigin: `${x}px ${y}px`, animation: `reel-spin ${teeth / 8}s linear infinite ${way < 0 ? "reverse" : "normal"} var(--reel)` }}><circle cx={x} cy={y} r={r} stroke="#1c1c22" strokeWidth="18" strokeDasharray={`${((r * 2 * Math.PI) / teeth / 2).toFixed(3)}`} /><circle cx={x} cy={y} r={r - 14} fill="#1c1c22" />{range(way > 0 ? 6 : 4).map((i) => <circle key={i} cx={x + Math.cos((i / (way > 0 ? 6 : 4)) * 6.2832) * r * 0.56} cy={y + Math.sin((i / (way > 0 ? 6 : 4)) * 6.2832) * r * 0.56} r={r * 0.17} fill="#e9e2d3" />)}<circle cx={x} cy={y} r={r * 0.14} fill="#d9482b" /></g>)}</Loop> },
  { id: "swell", title: "La houle", text: "Vingt-quatre barres, une seule vague.", seconds: 4, scene: <Loop ground="#0d3b45">{range(24).map((i) => <rect key={i} x={40 + i * 30.4} y="230" width="20" height="260" rx="10" fill={`color-mix(in oklab, #9fe0d0 ${Math.round(100 - i * 3.6)}%, #1f7a86)`} style={{ animation: `reel-rise 1.4s cubic-bezier(.45,0,.55,1) ${(-2.8 + i * 0.12).toFixed(2)}s infinite alternate var(--reel)` }} />)}</Loop> },
  { id: "rings", title: "Une goutte", text: "Ce qui s’éloigne s’efface.", seconds: 5, scene: <Loop ground="#c63d2f">{range(6).map((i) => <circle key={i} cx="400" cy="225" r="420" stroke="#ffe3c4" strokeWidth="26" style={{ transformOrigin: "400px 225px", animation: `reel-ring 4.8s cubic-bezier(.2,.6,.5,1) ${(-i * 0.8).toFixed(1)}s infinite var(--reel)` }} />)}<circle cx="400" cy="225" r="16" fill="#ffe3c4" /></Loop> },
];
// #endregion

export default defineDemo({
  fill: true,
  controls: { autoPlay: { kind: "toggle", label: "Part seul", value: true } },
  act: async (hand) => {
    await hand.wait(2600);
    await hand.press(["ol button", 1]);
    await hand.wait(2400);
    await hand.press(["ol button", 2]);
    await hand.wait(2400);
    await hand.press(["ol button", 3]);
    await hand.leave();
    await hand.wait(2800);
  },
  render: ({ autoPlay }, mini, live) => (
    <div className={`grid w-full place-items-center ${mini ? "" : "p-4 sm:p-8"}`}>
      <ReelPlayer key={String(autoPlay)} label="Quatre études de mouvement" chapters={CHAPTERS} autoPlay={mini ? live : autoPlay} className={mini ? "aspect-auto size-full rounded-none" : "w-full max-w-5xl"} />
    </div>
  ),
  usage: ({ autoPlay }) => ({ jsx: tag("ReelPlayer", ['label="Quatre études de mouvement"', "chapters={CHAPTERS}", prop("autoPlay", autoPlay, true), 'className="w-full max-w-5xl"']) }),
});
