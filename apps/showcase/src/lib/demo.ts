import type { ReactNode } from "react";
import type { Act } from "~/vignettes/hand";

export type Control =
  | { kind: "select"; label: string; options: readonly string[]; value: string }
  | { kind: "range"; label: string; min: number; max: number; step: number; value: number; unit?: string }
  | { kind: "toggle"; label: string; value: boolean };

export type Controls = Record<string, Control>;
type ValueOf<C extends Control> = C extends { kind: "select"; options: readonly (infer Option)[] }
  ? Option
  : C extends { kind: "range" }
    ? number
    : boolean;
export type Values<C extends Controls> = { [K in keyof C]: ValueOf<C[K]> };
export type AnyValues = Record<string, string | number | boolean>;

/** Un exemple complet : `hooks` dans le corps de la fonction, `jsx` dans son rendu. Les données viennent de la région « exemple » de la démo. */
export interface Snippet {
  hooks?: string;
  jsx: string;
}

interface Preset<V> {
  label: string;
  set: V;
}

export interface Demo {
  controls: Controls;
  /** Réglages prêts en un clic. */
  presets?: readonly Preset<AnyValues>[];
  /** Le composant remplit la scène au lieu d'être centré. */
  fill?: boolean;
  /**
   * `mini` : la même pièce, sans ce qui l'entoure. `live` : la main va s'en servir, elle part donc de son premier état. Sinon, elle doit parler sans bouger.
   * `seen` : quelqu'un la regarde en ce moment. Une pièce qui se déroule toute seule commence là.
   */
  render: (values: AnyValues, mini?: boolean, live?: boolean, seen?: boolean) => ReactNode;
  /** Dans la galerie, ce que fait la main : le geste qui montre à quoi sert la pièce. */
  act?: Act;
  /** La pièce se dessine en arrivant : dans la galerie, elle attend pour cela qu'on la regarde. */
  draws?: boolean;
  /** L'exemple exact correspondant aux réglages affichés : c'est lui qui part dans le code et dans le prompt. */
  usage?: (values: AnyValues) => Snippet;
  /** Transitions : valeur des variables CSS pour ces réglages. */
  vars?: (values: AnyValues) => Record<string, string>;
  /** Transitions : attributs facultatifs de la structure attendue, gardés ou retirés selon ces réglages. */
  attributes?: (values: AnyValues) => Record<string, boolean>;
}

/** Conserve le typage des réglages dans la démo, l'efface pour la page qui l'affiche. */
export function defineDemo<const C extends Controls>(demo: {
  controls: C;
  presets?: readonly Preset<Partial<Values<C>>>[];
  fill?: boolean;
  render: (values: Values<C>, mini?: boolean, live?: boolean, seen?: boolean) => ReactNode;
  act?: Act;
  draws?: boolean;
  usage?: (values: Values<C>) => Snippet;
  vars?: (values: Values<C>) => Record<string, string>;
  attributes?: (values: Values<C>) => Record<string, boolean>;
}): Demo {
  return demo as unknown as Demo;
}

export function initialValues(controls: Controls): AnyValues {
  return Object.fromEntries(Object.entries(controls).map(([key, control]) => [key, control.value]));
}

function accepted(control: Control, given: string | number | boolean): string | number | boolean | undefined {
  if (control.kind === "select") return control.options.find((option) => option === given);
  const text = String(given).trim();
  if (control.kind === "toggle") return text === "true" ? true : text === "false" ? false : undefined;
  const n = Number(text);
  return text !== "" && Number.isFinite(n) ? Math.min(control.max, Math.max(control.min, n)) : undefined;
}
/** Des réglages venus d'ailleurs : une adresse, ou l'appareil. Une clé inconnue, une option disparue ou écrite dans l'autre langue, un nombre illisible sont ignorés. */
export function settle({ controls }: Demo, given: AnyValues = {}): AnyValues {
  return Object.fromEntries(
    Object.entries(controls).flatMap(([key, control]) => {
      const value = given[key] === undefined ? undefined : accepted(control, given[key]);
      return value === undefined ? [] : [[key, value]];
    }),
  );
}
/** Les réglages écrits dans une adresse. */
export const fromAddress = (demo: Demo, search: string) => settle(demo, Object.fromEntries(new URLSearchParams(search)));

