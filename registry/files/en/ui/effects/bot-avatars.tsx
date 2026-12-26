"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { concerns, inertZone } from "@/lib/sillage/inert-zone";

export type BotMood = "calm" | "listening" | "thinking" | "speaking" | "glad" | "puzzled" | "asleep";
export type BotShape = "pebble" | "dome" | "clover" | "nut" | "sun";
export type BotTone = "ember" | "amber" | "day" | "ice";

export interface Bot {
  id: string;
  /** The name gives the robot its face: same name, same face, everywhere. */
  name: string;
  /** Mood shown. `calm` by default. */
  mood?: BotMood;
  /** Forces the shape instead of deducing it from the name. */
  shape?: BotShape;
  /** Forces the color instead of deducing it from the name. */
  tone?: BotTone;
}

export interface BotAvatarsProps extends Omit<ComponentProps<"ul">, "children" | "onChange"> {
  /** The robots of the row, in order. */
  bots: readonly Bot[];
  /**
   * Size of an avatar, in pixels.
   * @default 72
   */
  size?: number;
  /**
   * Writes the name and the mood under each avatar. Otherwise, they are still read by screen readers.
   * @default false
   */
  showNames?: boolean;
  /** Avatar chosen. */
  value?: string;
  /** Makes each avatar clickable. */
  onChange?: (id: string) => void;
  /** Words for the moods. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS: Record<BotMood, string> = {
  calm: "Available",
  listening: "Listening",
  thinking: "Thinking",
  speaking: "Responding",
  glad: "Done",
  puzzled: "Stuck",
  asleep: "Asleep",
};

const SHAPES: readonly BotShape[] = ["pebble", "dome", "clover", "nut", "sun"];
const TONES: readonly BotTone[] = ["amber", "ice", "ember", "day"];

interface Traits {
  shape: BotShape;
  tone: BotTone;
  /** Gap between the eyes, width and height of an eye, in a square of 100. */
  gap: number;
  width: number;
  height: number;
  /** Offset of the blinking rhythm, from 0 to 1. */
  beat: number;
}

/** From the name to the face: always the same, without storing anything. */
export function traitsOf(name: string): Traits {
  let hash = 2166136261;
  for (const char of name.trim().toLowerCase()) hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 16777619) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507) >>> 0;
  hash = (hash ^ (hash >>> 13)) >>> 0;
  const part = (shift: number, count: number) => (hash >>> shift) % count;
  return {
    shape: SHAPES[part(0, SHAPES.length)] ?? "pebble",
    tone: TONES[part(5, TONES.length)] ?? "amber",
    gap: 22 + part(9, 9),
    width: 8.5 + part(13, 5) * 0.8,
    height: 18 + part(17, 8),
    beat: part(21, 97) / 97,
  };
}

/** Outlines drawn point by point from their polar equation. */
function silhouette(shape: BotShape): string {
  if (shape === "dome") return "M8 82V49C8 25.8 26.8 7 50 7s42 18.8 42 42v33c0 5.5-4.5 10-10 10H18c-5.5 0-10-4.5-10-10Z";
  const radius = (a: number) => {
    if (shape === "pebble") return 43.5 / Math.pow(Math.abs(Math.cos(a)) ** 2.7 + Math.abs(Math.sin(a)) ** 2.7, 1 / 2.7);
    if (shape === "clover") return 41 + 5.2 * Math.cos(4 * a);
    if (shape === "nut") return 42.5 + 2.6 * Math.cos(6 * a);
    return 42.5 + 2.8 * Math.cos(11 * a);
  };
  const points = Array.from({ length: 132 }, (_, i) => {
    const a = (i / 132) * Math.PI * 2;
    return `${(50 + radius(a) * Math.cos(a)).toFixed(1)} ${(50 + radius(a) * Math.sin(a)).toFixed(1)}`;
  });
  return `M${points.join("L")}Z`;
}

