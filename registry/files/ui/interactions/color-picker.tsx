"use client";

import { useId, useImperativeHandle, useRef, useState, useSyncExternalStore, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { useDismiss } from "@/hooks/sillage/use-dismiss";
import { useFloat } from "@/hooks/sillage/use-float";
import { contrastOf, edgesOf, fromHsv, nearestLegible, readHex, toHsv, type Hsv } from "@/lib/sillage/color";
import { INKED } from "@/lib/sillage/plot";

export interface NamedColor {
  label: string;
  /** Six chiffres hexadécimaux, précédés d'un dièse. */
  color: string;
}

export interface ColorPickerProps extends Omit<ComponentProps<"div">, "children" | "id" | "onChange"> {
  /** Ce que l'on colore. */
  label: string;
  /** La couleur choisie, en hexadécimal. */
  value: string;
  /** Appelé à chaque changement, pendant le geste aussi. */
  onChange: (color: string) => void;
  /** Les fonds sur lesquels la couleur sera lue. La pièce trace la limite, mesure, et propose la nuance la plus proche qui passe. */
  against?: readonly NamedColor[];
  /**
   * Contraste demandé : 4,5 pour un texte, 3 pour une icône ou un grand titre.
   * @default 4.5
   */
  ratio?: number;
  /** Couleurs proposées sous le nuancier. */
  swatches?: readonly NamedColor[];
  /**
   * Le nuancier reste ouvert sous le champ, au lieu de flotter.
   * @default false
   */
  inline?: boolean;
  /**
   * Le nuancier reste dans son parent, pour une démo ou une fenêtre qui défile.
   * @default false
   */
  contained?: boolean;
  /** Identifiant du champ. */
  id?: string;
  /** Nom du champ dans un formulaire. */
  name?: string;
  disabled?: boolean;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  /** @default "fr-FR" */
  locale?: string;
  className?: string;
}

const LABELS = {
  open: "Ouvrir le nuancier",
  close: "Fermer le nuancier",
  drop: "Prendre une couleur à l’écran",
  field: "Saturation et éclat",
  place: (saturation: string, bright: string) => `Saturation ${saturation}, éclat ${bright}`,
  hue: "Teinte",
  wrong: "Écrivez une couleur à six chiffres, de 0 à f.",
  swatches: "Couleurs proposées",
  legible: (ground: string) => `Se lit sur ${ground}`,
  faint: (ground: string) => `Se lit mal sur ${ground}`,
  fix: "Corriger",
};

interface EyeDropper {
  open: () => Promise<{ sRGBHex: string }>;
}
const never = () => () => undefined;
const FOCUS = "outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";
const TOOL = "grid w-11 shrink-0 place-items-center text-(--sr-ink-2) outline-(--sr-mark) -outline-offset-2 hover:text-(--sr-ink) focus-visible:outline-2 disabled:opacity-50";

/** Une couleur se tape, se colle, se prend à l'écran ou dans le nuancier, où une ligne montre jusqu'où elle reste lisible. */
export function ColorPicker({ label, value, onChange, against = [], ratio = 4.5, swatches = [], inline = false, contained = false, id, name, disabled = false, labels, locale = "fr-FR", className = "", ref, ...rest }: ColorPickerProps) {
  const words = { ...LABELS, ...labels };
  const own = useId();
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const frame = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const color = readHex(value) ?? readHex("000") as string;
  // La teinte est retenue ici : un gris ou un noir n'en a plus, et le curseur sauterait au rouge.
  const [hsv, setHsv] = useState<Hsv>(() => toHsv(color));
  if (fromHsv(hsv) !== color) setHsv(toHsv(color, hsv[0]));
  const [hue, saturation, bright] = hsv;
  const picks = useSyncExternalStore(never, () => "EyeDropper" in window, () => false);
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const tenth = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1, roundingMode: "floor" } as Intl.NumberFormatOptions);

  const choose = (next: Hsv) => {
    setHsv(next);
    setDraft(null);
    const hex = fromHsv(next);
    if (hex !== color) onChange(hex);
  };
  const take = (hex: string) => choose(toHsv(hex, hue));
  const close = (reason?: "outside" | "escape") => {
    const inside = panel.current?.contains(document.activeElement);
    setOpen(false);
    if (inside && reason !== "outside") opener.current?.focus();
  };
  useFloat(frame, panel, open && !inline);
  useDismiss(root, open && !inline, close);

  const aim = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const part = (at: number, size: number) => Math.max(0, Math.min(1, at / (size || 1)));
    choose([hue, part(event.clientX - box.left, box.width), 1 - part(event.clientY - box.top, box.height)]);
  };
  const steer = (event: KeyboardEvent) => {
    const by = event.shiftKey ? 0.1 : 0.01;
    const move = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, by], ArrowDown: [0, -by] }[event.key];
    if (!move) return;
    event.preventDefault();
    const held = (v: number) => Math.max(0, Math.min(1, v));
    choose([hue, held(saturation + (move[0] ?? 0)), held(bright + (move[1] ?? 0))]);
  };
  const eyeDrop = async () => {
    try {
      const picked = await new (window as unknown as { EyeDropper: new () => EyeDropper }).EyeDropper().open();
      const hex = readHex(picked.sRGBHex);
      if (hex) take(hex);
    } catch {
      // Échap pendant la visée : on garde la couleur d'avant.
    }
  };

  const wrong = draft !== null && draft.trim() !== "" && readHex(draft) === null && draft.replace("#", "").trim().length >= 6;
  const shown = inline || open;
  const body = shown && (
    <div className="grid gap-3 p-3">
      <div
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={`${words.field}\u00a0: ${label}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(saturation * 100)}
        aria-valuetext={`${words.place(percent.format(saturation), percent.format(bright))}. ${color}`}
        aria-disabled={disabled || undefined}
        dir="ltr"
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary || disabled) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          aim(e);
        }}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && aim(e)}
        onKeyDown={steer}
        className={`relative h-44 cursor-crosshair touch-none rounded-(--sr-radius-control) ${INKED} ${FOCUS}`}
        style={{ background: `linear-gradient(transparent, black), linear-gradient(to right, white, hsl(${hue.toFixed(1)} 100% 50%))` }}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-hidden rounded-(--sr-radius-control)" fill="none">
          {against.map((ground) =>
            edgesOf(hue, readHex(ground.color) ?? color, ratio).map(({ above, points }) => {
              const line = points.map(([s, b], i) => `${i ? "L" : "M"}${(s * 100).toFixed(1)} ${((1 - b) * 100).toFixed(1)}`).join("");
              return (
                <g key={`${ground.label}${above}`} strokeLinejoin="round">
                  <path d={line} vectorEffect="non-scaling-stroke" className="stroke-(--sr-veil)" strokeWidth="3" />
                  <path d={line} vectorEffect="non-scaling-stroke" className="stroke-(--sr-on-veil)" strokeWidth="1.2" strokeDasharray={above ? undefined : "4 3"} />
                </g>
              );
            }),
          )}
        </svg>
        <span aria-hidden="true" className="pointer-events-none absolute size-5 -translate-1/2 rounded-full border-2 border-(--sr-on-veil) outline outline-(--sr-veil)" style={{ left: `${saturation * 100}%`, top: `${(1 - bright) * 100}%`, background: color }} />
      </div>
      <input
        type="range"
        min={0}
        max={360}
        step={1}
        value={Math.round(hue)}
        disabled={disabled}
        aria-label={`${words.hue}\u00a0: ${label}`}
        aria-valuetext={`${Math.round(hue)}°`}
        dir="ltr"
        onChange={(e) => choose([Number(e.target.value), saturation, bright])}
        className={`h-6 w-full cursor-pointer appearance-none rounded-full bg-transparent ${INKED} ${FOCUS} [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-(--sr-on-veil) [&::-moz-range-thumb]:bg-(--hue) [&::-moz-range-thumb]:outline [&::-moz-range-thumb]:outline-(--sr-veil) [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-(--sr-on-veil) [&::-webkit-slider-thumb]:bg-(--hue) [&::-webkit-slider-thumb]:outline [&::-webkit-slider-thumb]:outline-(--sr-veil)`}
        style={{ "--hue": `hsl(${hue.toFixed(1)} 100% 50%)`, backgroundImage: `linear-gradient(to right, ${[0, 60, 120, 180, 240, 300, 360].map((h) => `hsl(${h} 100% 50%)`).join(", ")})`, backgroundSize: "100% 10px", backgroundPosition: "center", backgroundRepeat: "no-repeat" } as React.CSSProperties}
      />
      {swatches.length > 0 && (
        <div role="group" aria-label={words.swatches} className="flex flex-wrap gap-1.5">
          {swatches.map((one) => (
            <button key={one.color} type="button" disabled={disabled} aria-label={one.label} aria-pressed={readHex(one.color) === color} title={one.label} onClick={() => take(readHex(one.color) ?? color)} className={`size-7 rounded-(--sr-radius-inner) border border-(--sr-rule-strong) hover:border-(--sr-ink) pointer-coarse:size-11 aria-pressed:outline-2 aria-pressed:outline-(--sr-mark) ${INKED} ${FOCUS}`} style={{ background: one.color }} />
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div {...rest} ref={root} className={`[:where(&)]:relative [:where(&)]:w-full text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <label htmlFor={id ?? `${own}-field`} className="mb-2 block font-medium">{label}</label>
      <div ref={frame} dir="ltr" className={`flex h-11 items-stretch rounded-(--sr-radius-control) border bg-(--sr-card) has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-(--sr-mark) ${wrong ? "border-(--sr-bad)" : "border-(--sr-edge)"} ${disabled ? "opacity-50" : ""}`}>
        {inline ? (
          <span aria-hidden="true" className={`m-1.5 w-8 rounded-(--sr-radius-inner) border border-(--sr-rule-strong) ${INKED}`} style={{ background: color }} />
        ) : (
          <button ref={opener} type="button" disabled={disabled} aria-expanded={open} aria-label={`${open ? words.close : words.open}\u00a0: ${label}`} onClick={() => (open ? close() : setOpen(true))} className={`m-1.5 w-8 rounded-(--sr-radius-inner) border border-(--sr-rule-strong) hover:border-(--sr-ink) ${INKED} ${FOCUS}`} style={{ background: color }} />
        )}
        <input
          id={id ?? `${own}-field`}
          name={name}
          value={draft ?? color}
          disabled={disabled}
          spellCheck={false}
          autoCapitalize="none"
          autoComplete="off"
          aria-invalid={wrong || undefined}
          aria-describedby={`${own}-help`}
          onChange={(e) => {
            setDraft(e.target.value);
            // Six chiffres : la couleur suit la frappe. Trois en sont peut-être le début, on attend la sortie du champ.
            const hex = e.target.value.replace("#", "").trim().length > 5 ? readHex(e.target.value) : null;
            if (hex && hex !== color) {
              setHsv(toHsv(hex, hue));
              onChange(hex);
            }
          }}
          onBlur={() => {
            const hex = draft === null ? null : readHex(draft);
            if (hex) take(hex);
            else if (!wrong) setDraft(null);
          }}
          onKeyDown={(e) => {
            const hex = draft === null ? null : readHex(draft);
            if (e.key === "Enter" && hex) take(hex);
          }}
          className="w-0 min-w-0 flex-1 bg-transparent font-(family-name:--sr-font-code) outline-none pointer-coarse:text-(length:--sr-text-base)/[1.55]"
        />
        {picks && (
          <button type="button" disabled={disabled} aria-label={words.drop} title={words.drop} onClick={() => void eyeDrop()} className={`${TOOL} rounded-e-(--sr-radius-control)`}>
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m9 4 3 3M10.2 5.2l1.6-1.7a1.4 1.4 0 0 1 2 0 1.4 1.4 0 0 1 0 2l-1.7 1.6M9.6 5.8 4 11.4 3.2 13l-.9.7.7-.9 1.6-.8 5.6-5.6Z" />
            </svg>
          </button>
        )}
      </div>
      {!inline && open && (
        <div ref={panel} role="dialog" aria-label={label} popover={contained ? undefined : "manual"} className={`${contained ? "absolute start-0 top-[calc(100%+6px)] z-30" : "fixed inset-auto m-0"} w-72 max-w-[calc(100vw-1rem)] rounded-(--sr-radius-panel) border border-(--sr-rule-strong) bg-(--sr-card) text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) shadow-(--sr-float)`}>
          {body}
        </div>
      )}
      {inline && <div className="mt-2 rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-surface)">{body}</div>}
      <div id={`${own}-help`} className="mt-1.5 grid gap-0.5 text-(--sr-ink-2)">
        <p aria-live="polite" className="text-(--sr-bad) empty:sr-only">{wrong ? words.wrong : ""}</p>
        {against.map((ground) => {
          const back = readHex(ground.color) ?? color;
          const score = contrastOf(color, back);
          const passes = score >= ratio;
          const fixed = passes ? null : nearestLegible(hsv, back, ratio);
          return (
            <div key={ground.label} className="flex min-h-8 items-center gap-2">
              <span aria-hidden="true" className={`grid h-5 w-7 shrink-0 place-items-center rounded-(--sr-radius-inner) border border-(--sr-rule-strong) text-(length:--sr-text-xs)/[1.4] font-medium ${INKED}`} style={{ background: back, color }}>Aa</span>
              <span className={passes ? "" : "text-(--sr-warn)"}>{passes ? words.legible(ground.label) : words.faint(ground.label)}</span>
              <bdi className="tabular-nums">{tenth.format(score)}</bdi>
              {fixed && !disabled && (
                <button type="button" onClick={() => choose(fixed)} className={`ms-auto inline-flex min-h-8 items-center gap-2 rounded-(--sr-radius-control) px-2 font-medium text-(--sr-ink) hover:bg-(--sr-lift) pointer-coarse:min-h-11 ${FOCUS}`}>
                  <span aria-hidden="true" className={`size-4 rounded-(--sr-radius-inner) border border-(--sr-rule-strong) ${INKED}`} style={{ background: fromHsv(fixed) }} />
                  {words.fix}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
