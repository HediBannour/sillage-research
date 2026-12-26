import raw from "~/generated/reasons.json";
import type { DemoEntry, UxDemo } from "~/lib/catalog";

const reasons = raw as unknown as Record<string, Omit<UxDemo, keyof DemoEntry>>;

/** Une démo, avec ce qui la rend bonne et quand s'en passer. À part du catalogue : le menu et les cartes n'en ont pas besoin. */
export function explained(demo: DemoEntry): UxDemo {
  const { name } = demo;
  const why = reasons[name];
  if (!why) throw new Error(`Fiche absente\u00a0: ${name}`);
  return { ...demo, ...why };
}