interface EyePose {
  /** Width and height, as a proportion of the eye at rest. */
  w: number;
  h: number;
  /** Lower eyelid raised, from 0 to 1: the eye smiles. */
  smile?: number;
}
interface Face {
  left: EyePose;
  right: EyePose;
  /** Gaze specific to the mood: it adds to the one that follows the pointer. */
  x?: number;
  y?: number;
  /** Share of the gaze left to the pointer, from 0 to 1. */
  follow: number;
  tilt?: number;
}
const both = (pose: EyePose) => ({ left: pose, right: pose });
const FACES: Record<BotMood, Face> = {
  calm: { ...both({ w: 1, h: 1 }), follow: 1 },
  listening: { ...both({ w: 1.18, h: 1.16 }), follow: 1 },
  thinking: { left: { w: 1, h: 0.62 }, right: { w: 1, h: 0.86 }, x: 0.55, y: -0.95, follow: 0.12 },
  speaking: { ...both({ w: 1, h: 0.86, smile: 0.12 }), follow: 0.8 },
  glad: { ...both({ w: 1.42, h: 0.86, smile: 1 }), y: -0.15, follow: 0.35 },
  puzzled: { left: { w: 1.25, h: 1.1 }, right: { w: 0.95, h: 0.5 }, follow: 0.5, tilt: -9 },
  asleep: { ...both({ w: 1.25, h: 0.13 }), y: 0.5, follow: 0 },
};

const EASE = "transform var(--sr-dur-base) var(--sr-ease-settle)";
const NEAR = 1.15;

