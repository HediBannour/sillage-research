import { useId } from "react";
import { BeforeAfter } from "@/components/sillage/interactions/before-after";
import { css, fromHsl, shownAs, type Rgb } from "./color";
import { PAGE } from "./content";

/** Une nature morte dessinée. Chaque teinte passe par `paint` : c'est là que l'écran la déforme, ou pas. */
function StillLife({ fix }: { fix: number }) {
  const id = useId();
  const paint = (color: Rgb) => css(shownAs(color, fix));
  const hsl = (h: number, s: number, l: number) => paint(fromHsl(h, s, l));
  const fruit = (cx: number, cy: number, r: number, hue: number) => (
    <g key={cx}>
      <ellipse cx={cx + r * 0.35} cy={cy + r * 0.93} rx={r * 1.25} ry={r * 0.2} fill={hsl(22, 0.4, 0.2)} opacity="0.55" />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id}-${hue})`} />
      <path d={`M${cx - 3} ${cy - r * 0.9}q4 -16 16 -20`} fill="none" stroke={hsl(28, 0.4, 0.2)} strokeWidth="5" strokeLinecap="round" />
    </g>
  );
  return (
    <svg viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" className="block size-full" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={hsl(40, 0.42, 0.86)} />
          <stop offset="1" stopColor={hsl(32, 0.26, 0.58)} />
        </linearGradient>
        <linearGradient id={`${id}-table`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={hsl(20, 0.46, 0.42)} />
          <stop offset="1" stopColor={hsl(16, 0.5, 0.24)} />
        </linearGradient>
        <linearGradient id={`${id}-vase`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={hsl(196, 0.36, 0.62)} />
          <stop offset="0.45" stopColor={hsl(204, 0.44, 0.4)} />
          <stop offset="1" stopColor={hsl(212, 0.5, 0.18)} />
        </linearGradient>
        {[24, 44, 8].map((hue) => (
          <radialGradient key={hue} id={`${id}-${hue}`} cx="0.34" cy="0.3" r="0.8">
            <stop offset="0" stopColor={hsl(hue + 12, 0.94, 0.76)} />
            <stop offset="0.5" stopColor={hsl(hue, 0.84, 0.52)} />
            <stop offset="1" stopColor={hsl(hue - 8, 0.72, 0.24)} />
          </radialGradient>
        ))}
      </defs>
      <rect width="1200" height="640" fill={`url(#${id}-wall)`} />
      <path d="M0 0H430L250 430H0Z" fill={hsl(46, 0.7, 0.93)} opacity="0.55" />
      <rect y="430" width="1200" height="210" fill={`url(#${id}-table)`} />
      <ellipse cx="880" cy="548" rx="190" ry="24" fill={hsl(22, 0.4, 0.2)} opacity="0.5" />
      <path d="M770 190C770 176 890 176 890 190C890 250 946 296 946 396C946 500 900 548 830 548C760 548 714 500 714 396C714 296 770 250 770 190Z" fill={`url(#${id}-vase)`} />
      <ellipse cx="830" cy="190" rx="60" ry="11" fill={hsl(212, 0.5, 0.14)} />
      <path d="M826 190C800 110 838 60 822 -10M838 192C870 130 930 110 968 40M820 192C790 140 730 130 700 66" fill="none" stroke={hsl(96, 0.3, 0.26)} strokeWidth="6" strokeLinecap="round" />
      {[[704, 74, -34], [742, 124, 24], [964, 48, 40], [908, 110, -14], [824, 66, 8], [838, 122, 62]].map(([x = 0, y = 0, turn = 0]) => (
        <path key={x} transform={`translate(${x} ${y}) rotate(${turn})`} d="M0 0C24 -30 72 -28 96 0C72 26 24 26 0 0Z" fill={hsl(104, 0.34, 0.34)} />
      ))}
      {fruit(300, 470, 78, 24)}
      {fruit(566, 498, 66, 8)}
      {fruit(436, 506, 84, 44)}
    </svg>
  );
}

/** La preuve se déplace du doigt : même fichier, même instant, deux réglages. */
export function Proof() {
  return <BeforeAfter sides={PAGE.sides} before={<StillLife fix={0} />} after={<StillLife fix={1} />} className="**:[svg]:aspect-[1200/640]" />;
}
