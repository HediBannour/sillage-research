import { Suspense, use, type ReactNode } from "react";
import { Link } from "wouter";
import { catalog, loadDemo, loadDetail, published, reportOf, sourceOf, type ComponentDetail, type PieceDetail, type TransitionDetail } from "~/lib/catalog";
import { inTongue } from "~/lib/copy";
import type { Demo } from "~/lib/demo";
import { pieces, type Piece } from "~/lib/pieces";
import { tongue } from "~/lib/tongue";
import { NotFound } from "~/pages/not-found";
import { Code, Marked } from "~/ui/code";
import { Plate } from "~/ui/gallery";
import { ItemLink } from "~/ui/link";
import { CopyPair, Outputs, Studio, useDesk } from "~/ui/studio";
import { Waiting } from "~/ui/waiting";

/** La page d'une pièce : le Studio, ce qu'on en emporte, puis sa fiche. */
export function PiecePage({ section, name }: { section: string; name: string }) {
  const at = pieces.findIndex((p) => p.href === `/${section}/${name}`);
  const piece = pieces[at];
  const detail = piece && loadDetail<PieceDetail>(piece.kind, name);
  const demo = piece && loadDemo(piece.kind, name);
  if (!piece || !detail || !demo) return <NotFound what={`la pièce «\u00a0${name}\u00a0»`} />;
  const around = [pieces[(at + pieces.length - 1) % pieces.length], pieces[(at + 1) % pieces.length]] as [Piece, Piece];
  return (
    <div className="mx-auto max-w-[96rem] px-5 pt-8 pb-28 sm:px-8">
      <Suspense fallback={<Waiting />}>
        <Item key={name} piece={piece} around={around} detail={detail} demo={demo} />
      </Suspense>
      <nav aria-label="Pièces voisines" className="mt-28">
        <h2 className="title mb-6 text-xl">Juste à côté</h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {around.map((p) => (
            <Plate key={p.name} piece={p} />
          ))}
        </ul>
      </nav>
    </div>
  );
}