/** Faces for agents: their eyes follow the pointer, blink, and their expression changes with their state. */
export function BotAvatars({ bots, size = 72, showNames = false, value, onChange, labels, className = "", ref, ...rest }: BotAvatarsProps) {
  const host = useRef<HTMLUListElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLUListElement, []);
  const reduced = useReducedMotion(host);
  const [near, setNear] = useState<string | null>(null);
  const [poked, setPoked] = useState<string | null>(null);

  // A single listener for the whole group; each face calculates its own direction, once per frame at most.
  useEffect(() => {
    const el = host.current;
    if (!el || reduced) return;
    let frame = 0;
    let visible = false;
    let last: { x: number; y: number } | null = null;
    const faces = () => [...el.querySelectorAll<SVGSVGElement>("[data-bot]")];
    const aim = () => {
      frame = 0;
      if (!last || !visible) return;
      const boxes = faces().map((svg) => ({ svg, box: svg.getBoundingClientRect() }));
      let closest: string | null = null;
      for (const { svg, box } of boxes) {
        const dx = last.x - (box.left + box.width / 2);
        const dy = last.y - (box.top + box.height / 2);
        const far = Math.hypot(dx, dy);
        // The gaze saturates: beyond three widths, it is fully turned.
        const turn = far === 0 ? 0 : Math.min(1, far / (box.width * 1.6)) / far;
        svg.style.setProperty("--look-x", (dx * turn).toFixed(3));
        svg.style.setProperty("--look-y", (dy * turn).toFixed(3));
        if (far < box.width * NEAR * 0.5) closest = svg.dataset.bot ?? null;
      }
      setNear(closest);
    };
    const move = (event: PointerEvent) => {
      // A gesture played in another inert zone is not the person's own.
      if (inertZone(event.target) && !concerns(event, el)) return;
      last = { x: event.clientX, y: event.clientY };
      if (!frame && visible) frame = requestAnimationFrame(aim);
    };
    const away = () => {
      last = null;
      setNear(null);
      for (const svg of faces()) {
        svg.style.setProperty("--look-x", "0");
        svg.style.setProperty("--look-y", "0");
      }
    };
    const seen = new IntersectionObserver((entries) => {
      visible = entries.at(-1)?.isIntersecting ?? false;
    });
    seen.observe(el);
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", away);

    // Blinks: never all together, never at a fixed interval, never off screen.
    const timer = setInterval(() => {
      if (!visible || document.hidden) return;
      for (const svg of faces()) {
        if (Math.random() > 0.2 || svg.dataset.mood === "asleep") continue;
        svg.querySelector("[data-blink]")?.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(0.06)", offset: 0.4 }, { transform: "scaleY(1)" }], { duration: 170, easing: "ease-in-out" });
      }
    }, 700);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(timer);
      seen.disconnect();
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", away);
    };
  }, [reduced]);

  useEffect(() => {
    if (!poked) return;
    const timer = setTimeout(() => setPoked(null), 900);
    return () => clearTimeout(timer);
  }, [poked]);

  return (
    <ul {...rest} ref={host} className={`flex flex-wrap justify-center gap-5 ${className}`}>
      {bots.map((bot) => {
        const mood = bot.mood ?? "calm";
        const says = labels?.[mood] ?? LABELS[mood];
        // Approached, an available robot looks up; touched, it smiles.
        const shown = poked === bot.id ? "glad" : near === bot.id && mood === "calm" ? "listening" : mood;
        const face = <Head bot={bot} mood={shown} size={size} />;
        const caption = (
          <span className={showNames ? "mt-3 block text-center text-(length:--sr-text-sm)/[1.45]" : "sr-only"}>
            <span className="block font-medium text-(--sr-ink)">{bot.name}</span>
            <span className="block text-(--sr-ink-2)">{says}</span>
          </span>
        );
        return (
          <li key={bot.id}>
            {onChange ? (
              <button
                type="button"
                aria-pressed={value === undefined ? undefined : value === bot.id}
                onClick={() => {
                  setPoked(bot.id);
                  onChange(bot.id);
                }}
                className="block rounded-(--sr-radius-panel) outline-(--sr-mark) outline-offset-6 transition-opacity duration-(--sr-dur-quick) focus-visible:outline-2 aria-[pressed=false]:opacity-55 aria-[pressed=false]:hover:opacity-100"
              >
                {face}
                {caption}
              </button>
            ) : (
              <span className="block" onPointerDown={() => setPoked(bot.id)}>
                {face}
                {caption}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Head({ bot, mood, size }: { bot: Bot; mood: BotMood; size: number }) {
  const traits = traitsOf(bot.name);
  const { gap, width, height } = traits;
  const face = FACES[mood];
  const skin = `var(--sr-${bot.tone ?? traits.tone})`;
  const look = `translate(calc((var(--look-x, 0) * ${face.follow} + ${face.x ?? 0}) * 8px), calc((var(--look-y, 0) * ${face.follow} + ${face.y ?? 0}) * 8px))`;
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      data-bot={bot.id}
      data-mood={mood}
      aria-hidden="true"
      className="mx-auto block overflow-visible"
      style={{ transform: `rotate(${face.tilt ?? 0}deg)`, transition: EASE }}
    >
      <path d={silhouette(bot.shape ?? traits.shape)} fill={skin} />
      <g style={{ transform: look, transition: "transform 140ms var(--sr-ease-exit)" }}>
        <g data-blink="" style={{ transformOrigin: "50px 47px" }}>
          <Eye x={50 - gap / 2} pose={face.left} width={width} height={height} skin={skin} />
          <Eye x={50 + gap / 2} pose={face.right} width={width} height={height} skin={skin} />
        </g>
      </g>
    </svg>
  );
}

function Eye({ x, pose, width, height, skin }: { x: number; pose: EyePose; width: number; height: number; skin: string }) {
  const smile = pose.smile ?? 0;
  const half = height / 2;
  return (
    <g style={{ transform: `translate(${x}px, 47px)` }}>
      <rect x={-width / 2} y={-half} width={width} height={height} rx={width / 2} fill="var(--sr-paper)" style={{ transform: `scale(${pose.w}, ${pose.h})`, transition: EASE }} />
      {/* The cheek, in the color of the face: as it rises, it leaves only an arc of the eye. */}
      <ellipse
        rx={width * 1.05}
        ry={height * 0.52}
        fill={skin}
        style={{ transform: `translate(0, ${height * (1.25 - smile * 0.88)}px)`, opacity: smile > 0 ? 1 : 0, transition: EASE }}
      />
    </g>
  );
}
