import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import type { Answer, Arm, BenchCase } from "~/lib/bench";
import { FluidSegmentedControl } from "@/interactions/fluid-segmented-control";
import { FRENCH } from "~/lib/lang";
import { Marked } from "~/ui/code";

const PAGE_WIDTH = 1200;
const page = (text: string) => text.trim().replace(/^```\w*\s*/, "").replace(/```\s*$/, "");

/** La page écrite par le modèle, telle quelle, dans un cadre sans script ni accès au reste. */
function Sheet({ answer, title, scale, height }: { answer: Answer; title: string; scale: number; height: number }) {
  return (
    <iframe
      title={title}
      sandbox=""
      srcDoc={page(answer.text)}
      tabIndex={-1}
      scrolling="no"
      className="pointer-events-none absolute top-0 left-0 origin-top-left border-0 bg-white"
      style={{ width: PAGE_WIDTH, height: height / scale, scale: String(scale) }}
    />
  );
}

export type ProofView = Arm | "both";
const PLACE: Record<ProofView, number> = { without: 100, both: 50, with: 0 };

interface PageProofProps {
  run: Record<Arm, Answer>;
  view: ProofView;
  /** Appelé quand le trait est déplacé à la main : on regarde alors les deux versions. */
  onView: (view: ProofView) => void;
  /** Hauteur sur largeur. */
  ratio?: number;
}

/**
 * Deux réponses réelles superposées, séparées par un trait que l'on déplace.
 * Elles restent alignées : l'œil compare au même endroit.
 */