function Item({ piece, around, detail, demo }: { piece: Piece; around: [Piece, Piece]; detail: Promise<PieceDetail>; demo: Promise<Demo> }) {
  const item = use(detail);
  const desk = useDesk(item, use(demo));
  return (
    <article>
      <div className="flex items-center justify-between gap-4">
        <nav aria-label="Fil d’Ariane" className="label flex min-w-0 items-center gap-2">
          <Link href={`/${piece.family}`} className="press inline-flex items-center whitespace-nowrap hover:text-ink">{catalog.categories[piece.family].label}</Link>
          <span aria-hidden="true" className="max-sm:hidden">/</span>
          <span className="truncate text-ink-3 normal-case max-sm:hidden">{item.path}</span>
        </nav>
        <span className="-me-2 flex items-center">
          <Step piece={around[0]} way="Précédente" />
          <Step piece={around[1]} way="Suivante" />
        </span>
      </div>
      <header className="mt-6 mb-8 flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div className="max-w-3xl">
          <h1 className="title text-3xl">{item.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-ink-2">{item.summary}</p>
        </div>
        <CopyPair desk={desk} />
      </header>
      <Studio desk={desk} />
      <div className="mt-6">
        <Outputs desk={desk} />
      </div>
      {item.kind === "components" ? <ComponentNotes item={item} /> : <TransitionNotes item={item} />}
    </article>
  );
}

export function Step({ piece, way }: { piece: Pick<Piece, "href" | "title">; way: "Précédente" | "Suivante" }) {
  return (
    <ItemLink href={piece.href} aria-label={`${way}\u00a0: ${piece.title}`} className="press grid size-10 place-items-center rounded-control text-ink-2 hover:bg-lift hover:text-ink">
      <svg viewBox="0 0 20 20" className={`size-[18px] fill-none stroke-current ${way === "Précédente" ? "rotate-180" : ""}`} strokeWidth="1.5" aria-hidden="true">
        <path d="m7.5 4 6 6-6 6" />
      </svg>
    </ItemLink>
  );
}

const Heading = ({ children }: { children: ReactNode }) => <h2 className="title text-xl">{children}</h2>;

const NAMED = new Map(pieces.map((p) => [p.title, p.href]));
/** Les noms de pièces, du plus long au plus court : « Stacked Bar Chart » passe avant « Bar Chart ». */
const NAMES = new RegExp(`(?<![\\p{L}\\d])(${[...NAMED.keys()].sort((a, b) => b.length - a.length).join("|")})(?![\\p{L}\\d])`, "u");
/** « Éviter » dit souvent quoi prendre à la place : le nom y mène. */
function Linked({ text = "", own }: { text?: string; own: string }) {
  return text.split(NAMES).map((part, i) => {
    const href = i % 2 && part !== own ? NAMED.get(part) : undefined;
    return href ? <Link key={i} href={href} className="text-ink underline decoration-edge underline-offset-4 hover:decoration-ink">{part}</Link> : <Marked key={i} text={part} />;
  });
}

const size = (kb: number) => `${kb.toLocaleString("fr-FR")}\u00a0Ko`;

/** Ce qu'il faut savoir avant de l'adopter : son poids, ce qu'elle demande, ce qui se passe sans, et ce qui a été vérifié. */
function Demands({ item }: { item: PieceDetail }) {
  const rows: [string, ReactNode][] = [];
  if (item.kind === "transitions") rows.push(["Poids", `${item.lines} lignes de CSS, sans script`]);
  else {
    if (item.weight) rows.push(["Poids", <>{size(item.weight.first)} compressés, sans React{item.weight.later && <>, puis {size(item.weight.later)} à l’usage</>}</>]);
    rows.push(["Paquets", item.dependencies.length ? <code className="text-xs text-ink">{[...item.dependencies, ...item.devDependencies].join(", ")}</code> : "Aucun"]);
  }
  rows.push(["Navigateurs", catalog.browsers]);
  for (const { what, since, without } of item.needs) rows.push([what, <>{since && <span className="block text-ink">{since}</span>}Sinon&nbsp;: {without[0]?.toLowerCase()}{without.slice(1)}</>]);
  if (item.kind === "components" && item.proofs > 0) rows.push(["Vérifications", `${item.proofs}, jouées dans un vrai navigateur`]);
  const link = "underline decoration-edge underline-offset-4 hover:decoration-ink";
  if (published) rows.push(["Source", <span key="source" className="flex flex-wrap gap-x-6 gap-y-1"><a href={sourceOf(item.path)} className={link}>{item.path}</a><a href={reportOf(item.name)} className={link}>Signaler un défaut</a></span>]);
  return (
    <section>
      <Heading>Ce qu’elle demande</Heading>
      <dl className="mt-5 text-sm">
        {rows.map(([name, value]) => (
          <div key={name} className="grid gap-x-8 gap-y-1 border-b border-rule py-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
            <dt>{name}</dt>
            <dd className="text-ink-2">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function ComponentNotes({ item }: { item: ComponentDetail }) {
  tongue.use();
  return (
    <>
      <dl className="mt-20 grid gap-x-16 gap-y-10 md:grid-cols-2">
        {[
          ["Employer", item.when],
          ["Éviter", item.avoid],
          ["Le détail qui compte", item.detail],
          ["Accessibilité", item.a11y],
        ].map(([title, text]) => (
          <div key={title}>
            <dt className="font-medium">{title}</dt>
            <dd className="mt-2 max-w-prose text-ink-2"><Linked text={text} own={item.title} /></dd>
          </div>
        ))}
        {item.ux && (
          <div className="border-t border-rule pt-8 md:col-span-2">
            <dt className="font-medium">Note UX</dt>
            <dd className="mt-2 max-w-3xl text-lg text-balance">
              {item.ux.note}{" "}
              <a href={item.ux.source.href} className="mt-3 block text-sm text-ink-2 underline decoration-edge underline-offset-4 hover:text-ink hover:decoration-ink">{item.ux.source.label}</a>
            </dd>
          </div>
        )}
      </dl>
      <div className="mt-20 grid items-start gap-x-16 gap-y-20 lg:grid-cols-2">
        <Demands item={item} />
        {item.keyboard.length > 0 && (
          <section>
            <Heading>Clavier</Heading>
            <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-10 text-sm">
              {item.keyboard.map(([key, effect]) => (
                <div key={key} className="col-span-2 grid grid-cols-subgrid border-b border-rule py-3">
                  <dt className="font-code text-xs leading-5">{key}</dt>
                  <dd className="text-ink-2">{effect}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
      <section className="mt-20">
        <Heading>Props</Heading>
        <div className="mt-5 overflow-x-auto" tabIndex={0} role="region" aria-label="Tableau des props">
          <table className="w-full min-w-[46rem] text-start text-sm">
            <thead>
              <tr className="border-b border-rule-strong [&>th]:pe-6 [&>th]:pb-2.5 [&>th]:text-start">
                {["Nom", "Type", "Défaut", "Rôle"].map((h) => <th key={h} className="label">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {item.props.map((p) => (
                <tr key={p.name} className="border-b border-rule align-top [&>td]:py-3 [&>td]:pe-6">
                  <td className="font-code text-xs whitespace-nowrap">{p.name}{p.required && <span className="ps-2 font-sans text-ink-3">requis</span>}</td>
                  <td className="max-w-80 font-code text-xs break-words text-ink-2">{p.type}</td>
                  <td className="font-code text-xs whitespace-nowrap text-ink-2">{inTongue(p.default ?? "")}</td>
                  <td className="text-ink-2"><Marked text={p.description} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {item.typesHtml && (
        <section className="mt-20">
          <Heading>Types</Heading>
          <Code title="Types cités par les props" html={item.typesHtml} className="mt-5 max-h-[34rem] rounded-panel border border-rule bg-surface p-5" />
        </section>
      )}
    </>
  );
}

function TransitionNotes({ item }: { item: TransitionDetail }) {
  return (
    <div className="mt-20 grid gap-x-16 gap-y-12 lg:grid-cols-2">
      <div className="prose" dangerouslySetInnerHTML={{ __html: item.notesHtml }} />
      <Demands item={item} />
      <div className="lg:col-span-2">
        <Heading>Variables</Heading>
        <dl className="mt-4 grid gap-x-16 text-sm lg:grid-cols-2">
          {item.variables.map((v) => (
            <div key={v.name} className="border-b border-rule py-3">
              <dt className="font-code text-xs">{v.name}</dt>
              <dd className="mt-1 text-ink-2"><code className="text-xs">{v.value}</code>{v.description && <span className="mt-0.5 block"><Marked text={v.description} /></span>}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
