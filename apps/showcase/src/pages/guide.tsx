import { Suspense, use } from "react";
import { ModelStage } from "@/effects/model-stage";
import { loadDoc, type Doc, type GuideName } from "~/lib/catalog";
import { CopyButton } from "~/ui/code";
import { Waiting } from "~/ui/waiting";

/** Un guide écrit en Markdown dans docs/guides : la même source se lit sur GitHub et ici. */
export function GuidePage({ name }: { name: GuideName }) {
  return (
    <Suspense fallback={<Waiting />}>
      <Guide key={name} name={name} doc={loadDoc(name)} />
    </Suspense>
  );
}

function Guide({ name, doc }: { name: GuideName; doc: Promise<Doc> }) {
  const { title, summary, html, text, prompt = "" } = use(doc);
  return (
    <article className="mx-auto max-w-[96rem] px-5 pt-10 pb-28 sm:px-8 sm:pt-16">
      <header className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div className="max-w-3xl">
          <h1 className="title text-3xl">{title}</h1>
          <p className="mt-5 max-w-2xl text-lg text-ink-2" dangerouslySetInnerHTML={{ __html: summary ?? "" }} />
        </div>
        <div className="flex gap-2">
          <CopyButton look="primary" text={prompt} label="Copy Prompt" />
          <CopyButton text={text} label="Copy Guide" />
        </div>
      </header>
      {name === "blender" && <ModelStage src="/models/molette.glb" label="Molette de réglage en aluminium, repère orange" view={[-24, 30]} className="mt-10 h-[clamp(22rem,60svh,40rem)] rounded-panel border border-rule" />}
      <div className="mt-16 grid gap-x-20 gap-y-14 xl:grid-cols-[minmax(0,44rem)_minmax(0,1fr)]">
        <div className="prose min-w-0" dangerouslySetInnerHTML={{ __html: html }} />
        <section className="min-w-0 xl:sticky xl:top-22 xl:self-start" aria-labelledby="prompt-title">
          <h2 id="prompt-title" className="title text-xl">Le prompt, prêt à coller</h2>
          <pre tabIndex={0} className="mt-5 max-h-[70dvh] overflow-auto rounded-panel border border-rule bg-surface p-5 font-code text-xs leading-relaxed whitespace-pre-wrap text-ink-2">{prompt}</pre>
        </section>
      </div>
    </article>
  );
}
