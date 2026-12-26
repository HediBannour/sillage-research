"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type CSSProperties, type FocusEvent, type ReactNode } from "react";
import { usePassage } from "@/hooks/sillage/use-passage";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { scrollPort } from "@/lib/sillage/scroll-port";

export interface SidewaysPanel {
  id: string;
  title: string;
  text?: string;
  /** L'image ou la scène du panneau. Elle glisse un peu moins vite que lui. */
  scene: ReactNode;
}

export interface SidewaysTrackProps extends Omit<ComponentProps<"section">, "title"> {
  /** Titre de la section, premier élément de la rangée. */
  title: string;
  /** Une phrase sous le titre. */
  text?: string;
  /** Quatre à dix panneaux, dans l'ordre de lecture. */
  panels: readonly SidewaysPanel[];
  className?: string;
}

/** Défiler vers le bas fait avancer une rangée de côté, au même pas que le doigt. */
export function SidewaysTrack({ title, text, panels, className = "", style, ref, ...rest }: SidewaysTrackProps) {
  const track = useRef<HTMLElement>(null);
  const row = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => track.current as HTMLElement, []);
  const reduced = useReducedMotion(track);
  /** Ce que la rangée doit parcourir, en pixels. */
  const [run, setRun] = useState<number | null>(null);

  useEffect(() => {
    const el = row.current;
    const frame = el?.parentElement;
    if (!el || !frame || reduced) return;
    const measure = () => setRun(Math.max(0, el.scrollWidth - frame.clientWidth));
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [reduced, panels.length]);
  usePassage(track, ({ hold }, el) => el.style.setProperty("--at", String(hold)));

  /** Au clavier, l'élément atteint peut être hors du cadre : la page défile jusqu'à lui. */
  const follow = (event: FocusEvent) => {
    const el = track.current;
    const frame = row.current?.parentElement;
    if (!el || !frame || reduced || !run) return;
    // Le navigateur a pu faire défiler le cadre lui-même : il n'a rien à y faire.
    frame.scrollTo({ left: 0, behavior: "instant" });
    const [one, box] = [event.target.getBoundingClientRect(), frame.getBoundingClientRect()];
    if (one.left >= box.left && one.right <= box.right) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const by = one.left + one.width / 2 - (box.left + box.width / 2);
    const port = scrollPort(el);
    // Jamais au-delà des deux bouts : la section se détacherait du cadre.
    const passed = (port?.getBoundingClientRect().top ?? 0) - el.getBoundingClientRect().top;
    (port ?? window).scrollBy({ top: Math.max(0, Math.min(run, passed + (rtl ? -by : by))) - passed, behavior: "instant" });
  };

  const list = (
    <>
      <div className="grid w-[min(26rem,78cqw)] shrink-0 snap-center content-center pe-6">
        <h2 className="text-(length:--sr-text-3xl)/[var(--sr-display-leading)] font-medium tracking-tight text-balance">{title}</h2>
        {text && <p className="mt-4 text-(--sr-ink-2)">{text}</p>}
      </div>
      <ul className="grid grid-flow-col grid-rows-[minmax(0,1fr)_auto_auto] gap-x-4">
        {panels.map((panel, i) => (
          <li key={panel.id} className="row-span-3 grid w-[min(30rem,78cqw)] snap-center grid-rows-subgrid" style={{ "--i": i } as CSSProperties}>
            <div className="relative min-h-0 overflow-hidden rounded-(--sr-radius-panel) bg-(--sr-card)">
              <div className="absolute inset-y-0 -inset-x-[12%] [translate:calc((var(--at,0)*var(--count)_-_var(--i)_-_0.5)*1.4%)_0] rtl:[translate:calc((var(--at,0)*var(--count)_-_var(--i)_-_0.5)*-1.4%)_0]">{panel.scene}</div>
            </div>
            <h3 className="mt-4 font-medium">{panel.title}</h3>
            {panel.text && <p className="mt-1 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{panel.text}</p>}
          </li>
        ))}
      </ul>
    </>
  );
  const vars = { "--count": panels.length } as CSSProperties;
  if (reduced)
    return (
      <section {...rest} ref={track} className={`[:where(&)]:relative [:where(&)]:w-full text-(--sr-ink) ${className}`} style={{ ...vars, ...style }}>
        <div tabIndex={0} role="group" aria-label={title} className="flex h-[min(38rem,86svh)] snap-x overflow-x-auto p-6 [container-type:inline-size] -outline-offset-2 sm:p-10">{list}</div>
      </section>
    );
  return (
    // Un pixel vers le bas vaut un pixel de côté : la main garde son allure.
    <section {...rest} ref={track} onFocus={follow} className={`[:where(&)]:relative [:where(&)]:w-full text-(--sr-ink) ${className}`} style={{ ...vars, height: `calc(var(--story-view, 100svh) + ${run === null ? `${panels.length * 26}rem` : `${run}px`})`, ...style }}>
      <div className="sticky top-0 flex flex-col overflow-hidden [container-type:inline-size]" style={{ height: "var(--story-view, 100dvh)" }}>
        <div ref={row} className="flex min-h-0 w-max flex-1 p-6 pb-10 will-change-transform [translate:calc(var(--at,0)*var(--run)*-1px)_0] sm:p-10 sm:pb-14 rtl:[translate:calc(var(--at,0)*var(--run)*1px)_0]" style={{ "--run": run ?? 0 } as CSSProperties}>
          {list}
        </div>
        <span aria-hidden="true" className="absolute inset-x-6 bottom-5 h-px bg-(--sr-rule-strong) sm:inset-x-10 sm:bottom-7">
          <span className="block h-full origin-left bg-(--sr-ink) [scale:var(--at,0)_1] rtl:origin-right" />
        </span>
      </div>
    </section>
  );
}