export function PageProof({ run, view, onView, ratio = 0.56 }: PageProofProps) {
  const [width, setWidth] = useState(0);
  const [place, setPlace] = useState(PLACE[view]);
  const [seen, setSeen] = useState(view);
  const [dragging, setDragging] = useState(false);
  const frame = useRef<HTMLDivElement | null>(null);
  // Un choix fait au-dessus remet le trait à sa place ; un glissement le laisse où il est.
  if (seen !== view) {
    setSeen(view);
    if (!dragging) setPlace(PLACE[view]);
  }

  const measure = (el: HTMLDivElement | null) => {
    frame.current = el;
    if (!el) return;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  };
  const move = (next: number) => {
    const at = Math.min(100, Math.max(0, next));
    setPlace(at);
    onView(at === 100 ? "without" : at === 0 ? "with" : "both");
  };
  const drag = (e: PointerEvent) => {
    const box = frame.current?.getBoundingClientRect();
    if (box) move(Math.round(((e.clientX - box.left) / box.width) * 1000) / 10);
  };
  const keys = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 25 : 5;
    const next = { ArrowLeft: place - step, ArrowRight: place + step, Home: 0, End: 100 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    move(next);
  };

  // Sur un petit écran, la page garde assez de hauteur pour montrer son premier écran.
  const height = Math.round(width * Math.max(ratio, width < 600 ? 0.8 : 0));
  const scale = width / PAGE_WIDTH;
  const score = (arm: Arm) => `${run[arm].verdicts.filter((v) => v.pass).length} sur ${run[arm].verdicts.length}`;
  return (
    <div className="wipe overflow-hidden rounded-panel border border-rule-strong bg-surface" data-dragging={dragging || undefined} style={{ "--at": `${place}%` } as CSSProperties}>
      <div className="flex justify-between gap-4 px-4 py-2 text-sm" dir="ltr">
        <p className={place === 0 ? "text-ink-3" : ""}><span className="font-medium">Sans skill</span> <span className="tabular-nums text-ink-2">{score("without")}</span></p>
        <p className={place === 100 ? "text-ink-3" : ""}><span className="font-medium">Avec skill</span> <span className="tabular-nums text-ink-2">{score("with")}</span></p>
      </div>
      <div ref={measure} dir="ltr" className="relative overflow-hidden border-t border-rule bg-white" style={{ height: height || undefined, aspectRatio: height ? undefined : 1 / ratio }}>
        {width > 0 && (
          <>
            <Sheet answer={run.without} title="Page obtenue sans le skill" scale={scale} height={height} />
            <div className="wipe-top absolute inset-0">
              <Sheet answer={run.with} title="Page obtenue avec le skill" scale={scale} height={height} />
            </div>
            <div className="wipe-line pointer-events-none absolute inset-0" aria-hidden="true">
              <span className="absolute inset-y-0 left-0 -ms-px w-0.5 bg-mark" />
            </div>
            <div
              role="slider"
              tabIndex={0}
              aria-label="Position du trait entre les deux versions"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(place)}
              aria-valuetext={place === 100 ? "Sans skill seul" : place === 0 ? "Avec skill seul" : `${Math.round(place)} % sans skill, le reste avec`}
              onKeyDown={keys}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragging(true);
                drag(e);
              }}
              onPointerMove={(e) => dragging && drag(e)}
              onPointerUp={() => setDragging(false)}
              onPointerCancel={() => setDragging(false)}
              className="group absolute inset-0 cursor-ew-resize touch-pan-y outline-none"
            >
              {/* Toute la page se saisit ; seule la poignée se déplace. */}
              <span className="wipe-line pointer-events-none absolute inset-0">
                <span className="absolute top-1/2 left-0 flex h-11 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-control bg-mark text-on-mark outline-offset-2 outline-mark group-focus-visible:outline-2">
                  <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 4.5 1.5 8 5 11.5M11 4.5 14.5 8 11 11.5" />
                  </svg>
                </span>
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function Verdict({ pass }: { pass: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className={`size-4 shrink-0 ${pass ? "text-good" : "text-bad"}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      {pass ? <path d="M3 8.5l3.2 3.2L13 4.8" /> : <path d="M4 4l8 8M12 4l-8 8" />}
    </svg>
  );
}

/** Critère par critère, le verdict du juge et la phrase sur laquelle il s'appuie. */
export function Ledger({ data, run, view, names, className = "" }: { data: BenchCase; run: number; view: ProofView; names?: Record<string, string>; className?: string }) {
  const answers = data.runs[run];
  if (!answers) return null;
  const arms: Arm[] = view === "both" ? ["without", "with"] : [view];
  return (
    <ul className={className}>
      {data.criteria.map((c, i) => (
        <li key={c.id} className="border-b border-rule py-2.5 text-sm last:border-0">
          <p lang={names?.[c.id] ? undefined : FRENCH} className="font-medium"><Marked text={names?.[c.id] ?? c.check} /></p>
          {arms.map((arm) => {
            const verdict = answers[arm].verdicts[i];
            if (!verdict) return null;
            return (
              <p key={arm} className="appear mt-1 flex gap-2 text-ink-2" style={{ animationDelay: `${Math.min(i, 5) * 40}ms` }}>
                <span className="mt-0.5"><Verdict pass={verdict.pass} /></span>
                <span className="sr-only">{arm === "without" ? "Sans skill" : "Avec skill"}, {verdict.pass ? "satisfait" : "non satisfait"}&nbsp;: </span>
                <span lang={FRENCH} className="evidence min-w-0"><Marked text={verdict.evidence} /></span>
              </p>
            );
          })}
        </li>
      ))}
    </ul>
  );
}

export const VIEWS = [
  { value: "without", label: "Sans skill" },
  { value: "with", label: "Avec skill" },
] as const;
export const PAGE_VIEWS = [
  { value: "without", label: "Sans skill" },
  { value: "both", label: "Les deux" },
  { value: "with", label: "Avec skill" },
] as const;

export function RunPicker({ count, value, onChange }: { count: number; value: number; onChange: (run: number) => void }) {
  return (
    <FluidSegmentedControl
      size="sm"
      label="Essai montré"
      options={Array.from({ length: count }, (_, i) => ({ value: String(i), label: `Essai ${i + 1}` }))}
      value={String(value)}
      onChange={(v) => onChange(Number(v))}
    />
  );
}
