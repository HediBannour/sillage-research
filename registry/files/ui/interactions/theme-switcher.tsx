"use client";

import { useId, type ComponentProps, type CSSProperties, type ReactNode } from "react";

export interface ThemePreset {
  id: string;
  label: string;
  /** Variables `--sr-*` que ce thème change. Les autres gardent leur valeur. */
  vars: Readonly<Partial<Record<`--sr-${string}`, string>>>;
}
export type ThemeMode = "dark" | "light" | "auto";
export interface ThemeChoice {
  preset: string;
  mode: ThemeMode;
  /** Arrondi des commandes, en pixels. Les panneaux suivent. */
  radius: number;
}

export interface ThemeSwitcherProps extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /** Les thèmes proposés. */
  presets: readonly ThemePreset[];
  /** Le thème, le mode et l'arrondi choisis. */
  value: ThemeChoice;
  /** Appelé à chaque réglage. */
  onChange: (value: ThemeChoice) => void;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = { preset: "Thème", mode: "Lumière", radius: "Arrondi", dark: "Sombre", light: "Clair", auto: "Système" };

/** Ce qu'il faut poser sur un conteneur pour que tout ce qu'il contient prenne ce thème. */
export function themeProps({ preset, mode, radius }: ThemeChoice, presets: readonly ThemePreset[]): { "data-mode": ThemeMode; style: CSSProperties } {
  return {
    "data-mode": mode,
    style: { ...presets.find((p) => p.id === preset)?.vars, "--sr-radius-control": `${radius}px`, "--sr-radius-panel": `${Math.round(radius * 1.75)}px` } as CSSProperties,
  };
}

/** Les réglages d'apparence, avec un aperçu réel de chaque thème : chaque pastille est peinte par ses propres variables. */
export function ThemeSwitcher({ presets, value, onChange, labels, className = "", ...rest }: ThemeSwitcherProps) {
  const words = { ...LABELS, ...labels };
  // Deux panneaux de réglages sur une même page gardent chacun leur choix.
  const id = useId();
  return (
    <div {...rest} className={`grid gap-6 text-(length:--sr-text-sm)/[1.45] ${className}`}>
      <Group title={words.preset} name="preset">
        <div className="grid grid-cols-3 gap-2">
          {presets.map((p) => (
            <Choice key={p.id} name={`${id}preset`} checked={value.preset === p.id} onPick={() => onChange({ ...value, preset: p.id })} label={p.label}>
              <span {...themeProps({ ...value, preset: p.id }, presets)} aria-hidden="true" className="grid aspect-[4/3] w-full content-end gap-1.5 rounded-(--sr-radius-control) border border-(--sr-rule) bg-(--sr-paper) p-2 forced-color-adjust-none">
                <span className="h-1.5 w-3/4 rounded-full bg-(--sr-ink)" />
                <span className="h-1.5 w-1/2 rounded-full bg-(--sr-ink-3)" />
                <span className="mt-1 h-3.5 w-9 rounded-(--sr-radius-control) bg-(--sr-mark)" />
              </span>
            </Choice>
          ))}
        </div>
      </Group>
      <Group title={words.mode} name="mode">
        <div className="grid grid-cols-3 gap-2">
          {(["dark", "light", "auto"] as const).map((mode) => (
            <Choice key={mode} name={`${id}mode`} checked={value.mode === mode} onPick={() => onChange({ ...value, mode })} label={words[mode]}>
              <span aria-hidden="true" className="flex h-9 w-full overflow-hidden rounded-(--sr-radius-control) border border-(--sr-rule) forced-color-adjust-none">
                {(mode === "auto" ? (["light", "dark"] as const) : [mode]).map((half) => (
                  <span key={half} data-mode={half} className="flex flex-1 items-center bg-(--sr-paper) ps-2 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink)">Aa</span>
                ))}
              </span>
            </Choice>
          ))}
        </div>
      </Group>
      <label className="grid gap-2">
        <span className="flex justify-between font-medium">
          {words.radius}
          <output className="font-normal text-(--sr-ink-2) tabular-nums"><bdi>{value.radius} px</bdi></output>
        </span>
        <input type="range" aria-label={words.radius} aria-valuetext={`${value.radius} px`} min={0} max={20} step={1} value={value.radius} onChange={(e) => onChange({ ...value, radius: Number(e.target.value) })} className="h-6 w-full accent-(--sr-mark)" />
      </label>
    </div>
  );
}

function Group({ title, name, children }: { title: string; name: string; children: ReactNode }) {
  return (
    <fieldset data-group={name}>
      <legend className="mb-2 font-medium">{title}</legend>
      {children}
    </fieldset>
  );
}

function Choice({ name, checked, onPick, label, children }: { name: string; checked: boolean; onPick: () => void; label: string; children: ReactNode }) {
  return (
    <label className="group/choice grid cursor-pointer gap-1.5 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2) has-checked:text-(--sr-ink)">
      <input type="radio" name={name} checked={checked} onChange={onPick} className="sr-only" />
      <span className="rounded-[calc(var(--sr-radius-control)+3px)] p-[3px] outline-1 outline-transparent transition-[outline-color] duration-(--sr-dur-quick) group-hover/choice:outline-(--sr-edge) group-has-checked/choice:outline-2 group-has-checked/choice:outline-(--sr-mark) group-has-focus-visible/choice:outline-2 group-has-focus-visible/choice:outline-offset-2 group-has-focus-visible/choice:outline-(--sr-mark)">{children}</span>
      {label}
    </label>
  );
}
