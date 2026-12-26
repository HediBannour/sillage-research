"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";

export interface WallTile {
  id: string;
  title: string;
  href: string;
  /** A poster, a screen, a photo. */
  scene: ReactNode;
}

export interface ReelWallProps extends Omit<ComponentProps<"section">, "children" | "aria-label"> {
  /** Eight to twenty pieces, laid out column by column. */
  tiles: readonly WallTile[];
  /** Name of the wall, read by a screen reader. */
  label: string;
  /**
   * Number of columns.
   * @default 5
   */
  columns?: number;
  /**
   * Seconds for a column to go around once.
   * @default 48
   */
  seconds?: number;
  /**
   * Tilt of the wall. 0: flat, facing you.
   * @default 1
   */
  lean?: number;
  /**
   * Proportions of a thumbnail: width divided by height.
   * @default 0.75
   */
  ratio?: number;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = { pause: "Stop the wall", play: "Let the wall scroll" };

/** A wall of work, seen at an angle, scrolling slowly. The piece you approach stands out, and everything stops for it. */
export function ReelWall({ tiles, label, columns: wanted = 5, seconds = 48, lean = 1, ratio = 0.75, labels, className = "", style, ref, ...rest }: ReelWallProps) {
  const words = { ...LABELS, ...labels };
  // Never an empty column, even with three pieces.
  const columns = Math.max(1, Math.min(wanted, tiles.length));
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const [stopped, setStopped] = useState(false);
  /** The piece reached by keyboard. */
  const [held, setHeld] = useState<string | null>(null);
  const lanes = Array.from({ length: columns }, (_, lane) => tiles.filter((_, i) => i % columns === lane));
  // A column that is too short would show its end: a round has at least four thumbnails, repeated if need be.
  const rounds = lanes.map((own) => (own.length ? Math.ceil(4 / own.length) : 0));
  const shortest = Math.min(...lanes.map((own, i) => own.length * (rounds[i] ?? 0)));
  /** How many thumbnails lie between the top of a column and the middle of the wall. */
  const [reach, setReach] = useState(2);
  useEffect(() => {
    const track = root.current?.querySelector("ul");
    const wall = track?.parentElement;
    if (!track || !wall) return;
    const observer = new ResizeObserver(() => setReach(wall.offsetHeight / 2 / (track.offsetHeight / Math.max(1, track.children.length))));
    observer.observe(wall);
    return () => observer.disconnect();
  }, [columns, ratio, tiles.length]);
  // Each piece exists in several copies. The real one is the copy its column can bring to the middle: near the top, the one in the second half.
  const realTurn = (lane: number, i: number) => (i + 0.5 <= reach ? (rounds[lane] ?? 0) : 0);

  /** With the keyboard, the wall goes and gets the piece: its column moves until it is in the middle. */
  const bring = (id: string, lane: number, link: HTMLElement) => {
    const track = link.closest("ul");
    const run = track?.getAnimations()[0];
    const own = lanes[lane] ?? [];
    const half = (track?.offsetHeight ?? 0) / 2;
    const round = half / (rounds[lane] || 1);
    const view = track?.parentElement?.offsetHeight ?? 0;
    setHeld(id);
    if (!run || !half) return;
    const middle = ((own.findIndex((t) => t.id === id) + 0.5) / own.length) * round - view / 2;
    const share = (((middle / half) % 1) + 1) % 1;
    // An animation's time also counts its offset start; one more round, and it is never negative.
    run.currentTime = ((lane % 2 ? 1 - share : share) + 1) * seconds * 1000 + Number(run.effect?.getTiming().delay ?? 0);
  };
  // The wall also slides sideways, enough for a column at the edge to enter the frame.
  const lane = held === null ? -1 : tiles.findIndex((t) => t.id === held) % columns;
  const pan = lane < 0 ? 0 : (((lane + 0.5) / columns) * 100 - 50) * 0.7;
  return (
    <section
      {...rest}
      ref={root}
      aria-label={label}
      data-stopped={stopped || held !== null}
      className={`group/wall [:where(&)]:relative [:where(&)]:h-[36rem] [:where(&)]:w-full isolate overflow-clip text-(--sr-ink) [container-type:size] ${className}`}
      style={{ "--lean": lean, "--lanes": columns, ...style } as CSSProperties}
    >
      <style href="sr-reel-wall" precedence="default">{`@keyframes sr-reel-wall{to{translate:0 -50%}}`}</style>
      <div className="absolute inset-0 [perspective:1400px]">
        {/* The wall overflows the frame on every side: you never see its end. */}
        <div className="absolute top-1/2 left-1/2 grid h-[240cqh] w-[max(150cqw,var(--reach))] -translate-1/2 gap-x-4 transition-[transform] duration-(--sr-dur-scene) ease-(--sr-ease-move) [grid-template-columns:repeat(var(--lanes),minmax(0,1fr))] [transform-style:preserve-3d] [transform:rotateX(calc(34deg*var(--lean)))_rotateZ(calc(-24deg*var(--lean)))_skewX(calc(6deg*var(--lean)))_translateX(calc(var(--pan)*-1%))] rtl:[transform:rotateX(calc(34deg*var(--lean)))_rotateZ(calc(24deg*var(--lean)))_skewX(calc(-6deg*var(--lean)))_translateX(calc(var(--pan)*1%))]" style={{ "--pan": pan, "--reach": `${Math.ceil((columns * ratio * 240) / Math.max(1, shortest))}cqh` } as CSSProperties}>
          {lanes.map((own, lane) => (
            <div key={lane} className="min-h-0 [transform-style:preserve-3d]">
              <ul
                className="[transform-style:preserve-3d] [animation-play-state:var(--sr-loop)] group-hover/wall:[animation-play-state:paused] group-data-[stopped=true]/wall:[animation-play-state:paused]"
                style={{ animationName: "sr-reel-wall", animationDuration: `${seconds}s`, animationTimingFunction: "linear", animationIterationCount: "infinite", animationDirection: lane % 2 ? "reverse" : "normal", animationDelay: `${(-seconds * ((lane * 0.37) % 1)).toFixed(2)}s` }}
              >
                {/* The column holds the same thing twice: once the first half has passed, the second has taken its place. */}
                {Array.from({ length: (rounds[lane] ?? 0) * 2 }, (_, turn) =>
                  own.map((tile, i) => (
                    <li key={`${turn}${tile.id}`} aria-hidden={turn !== realTurn(lane, i) || undefined} className="pb-4 [transform-style:preserve-3d]">
                      <a
                        href={tile.href}
                        tabIndex={turn === realTurn(lane, i) ? undefined : -1}
                        onFocus={(event) => event.currentTarget.matches(":focus-visible") && bring(tile.id, lane, event.currentTarget)}
                        onBlur={() => setHeld(null)}
                        data-held={turn === realTurn(lane, i) && held === tile.id}
                        style={{ aspectRatio: ratio }}
                        className="group/tile relative block overflow-hidden rounded-(--sr-radius-panel) bg-(--sr-card) outline-(--sr-mark) outline-offset-4 transition-[transform,opacity,box-shadow] duration-(--sr-dur-slow) ease-(--sr-ease-enter) group-hover/wall:opacity-55 hover:[transform:translateZ(70px)] hover:opacity-100! hover:shadow-(--sr-float) data-[held=true]:[transform:translateZ(70px)] data-[held=true]:outline-2 data-[on]:[transform:translateZ(70px)] data-[on]:opacity-100!"
                      >
                        <span aria-hidden="true" className="absolute inset-0 block">{tile.scene}</span>
                        <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-(--sr-veil) to-transparent px-4 pt-10 pb-3 font-medium text-(--sr-on-veil) opacity-0 transition-opacity duration-(--sr-dur-base) group-hover/tile:opacity-100 group-data-[held=true]/tile:opacity-100">{tile.title}</span>
                      </a>
                    </li>
                  )),
                )}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <button type="button" aria-label={stopped ? words.play : words.pause} onClick={() => setStopped(!stopped)} className="absolute end-4 bottom-4 z-10 grid size-11 place-items-center rounded-(--sr-radius-control) border border-(--sr-rule-strong) bg-(--sr-paper) outline-(--sr-mark) outline-offset-2 hover:border-(--sr-edge) focus-visible:outline-2 motion-reduce:hidden">
        <svg viewBox="0 0 16 16" className="size-4 rtl:-scale-x-100" fill="currentColor" aria-hidden="true"><path d={stopped ? "M5 3.2v9.6L12.6 8z" : "M4.5 3.5h2.4v9H4.5zM9.1 3.5h2.4v9H9.1z"} /></svg>
      </button>
    </section>
  );
}
