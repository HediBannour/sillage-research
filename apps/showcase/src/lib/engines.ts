import raw from "~/generated/engines.json";
import type { EngineEntry } from "~/lib/catalog";

/** Les moteurs et ce qu'il faut pour les comparer : forces, limites, besoins couverts. Le catalogue n'en garde que le nom. */
export const engines = raw as unknown as EngineEntry[];

export const free = (engine: { terms?: string }) => !engine.terms;
/** Les moteurs qui répondent à un besoin, le meilleur d'abord. */
export const answers = (need: string) =>
  engines
    .flatMap((engine) => engine.fits.filter((f) => f.need === need).map((fit) => ({ engine, ...fit })))
    .sort((a, b) => Number(b.best ?? false) - Number(a.best ?? false));
