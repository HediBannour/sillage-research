import { Suspense, use, useState } from "react";
import { Link } from "wouter";
import { FluidSegmentedControl } from "@/interactions/fluid-segmented-control";
import { bench, benchSource, loadBench, type BenchCase } from "~/lib/bench";
import { catalog, loadDetail, type SkillDetail } from "~/lib/catalog";
import { skillPrompt } from "~/lib/copy";
import { FRENCH } from "~/lib/lang";
import { NotFound } from "~/pages/not-found";
import { CopyButton, Marked, Path } from "~/ui/code";
import { ItemLink } from "~/ui/link";
import { Ledger, PAGE_VIEWS, PageProof, RunPicker, VIEWS, type ProofView } from "~/ui/proof";
import { Waiting } from "~/ui/waiting";

export function SkillPage({ name }: { name: string }) {
  const detail = loadDetail<SkillDetail>("skills", name);
  if (!detail) return <NotFound what={`le skill «\u00a0${name}\u00a0»`} />;
  return (
    <Suspense fallback={<Waiting />}>
      <Item key={name} detail={detail} proof={loadBench(name)} />
    </Suspense>
  );
}

function Item({ detail, proof }: { detail: Promise<SkillDetail>; proof: Promise<BenchCase> | null }) {
  const item = use(detail);
  const score = bench.cases.find((c) => c.skill === item.name);
  const others = catalog.skills.filter((s) => s.domain === item.domain && s.name !== item.name);
  return (
    <article className="mx-auto max-w-[96rem] px-5 pt-8 pb-28 sm:px-8">
      <nav aria-label="Fil d’Ariane" className="label flex min-h-10 items-center gap-2">
        <Link href="/skills" className="press inline-flex items-center hover:text-ink">Skills</Link>
        <span aria-hidden="true" className="max-sm:hidden">/</span>
        <span className="truncate text-ink-3 normal-case max-sm:hidden">{item.path}</span>
      </nav>
      <header className="mt-6 flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div className="max-w-3xl">
          <h1 className="title text-3xl">{item.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-ink-2">{item.description.match(/^.+?[.](?=\s)/)?.[0]}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyButton look="primary" text={item.source} label="Copy SKILL.md" />
          <CopyButton text={() => skillPrompt(item)} label="Copy Prompt" />
        </div>
      </header>

      {proof && (
        <Suspense fallback={<Waiting className="min-h-96" />}>
          <Measured proof={proof} />
        </Suspense>
      )}

      <div className="mt-20 grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="prose min-w-0" dangerouslySetInnerHTML={{ __html: item.html }} />
        <aside className="text-sm lg:sticky lg:top-20 lg:self-start">
          <dl className="flex flex-col gap-4">
            <div>
              <dt className="font-medium">Dossier</dt>
              <dd className="mt-1 text-ink-2"><Path value={item.folder} /></dd>
            </div>
            {item.files.length > 0 && (
              <div>
                <dt className="font-medium">Fichiers joints</dt>
                {item.files.map((f) => (
                  <dd key={f.path} className="mt-1 text-ink-2"><Path value={f.path} /></dd>
                ))}
              </div>
            )}
            <div>
              <dt className="font-medium">Mesure</dt>
              <dd className="mt-1 text-ink-2 tabular-nums">{score ? `${score.without} critères sur ${score.total} sans, ${score.with} avec` : "Pas encore mesuré. Les cinq cas sont prêts."}</dd>
            </div>
            {others.length > 0 && <div>
              <dt className="font-medium">Même domaine</dt>
              {others.map((s) => (
                <dd key={s.name}>
                  <ItemLink href={`/skills/${s.name}`} className="inline-block py-1 text-ink-2 underline decoration-rule-strong underline-offset-4 hover:text-ink">{s.title}</ItemLink>
                </dd>
              ))}
            </div>}
          </dl>
        </aside>
      </div>

      <section className="mt-24">
        <h2 className="title text-2xl">Cinq cas pour l’évaluer</h2>
        <p className="mt-2 max-w-prose text-ink-2">Chaque critère se vérifie dans la réponse. Le cas piège contrôle que le skill sait ne pas s’appliquer.{FRENCH && " Ces cas sont écrits en français."}</p>
        <div className="mt-5 border-t border-rule">
          {item.cases.map((c) => (
            <details key={c.id} className="group border-b border-rule">
              <summary className="flex min-h-12 items-center gap-3 py-2 font-medium -outline-offset-2 marker:content-none [&::-webkit-details-marker]:hidden">
                <svg viewBox="0 0 16 16" className="size-4 shrink-0 text-ink-3 transition-[rotate] duration-(--sr-dur-quick) group-open:rotate-90 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
                <span lang={FRENCH}>{c.title}</span>
                {c.trap && <span className="font-normal text-ink-3">cas piège</span>}
              </summary>
              <div lang={FRENCH} className="grid gap-x-10 gap-y-4 ps-7 pb-6 lg:grid-cols-2">
                <div className="prose min-w-0 text-sm text-ink-2" dangerouslySetInnerHTML={{ __html: c.html }} />
                <ul className="flex list-disc flex-col gap-2 ps-4 text-sm marker:text-ink-3">
                  {c.criteria.map((k) => (
                    <li key={k.id}><Marked text={k.check} /></li>
                  ))}
                </ul>
              </div>
            </details>
          ))}
        </div>
      </section>
    </article>
  );
}

function Measured({ proof }: { proof: Promise<BenchCase> }) {
  const data = use(proof);
  const isPage = data.render === "html";
  const [view, setView] = useState<ProofView>(isPage ? "both" : "with");
  const [run, setRun] = useState(0);
  const answers = data.runs[run];
  if (!answers) return null;
  const passed = (arm: "without" | "with") => answers[arm].verdicts.filter((v) => v.pass).length;
  return (
    <section aria-labelledby="trial" className="mt-12">
      <h2 id="trial" className="sr-only">Essai mesuré</h2>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <FluidSegmentedControl label="Version montrée" options={isPage ? PAGE_VIEWS : VIEWS} value={view} onChange={setView} />
        <RunPicker count={data.runs.length} value={run} onChange={setRun} />
        <p className="text-ink-2 tabular-nums" aria-live="polite">
          <strong className="text-ink">{view === "both" ? `${passed("without")} puis ${passed("with")}` : passed(view)} sur {data.criteria.length}</strong> critères satisfaits
        </p>
      </div>
      {FRENCH && <p className="mt-3 max-w-prose text-sm text-ink-2">L’essai a été fait en français&nbsp;: la demande, les réponses et les critères sont dans cette langue.</p>}
      <div className={`mt-4 grid gap-x-10 gap-y-6 ${isPage ? "lg:grid-cols-[minmax(0,1fr)_24rem]" : "lg:grid-cols-[minmax(0,42rem)_minmax(0,1fr)]"}`}>
        {isPage || view === "both" ? (
          <PageProof run={answers} view={view} onView={setView} ratio={0.7} />
        ) : (
          <div tabIndex={0} role="region" aria-label="Réponse complète" className="max-h-[38rem] overflow-auto rounded-panel border border-rule bg-surface px-5 py-5 -outline-offset-2 sm:px-7">
            <div key={`${view}${run}`} lang={FRENCH} className="appear prose text-sm" dangerouslySetInnerHTML={{ __html: answers[view].html ?? "" }} />
          </div>
        )}
        <div className={`lg:overflow-auto ${isPage ? "lg:max-h-[44rem]" : "lg:max-h-[38rem]"}`} tabIndex={0} role="region" aria-label="Verdicts">
          <Ledger data={data} run={run} view={view} className="-mt-2.5" />
        </div>
      </div>
      <details className="mt-4 text-sm">
        <summary className="w-fit font-medium">Lire la demande envoyée</summary>
        <div lang={FRENCH} className="prose mt-3 text-sm text-ink-2" dangerouslySetInnerHTML={{ __html: data.asked }} />
      </details>
      <p className="mt-3 max-w-prose text-sm text-ink-3">{benchSource}</p>
    </section>
  );
}