/** La fin d'adresse qui rouvre la pièce à ces réglages : seuls ceux qui s'écartent du départ y figurent. Ce qui n'est pas un réglage reste. */
export function toAddress({ controls }: Demo, start: AnyValues, values: AnyValues, search: string): string {
  const params = new URLSearchParams(search);
  for (const key of Object.keys(controls)) {
    const value = values[key];
    if (value === undefined || value === start[key]) params.delete(key);
    else params.set(key, String(value));
  }
  const query = params.toString();
  return query && `?${query}`;
}

/** Les réglages que les boutons prêts ne couvrent pas déjà : un état proposé en toutes lettres n'a pas besoin d'un menu en plus. */
export function remainingControls({ controls, presets = [] }: Demo): Controls {
  const [only, ...others] = new Set(presets.flatMap(({ set }) => Object.keys(set)));
  const control = only === undefined || others.length ? undefined : controls[only];
  const all = control?.kind === "select" ? control.options : control?.kind === "toggle" ? [true, false] : [];
  const covered = all.length > 0 && all.every((value) => presets.some(({ set }) => only !== undefined && set[only] === value));
  return covered ? Object.fromEntries(Object.entries(controls).filter(([key]) => key !== only)) : controls;
}

/** Réglage de durée, en millisecondes. */
export const ms = (label: string, value: number, max: number, min = 0) => ({ kind: "range", label, min, max, step: 10, value, unit: "ms" }) as const;

/** Les seules variables qui s'écartent du fichier d'origine : sans réglage, le CSS copié reste celui du dépôt. */
export function varsOf(demo: Demo, values: AnyValues): Record<string, string> {
  const start = demo.vars?.(initialValues(demo.controls)) ?? {};
  return Object.fromEntries(Object.entries(demo.vars?.(values) ?? {}).filter(([name, value]) => start[name] !== value));
}

/**
 * Ce réglage change-t-il ce qu'on emporte ? Certains n'agissent que sur la mise en scène, d'autres se taisent selon les autres :
 * les annoncer à un agent l'enverrait chercher une prop qui n'existe pas.
 */
export function carries(demo: Demo, values: AnyValues, key: string): boolean {
  const control = demo.controls[key];
  if (!control) return false;
  const written = (v: AnyValues) => JSON.stringify([demo.usage?.(v), demo.vars?.(v), demo.attributes?.(v)]);
  const now = values[key] ?? control.value;
  const others = control.kind === "select" ? control.options : control.kind === "toggle" ? [!now] : [control.min, control.max];
  const base = written({ ...values, [key]: now });
  return others.some((value) => value !== now && written({ ...values, [key]: value }) !== base);
}

/** La structure HTML attendue par une transition, aux réglages affichés. */
export const markupOf = (markup: string, demo: Demo, values: AnyValues) =>
  Object.entries(demo.attributes?.(values) ?? {}).reduce((html, [name, on]) => (on ? html : html.replace(` ${name}`, "")), markup);

/** Écrit une prop JSX, ou rien si la valeur est celle par défaut. */
export function prop(name: string, value: string | number | boolean, fallback?: string | number | boolean): string {
  if (value === fallback) return "";
  if (value === true) return name;
  if (typeof value === "string") return `${name}=${JSON.stringify(value)}`;
  return `${name}={${String(value)}}`;
}

export const indent = (text: string, by = 2) => text.replace(/^(?=.)/gm, " ".repeat(by));

/** Écrit une balise, sur une ligne si elle tient, une prop par ligne sinon. */
export function tag(name: string, props: readonly string[], children?: string): string {
  const list = props.filter(Boolean);
  const end = children === undefined ? "/>" : ">";
  const line = `<${[name, ...list].join(" ")}${children === undefined ? " " : ""}${end}`;
  const head = line.length <= 92 && !line.includes("\n") ? line : `<${name}\n${list.map((p) => indent(p)).join("\n")}\n${end}`;
  return children === undefined ? head : `${head}\n${indent(children)}\n</${name}>`;
}
