import { Suspense, use, useState } from "react";
import { Link } from "wouter";
import { catalog, loadDemo } from "~/lib/catalog";
import { initialValues, type Demo } from "~/lib/demo";
import { demos, type Piece } from "~/lib/pieces";
import { explained } from "~/lib/reasons";
import { DEMOS } from "~/lib/stage";
import { ItemLink } from "~/ui/link";
import { Safe, Waiting } from "~/ui/waiting";

const SHOWN = DEMOS.flatMap((name) => demos.find((d) => d.ux?.name === name) ?? []);

/** Un geste à essayer, et ce qui le rend bon : la raison se lit pendant qu'on le fait. */
export function Gesture() {
  const [name, setName] = useState(SHOWN[0]?.ux?.name);
  const piece = SHOWN.find((d) => d.ux?.name === name);
  if (!piece?.ux) return null;
  return (
    <section aria-labelledby="gesture-title" className="pt-28">
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
        <div>
          <h2 id="gesture-title" className="title text-2xl">Un bon geste, et pourquoi il marche</h2>
          <p className="mt-4 max-w-prose text-ink-2">{catalog.counts.demos} démos à essayer. Chacune dit ce qui la rend bonne, quand s’en servir et quand s’en passer.</p>
        </div>
        <Link href="/demos" className="press inline-flex min-h-10 items-center font-medium underline decoration-rule-strong underline-offset-4 hover:decoration-ink">Toutes les démos</Link>
      </div>
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <div role="radiogroup" aria-labelledby="gesture-title" className="grid content-start gap-0.5 sm:max-lg:grid-cols-2">
          {SHOWN.map((d) => (
            <label key={d.href} onPointerEnter={() => void loadDemo("components", d.name)} className="-ms-3 block cursor-pointer rounded-control px-3 py-2.5 text-ink-2 transition-colors duration-(--sr-dur-quick) hover:text-ink has-checked:bg-lift has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-mark">
              <input type="radio" name="gesture" value={d.ux?.name} checked={d === piece} onChange={() => setName(d.ux?.name)} className="sr-only" />
              <span className="block font-medium">{d.title}</span>
              <span className="block text-sm text-ink-2">{d.line}</span>
            </label>
          ))}
        </div>
        <div className="min-w-0">
          <div className="branded flex min-h-80 items-center justify-center overflow-hidden rounded-panel border border-rule bg-surface p-5 text-ink sm:min-h-96 sm:p-10">
            <Safe resetKey={piece.href}>
              <Suspense fallback={<Waiting className="min-h-60" />}><Tried key={piece.href} piece={piece} /></Suspense>
            </Safe>
          </div>
          <ul className="mt-6 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 xl:grid-cols-3">
            {explained(piece.ux).why.map((reason) => <li key={reason} className="border-s border-rule-strong ps-4">{reason}</li>)}
          </ul>
          <ItemLink href={piece.href} className="press mt-4 inline-flex min-h-10 items-center text-sm font-medium underline decoration-rule-strong underline-offset-4 hover:decoration-ink">Ouvrir cette démo</ItemLink>
        </div>
      </div>
    </section>
  );
}

function Tried({ piece }: { piece: Piece }) {
  const demo = loadDemo("components", piece.name);
  return demo ? <Played demo={demo} piece={piece} /> : null;
}
function Played({ demo, piece }: { demo: Promise<Demo>; piece: Piece }) {
  const { render, controls } = use(demo);
  return <div className="appear flex w-full justify-center">{render({ ...initialValues(controls), ...piece.ux?.values })}</div>;
}
