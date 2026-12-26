import { css, gapOf, meanGap, PATCHES, RESIDUE, responseOf, shownAs } from "./color";
import { PAGE } from "./content";

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const SIZE = 92;
const STEP = 100;
const place = (i: number) => [(i % 6) * STEP + SIZE / 2, Math.floor(i / 6) * STEP + SIZE / 2] as const;
const number = (v: number) => v.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const LAYERS = [
  { layer: 0, tone: "stroke-(--sr-bad)" },
  { layer: 1, tone: "stroke-(--sr-good)" },
  { layer: 2, tone: "stroke-(--sr-series-1)" },
] as const;

/** The test chart under the sensor. Everything derives from the progress: the same scroll gives the same image. */
export function Bench({ progress }: { progress: number }) {
  const at = progress * 4;
  const down = ease(clamp(at * 1.6));
  const reading = clamp((at - 1) * 1.05);
  const fix = ease(clamp((at - 2.1) / 0.8)) * RESIDUE;
  const away = ease(clamp((at - 2) * 3));
  // The sensor stops on each square: the trip between two takes only a third of the time.
  const spot = reading * (PATCHES.length - 1);
  const [from, to] = [place(Math.floor(spot)), place(Math.min(PATCHES.length - 1, Math.floor(spot) + 1))];
  const slide = ease(clamp(((spot % 1) - 0.65) / 0.35));
  const [x, y] = [from[0] + (to[0] - from[0]) * slide, from[1] + (to[1] - from[1]) * slide];
  return (
    <div className="grid h-full content-start gap-8 px-6 pt-24 pe-12 sm:px-10 lg:grid-cols-[minmax(16rem,1fr)_minmax(0,2.1fr)] lg:content-center lg:pt-0">
      <div className="flex items-end gap-8 lg:mb-52 lg:flex-col lg:items-start">
        <p className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">
          {PAGE.gap}
          <span className="block text-(length:--sr-text-3xl)/[var(--sr-display-leading)] font-medium tracking-tight text-(--sr-ink) tabular-nums">{reading > 0 ? number(meanGap(fix)) : "—"}</span>
        </p>
        <svg viewBox="-2 -2 104 104" className="w-24 overflow-visible lg:w-40" style={{ opacity: clamp((at - 1.7) * 3) }}>
          <path d="M0 0V100H100" className="fill-none stroke-(--sr-rule-strong)" vectorEffect="non-scaling-stroke" />
          <path d="M0 100L100 0" className="fill-none stroke-(--sr-edge)" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
          {LAYERS.map(({ layer, tone }) => (
            <polyline key={layer} points={Array.from({ length: 21 }, (_, i) => `${i * 5},${(1 - responseOf(i / 20, layer, fix)) * 100}`).join(" ")} className={`fill-none ${tone}`} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
      </div>
      <svg viewBox="-4 -4 600 400" className="w-full overflow-visible lg:max-h-[74dvh]">
        {PATCHES.map((color, i) => {
          const [cx, cy] = place(i);
          const seen = shownAs(color, fix);
          const read = spot >= i && reading > 0;
          const light = color[0] * 0.3 + color[1] * 0.6 + color[2] * 0.1 > 0.52;
          return (
            <g key={i} transform={`translate(${cx - SIZE / 2} ${cy - SIZE / 2})`}>
              <rect width={SIZE} height={SIZE} rx="6" fill={css(seen)} />
              <path d={`M6 0H${SIZE - 6}Q${SIZE} 0 ${SIZE} 6V${SIZE / 2}H0V6Q0 0 6 0Z`} fill={css(color)} />
              {read && <text x={SIZE - 9} y={SIZE - 10} textAnchor="end" className="text-[13px] tabular-nums" fill={light ? "var(--sr-veil)" : "var(--sr-on-veil)"}>{number(gapOf(color, seen))}</text>}
            </g>
          );
        })}
        <g transform={`translate(${x} ${y - (1 - down) * 420 - away * 520})`} style={{ opacity: 1 - away }}>
          <path d="M0 -58V-700" className="fill-none stroke-(--sr-ink)" strokeWidth="5" />
          <circle r="58" className="fill-(--sr-paper) stroke-(--sr-ink)" strokeWidth="2" />
          <circle r="40" className="fill-none stroke-(--sr-rule-strong)" strokeWidth="2" />
          <circle r="7" className="fill-(--sr-ink)" />
        </g>
      </svg>
    </div>
  );
}
