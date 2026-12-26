import type { ReactNode } from "react";
import { ReelWall, type WallTile } from "@/sections/reel-wall";
import { defineDemo, prop, tag } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

// #region exemple
/** Une affiche : un fond, une seule idée. */
const Poster = ({ ground, children }: { ground: string; children: ReactNode }) => <svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" className="size-full" fill="none"><path d="M0 0h300v400H0z" fill={ground} />{children}</svg>;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const POSTERS: WallTile[] = [
  { id: "sun", title: "Solstice", href: "#solstice", scene: <Poster ground="#f4b23c"><circle cx="150" cy="210" r="112" fill="#d9391e" /><path d="M0 322h300v78H0z" fill="#26100c" /></Poster> },
  { id: "stairs", title: "Escalier B", href: "#escalier", scene: <Poster ground="#1b2a4a">{range(8).map((i) => <path key={i} d={`M${i * 38} ${400 - i * 46}V${352 - i * 46}h300v200H${i * 38}z`} fill={i % 2 ? "#f1ead9" : "#e3563a"} />)}</Poster> },
  { id: "eye", title: "Regarder longtemps", href: "#regarder", scene: <Poster ground="#efe7d6"><path d="M20 200C80 110 220 110 280 200 220 290 80 290 20 200z" fill="#17171c" /><circle cx="150" cy="200" r="58" fill="#3f8fc8" /><circle cx="150" cy="200" r="26" fill="#efe7d6" /></Poster> },
  { id: "lines", title: "Onze voix", href: "#onze-voix", scene: <Poster ground="#c8321f">{range(11).map((i) => <path key={i} d={`M${30 + i * 24} 40v${320 - Math.abs(5 - i) * 44}`} stroke="#ffe6cf" strokeWidth="11" strokeLinecap="round" />)}</Poster> },
  { id: "moon", title: "Marée de nuit", href: "#maree", scene: <Poster ground="#0c1722"><circle cx="196" cy="118" r="62" fill="#f3ead2" />{range(9).map((i) => <path key={i} d={`M0 ${232 + i * 20}q37-13 75 0t75 0 75 0 75 0`} stroke="#5fa5c9" strokeOpacity={1 - i * 0.09} strokeWidth="5" />)}</Poster> },
  { id: "blocks", title: "Cité-jardin", href: "#cite", scene: <Poster ground="#2f6b4f">{range(12).map((i) => <path key={i} d={`M${24 + (i % 3) * 88} ${30 + Math.floor(i / 3) * 90}h76v76h-${i % 2 ? 76 : 38}z`} fill={["#f2c14e", "#f6ead2", "#e4572e"][(i * 2) % 3]} />)}</Poster> },
  { id: "bird", title: "Retour des martinets", href: "#martinets", scene: <Poster ground="#8fc1dd">{([[150, 150, 1], [70, 260, 0.5], [230, 290, 0.62], [90, 80, 0.36]] as const).map(([x, y, s]) => <path key={x} transform={`translate(${x} ${y}) scale(${s})`} d="M-110-24C-60-34-24-20 0 10 24-20 60-34 110-24 60-16 30 6 0 46-30 6-60-16-110-24z" fill="#14181f" />)}</Poster> },
  { id: "square", title: "Un carré, deux fois", href: "#carre", scene: <Poster ground="#e9e2d3"><path d="M50 70h150v150H50z" fill="#17171c" /><path d="M100 180h150v150H100z" fill="#e3563a" style={{ mixBlendMode: "multiply" }} /></Poster> },
  { id: "arch", title: "Trois portes", href: "#portes", scene: <Poster ground="#d98a5b">{["#7a2f2a", "#c4513a", "#f3d9b1"].map((color, i) => <path key={color} d={`M${36 + i * 34} 400V${170 + i * 44}a${114 - i * 34} ${114 - i * 34} 0 0 1 ${228 - i * 68} 0v400z`} fill={color} />)}</Poster> },
  { id: "dots", title: "Foule", href: "#foule", scene: <Poster ground="#17171c">{range(88).map((i) => <circle key={i} cx={32 + (i % 8) * 34} cy={28 + Math.floor(i / 8) * 34} r={i === 43 ? 13 : 4 + ((i * 7) % 5)} fill={i === 43 ? "#ff5b24" : "#e9e2d3"} />)}</Poster> },
  { id: "leaf", title: "Herbier", href: "#herbier", scene: <Poster ground="#f0e9d8"><path d="M150 372V60" stroke="#234a38" strokeWidth="6" />{range(6).map((i) => <g key={i} fill="#2f6b4f"><path d={`M150 ${330 - i * 46}C100 ${322 - i * 46} 62 ${294 - i * 46} ${56 + i * 9} ${250 - i * 38}c52 2 86 26 ${94 - i * 9} ${80 - i * 8}z`} /><path d={`M150 ${330 - i * 46}c50-8 88-36 ${94 - i * 9}-${80 - i * 8}-52 2-86 26-${94 - i * 9} ${80 - i * 8}z`} /></g>)}</Poster> },
  { id: "wave", title: "Basse continue", href: "#basse", scene: <Poster ground="#5b2a63">{range(13).map((i) => <path key={i} d={`M-10 ${60 + i * 24}C70 ${60 + i * 24} 90 ${20 + i * 24 - (6 - Math.abs(6 - i)) * 13} 150 ${20 + i * 24 - (6 - Math.abs(6 - i)) * 13}S230 ${60 + i * 24} 310 ${60 + i * 24}`} stroke="#ffb14a" strokeWidth="6" />)}</Poster> },
];
// #endregion

export default defineDemo({
  fill: true,
  controls: {
    lean: { kind: "range", label: "Inclinaison", min: 0, max: 1.5, step: 0.05, value: 1 },
    columns: { kind: "range", label: "Colonnes", min: 3, max: 7, step: 1, value: 5 },
    seconds: { kind: "range", label: "Durée d’un tour", min: 16, max: 90, step: 2, value: 48, unit: "s" },
  },
  act: endless(async (hand) => {
    await hand.wait(6000);
  }, 200),
  render: ({ lean, columns, seconds }, mini) => <ReelWall label="Douze affiches" tiles={POSTERS} lean={lean} columns={columns} seconds={seconds} className={mini ? "h-full w-full" : "w-full"} />,
  usage: ({ lean, columns, seconds }) => ({ jsx: tag("ReelWall", ['label="Douze affiches"', "tiles={POSTERS}", prop("columns", columns, 5), prop("lean", lean, 1), prop("seconds", seconds, 48), 'className="w-full"']) }),
});
