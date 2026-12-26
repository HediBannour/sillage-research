"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface IndexedProject {
  id: string;
  title: string;
  /** The year, the trade or the place: a few words, at the end of the line. */
  meta?: string;
  href: string;
  /** The project image, framed in 4:3. */
  scene: ReactNode;
}

export interface ProjectIndexProps extends Omit<ComponentProps<"nav">, "children" | "aria-label"> {
  projects: readonly IndexedProject[];
  /** Name of the list, read by a screen reader. */
  label: string;
  /**
   * Width of the image, in pixels.
   * @default 320
   */
  size?: number;
  className?: string;
}

/** A list of names. The project image follows the hand, and slides to the next one like a film strip. */
export function ProjectIndex({ projects, label, size = 320, className = "", style, ref, ...rest }: ProjectIndexProps) {
  const root = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const reduced = useReducedMotion(root);
  const [on, setOn] = useState(false);
  /** The last project approached: the image fades out on it, it does not go back to the first. */
  const [row, setRow] = useState(0);
  const at = useRef({ x: 0, y: 0, goalX: 0, goalY: 0, last: 0, loop: 0 });

  useEffect(() => {
    const state = at.current;
    return () => {
      cancelAnimationFrame(state.loop);
      state.loop = 0;
    };
  }, []);

  const aim = (x: number, y: number, jump: boolean) => {
    const [el, box] = [frame.current, root.current?.getBoundingClientRect()];
    if (!el || !box) return;
    const state = at.current;
    // The image stays within the width of the list: at the edge, it stops and the hand goes on.
    state.goalX = Math.max(0, Math.min(box.width - el.offsetWidth, x));
    state.goalY = y - el.offsetHeight / 2;
    if (jump) [state.x, state.y] = [state.goalX, state.goalY];
    if (state.loop) return;
    state.last = 0;
    const step = (now: number) => {
      const ease = reduced ? 1 : 1 - Math.exp(-(state.last ? Math.min(now - state.last, 50) : 16) / 110);
      state.last = now;
      const [dx, dy] = [state.goalX - state.x, state.goalY - state.y];
      state.x += dx * ease;
      state.y += dy * ease;
      const still = Math.abs(dx) + Math.abs(dy) < 0.3;
      el.style.translate = `${state.x.toFixed(1)}px ${state.y.toFixed(1)}px`;
      // It leans toward the side it is pulled to, then straightens up.
      el.style.rotate = still ? "0deg" : `${Math.max(-7, Math.min(7, dx * 0.05)).toFixed(2)}deg`;
      state.loop = still ? 0 : requestAnimationFrame(step);
    };
    state.loop = requestAnimationFrame(step);
  };
  const follow = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const box = root.current?.getBoundingClientRect();
    if (box) aim(event.clientX - box.left + 28, event.clientY - box.top, !on);
  };
  const reach = (link: HTMLElement, i: number) => {
    const [box, line] = [root.current?.getBoundingClientRect(), link.getBoundingClientRect()];
    if (!box) return;
    aim(box.width * 0.52, line.top + line.height / 2 - box.top, !on);
    setRow(i);
    setOn(true);
  };
  return (
    <nav {...rest} ref={root} aria-label={label} onPointerLeave={() => setOn(false)} className={`[:where(&)]:relative [:where(&)]:w-full text-(--sr-ink) @container ${className}`} style={{ "--size": `${size}px`, ...style } as CSSProperties}>
      <ul className="border-b border-(--sr-rule)">
        {projects.map((project, i) => (
          <li key={project.id} className="border-t border-(--sr-rule)">
            <a
              href={project.href}
              onPointerMove={(event) => {
                follow(event);
                if (event.pointerType !== "mouse" || (on && row === i)) return;
                setRow(i);
                setOn(true);
              }}
              onFocus={(event) => event.currentTarget.matches(":focus-visible") && reach(event.currentTarget, i)}
              onBlur={() => setOn(false)}
              className={`flex min-h-16 items-center gap-4 py-3 outline-(--sr-mark) -outline-offset-2 transition-colors duration-(--sr-dur-base) focus-visible:outline-2 ${on && row !== i ? "text-(--sr-ink-3)" : ""}`}
            >
              <span className={`min-w-0 flex-1 text-[clamp(1.5rem,6.4cqw,3.75rem)] leading-[1.05] font-medium tracking-tight text-balance transition-[translate] duration-(--sr-dur-slow) ease-(--sr-ease-enter) ${on && row === i ? "translate-x-(--sr-shift-3) rtl:-translate-x-(--sr-shift-3)" : ""}`}>{project.title}</span>
              {project.meta && <bdi className="shrink-0 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) tabular-nums">{project.meta}</bdi>}
              {/* On touch, nothing hovers: the image is in the line. */}
              <span aria-hidden="true" className="hidden aspect-4/3 w-20 shrink-0 overflow-hidden rounded-(--sr-radius-control) bg-(--sr-card) pointer-coarse:block">{project.scene}</span>
            </a>
          </li>
        ))}
      </ul>
      <div ref={frame} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 z-10 w-[min(var(--size),42cqw)] pointer-coarse:hidden">
        <div className={`relative aspect-4/3 overflow-hidden rounded-(--sr-radius-panel) bg-(--sr-card) shadow-(--sr-float) [transition:opacity_var(--sr-dur-base),scale_var(--sr-dur-slow)_var(--sr-ease-enter)] ${on ? "" : "scale-90 opacity-0"}`}>
          <div className="h-full transition-[translate] duration-(--sr-dur-slow) ease-(--sr-ease-move)" style={{ translate: `0 ${row * -100}%` }}>
            {projects.map((project) => <div key={project.id} className="size-full overflow-hidden">{project.scene}</div>)}
          </div>
        </div>
      </div>
    </nav>
  );
}
