import { Suspense, use } from "react";
import { Link } from "wouter";
import { catalog, loadDemo, loadDetail, type ComponentDetail, type UxDemo } from "~/lib/catalog";
import type { Demo } from "~/lib/demo";
import { demos, type Piece } from "~/lib/pieces";
import { explained } from "~/lib/reasons";
import { NotFound } from "~/pages/not-found";
import { Step } from "~/pages/piece";
import { Plate } from "~/ui/gallery";
import { CopyPair, Outputs, Studio, useDesk } from "~/ui/studio";
import { Waiting } from "~/ui/waiting";

const FACT = "underline decoration-rule-strong underline-offset-4 hover:decoration-ink";

/** Trente gestes connus, refaits à neuf, rangés par ce qu'ils aident à faire. */
export function DemosPage() {
  const { label, line } = catalog.categories.demos;
  return (
    <div className="mx-auto max-w-[96rem] px-5 pt-10 pb-28 sm:px-8 sm:pt-16">
      <h1 className="title text-3xl">{label}</h1>
      <p className="mt-5 max-w-2xl text-lg text-ink-2">{line}</p>
      <p className="mt-3 max-w-2xl text-ink-2">
        Les produits cités sont une source d’observation, pas de code&nbsp;: rien n’en est repris. Pour étudier d’autres applications avec un agent, suivez le <Link href="/open-ui" className={FACT}>guide Open-UI</Link>.
      </p>
      {Object.entries(catalog.groups.demos).map(([group, title]) => {
        const inside = demos.filter((d) => d.ux?.group === group);
        return inside.length ? (
          <section key={group} aria-labelledby={`groupe-${group}`} className="pt-20">
            <h2 id={`groupe-${group}`} className="title mb-6 text-xl">{title}</h2>
            <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
              {inside.map((d) => <Plate key={d.href} piece={d} />)}
            </ul>
          </section>
        ) : null;
      })}
    </div>
  );
}

export function DemoPage({ name }: { name: string }) {
  const at = demos.findIndex((d) => d.ux?.name === name);
  const piece = demos[at];
  const detail = piece && loadDetail<ComponentDetail>("components", piece.name);
  const demo = piece && loadDemo("components", piece.name);
  if (!piece?.ux || !detail || !demo) return <NotFound what={`la démo «\u00a0${name}\u00a0»`} />;
  const around = [demos[(at + demos.length - 1) % demos.length], demos[(at + 1) % demos.length]] as [Piece, Piece];
  return (
    <div className="mx-auto max-w-[96rem] px-5 pt-8 pb-28 sm:px-8">
      <Suspense fallback={<Waiting />}>
        <Item key={name} ux={explained(piece.ux)} around={around} detail={detail} demo={demo} />
      </Suspense>
    </div>
  );
}

function Item({ ux, around, detail, demo }: { ux: UxDemo; around: [Piece, Piece]; detail: Promise<ComponentDetail>; demo: Promise<Demo> }) {
  const item = use(detail);
  const desk = useDesk(item, use(demo), { ux });
  return (
    <article>
      <div className="flex items-center justify-between gap-4">
        <nav aria-label="Fil d’Ariane" className="label flex min-w-0 items-center gap-2">
          <Link href="/demos" className="press inline-flex items-center whitespace-nowrap hover:text-ink">{catalog.categories.demos.label}</Link>
          <span aria-hidden="true" className="max-sm:hidden">/</span>
          <span className="truncate text-ink-3 normal-case max-sm:hidden">{catalog.groups.demos[ux.group]}</span>
        </nav>
        <span className="-me-2 flex items-center">
          <Step piece={around[0]} way="Précédente" />
          <Step piece={around[1]} way="Suivante" />
        </span>
      </div>
      <header className="mt-6 mb-8 max-w-5xl">
        <h1 className="title text-3xl">{ux.title}</h1>
        <p className="mt-4 text-lg text-ink-2">{ux.line}.</p>
      </header>
      <div className="grid items-start gap-x-10 gap-y-12 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0">
          <Studio desk={desk} stacked />
          <div className="mt-6">
            <Outputs desk={desk} />
          </div>
        </div>
        <Sheet ux={ux} item={item}>
          <CopyPair desk={desk} />
        </Sheet>
      </div>
    </article>
  );
}

/** La fiche UX reste à côté de la démo : on lit une raison, on la vérifie du doigt. */
function Sheet({ ux, item, children }: { ux: UxDemo; item: ComponentDetail; children: React.ReactNode }) {
  return (
    <aside aria-label="Fiche UX" className="text-sm xl:sticky xl:top-22">
      {children}
      <dl className="mt-8 grid gap-7">
        <Fact title="Inspiration">{ux.inspiration}</Fact>
        <Fact title="Pourquoi c’est fort">
          <ul className="grid gap-3">
            {ux.why.map((reason) => (
              <li key={reason} className="border-s border-rule-strong ps-4 text-ink">{reason}</li>
            ))}
          </ul>
        </Fact>
        <Fact title="À utiliser">{ux.use}</Fact>
        <Fact title="À éviter">{ux.avoid}</Fact>
        <Fact title="Composant">
          <Link href={`/${item.category}/${item.name}`} className={`text-ink ${FACT}`}>{item.title}</Link>, licence MIT. Props et accessibilité sur sa fiche.
        </Fact>
      </dl>
    </aside>
  );
}

function Fact({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="font-medium">{title}</dt>
      <dd className="mt-2 text-ink-2">{children}</dd>
    </div>
  );
}
