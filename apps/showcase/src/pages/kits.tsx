import { Suspense, use, useMemo, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { FluidSegmentedControl } from "@/interactions/fluid-segmented-control";
import { FileTree, treeOf } from "@/interactions/file-tree";
import { MorphingTabs } from "@/interactions/morphing-tabs";
import { catalog, loadDetail, type KitDetail, type KitEntry } from "~/lib/catalog";
import { installOf } from "~/lib/copy";
import { BASE, renderOf } from "~/lib/lang";
import { plainOf } from "~/lib/snippet";
import { NotFound } from "~/pages/not-found";
import { Step } from "~/pages/piece";
import { Clip } from "~/ui/clip";
import { Code, CopyButton, Line, Marked } from "~/ui/code";
import { ItemLink } from "~/ui/link";
import { Preview } from "~/ui/preview";
import { useView } from "~/lib/view";
import { Waiting } from "~/ui/waiting";

const FACT = "underline decoration-rule-strong underline-offset-4 hover:decoration-ink";

/** Les applications de départ, montrées en marche : chaque carte joue un parcours du kit. */
export function KitsPage() {
  const { label, line } = catalog.categories.kits;
  return (
    <div className="mx-auto max-w-[96rem] px-5 pt-10 pb-28 sm:px-8 sm:pt-16">
      <h1 className="title text-3xl">{label}</h1>
      <p className="mt-5 max-w-2xl text-lg text-ink-2">{line}</p>
      <ul className="mt-14 grid gap-x-6 gap-y-14 lg:grid-cols-2">
        {catalog.kits.map((kit, i) => <KitPlate key={kit.name} kit={kit} wide={i === 0} />)}
      </ul>
    </div>
  );
}

function KitPlate({ kit, wide }: { kit: KitEntry; wide: boolean }) {
  return (
    <li className={`group/kit relative ${wide ? "lg:col-span-2" : ""}`}>
      <div className="relative overflow-hidden rounded-panel border border-rule transition-colors duration-(--sr-dur-quick) group-hover/kit:border-rule-strong group-has-[a:focus-visible]/kit:border-ink">
        <img src={renderOf(`kit-${kit.name}.webp`)} alt="" width="1600" height="1000" loading={wide ? "eager" : "lazy"} decoding="async" className={`h-auto w-full bg-surface object-cover object-top ${wide ? "aspect-[16/10] lg:aspect-[2/1]" : "aspect-[16/10]"}`} />
        <Clip file={`kit-${kit.name}.webm`} />
      </div>
      <h2 className="mt-5 text-lg font-medium">
        <ItemLink href={`/kits/${kit.name}`} className="outline-none after:absolute after:inset-0">{kit.title}</ItemLink>
      </h2>
      <p className="mt-1 max-w-prose text-ink-2">{kit.line}.</p>
    </li>
  );
}

export function KitPage({ name }: { name: string }) {
  const { kits } = catalog;
  const at = kits.findIndex((k) => k.name === name);
  const detail = loadDetail<KitDetail>("kits", name);
  const before = kits[(at + kits.length - 1) % kits.length];
  const after = kits[(at + 1) % kits.length];
  if (at < 0 || !detail || !before || !after) return <NotFound what={`le kit «\u00a0${name}\u00a0»`} />;
  const steps = (
    <span className="-me-2 flex items-center">
      <Step piece={{ href: `/kits/${before.name}`, title: before.title }} way="Précédente" />
      <Step piece={{ href: `/kits/${after.name}`, title: after.title }} way="Suivante" />
    </span>
  );
  return (
    <div className="mx-auto max-w-[96rem] px-5 pt-8 pb-28 sm:px-8">
      <Suspense fallback={<Waiting />}>
        <Item key={name} name={name} detail={detail} steps={steps} />
      </Suspense>
    </div>
  );
}

function Item({ name, detail, steps }: { name: string; detail: Promise<KitDetail>; steps: ReactNode }) {
  const kit = use(detail);
  const [state, setState] = useState(kit.states[0]?.id ?? "live");
  const { mode } = useView();
  const prompt = kit.prompt.replace("{{reglages}}", kit.states.find((s) => s.id === state)?.label.toLowerCase() ?? "");
  return (
    <article>
      <div className="flex items-center justify-between gap-4">
        <nav aria-label="Fil d’Ariane" className="label">
          <Link href="/kits" className="press inline-flex items-center whitespace-nowrap hover:text-ink">{catalog.categories.kits.label}</Link>
        </nav>
        {steps}
      </div>
      <header className="mt-6 mb-10 flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div className="max-w-3xl">
          <h1 className="title text-3xl">{kit.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-ink-2">{kit.summary}</p>
        </div>
        <div className="flex gap-2">
          <CopyButton look="primary" label="Copy Prompt" text={prompt} />
          <CopyButton label="Copy Install" text={installOf(`kit-${name}`)} />
        </div>
      </header>
      <Preview
        src={`${BASE}/preview/kits/${name}?state=${state}`}
        title={kit.title}
        lead={<FluidSegmentedControl label="Situation" options={kit.states.map((s) => ({ value: s.id, label: s.label }))} value={state} onChange={setState} />}
        // L'affiche est une photo du kit, large et sombre : ailleurs, elle annoncerait autre chose que ce qui vient.
        poster={mode === "dark" && <img src={renderOf(`kit-${name}.webp`)} alt="" width="1600" height="1000" className="absolute inset-0 size-full object-cover object-top max-sm:hidden" />}
      />
      <div className="mt-6">
        <Take name={name} kit={kit} prompt={prompt} />
      </div>
      <div className="mt-20 grid gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section>
          <h2 className="title text-xl">Mise en route</h2>
          <ol className="mt-6 grid max-w-prose gap-5">
            {kit.launch.map((step, i) => (
              <li key={step} className="grid grid-cols-[2rem_minmax(0,1fr)]">
                <span aria-hidden="true" className="text-ink-3 tabular-nums">{i + 1}</span>
                <span><Marked text={step} /></span>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h2 className="title text-xl">Monté avec</h2>
          <ul className="mt-6 grid gap-2 text-sm">
            {kit.components.map((path) => (
              <li key={path}>
                <Link href={`/${path}`} className={FACT}>{catalog.components.find((c) => path.endsWith(`/${c.name}`))?.title ?? path}</Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 border-t border-rule pt-5 text-sm text-ink-2">
            Licence MIT. Aucune dépendance en dehors de React et de ces composants. <a href="/LICENSE.txt" className={`text-ink ${FACT}`}>Texte de la licence</a>
          </p>
        </section>
      </div>
    </article>
  );
}

/** Les fichiers du kit, le prompt et la commande. */
function Take({ name, kit, prompt }: { name: string; kit: KitDetail; prompt: string }) {
  const [tab, setTab] = useState("files");
  const [open, setOpen] = useState("app.tsx");
  const nodes = useMemo(() => treeOf(kit.files.map((f) => f.name)), [kit]);
  const file = kit.files.find((f) => f.name === open) ?? kit.files[0];
  const install = installOf(`kit-${name}`);
  const tabs = [
    {
      id: "files",
      label: "Fichiers",
      content: (
        <div className="grid lg:grid-cols-[15rem_minmax(0,1fr)]">
          <div className="border-rule p-3 max-lg:border-b lg:border-e">
            <FileTree label="Fichiers du kit" nodes={nodes} value={file?.name} onChange={(path) => kit.files.some((f) => f.name === path) && setOpen(path)} />
          </div>
          {file && <Code key={file.name} title={file.name} html={file.html} className="h-[34rem] p-5" />}
        </div>
      ),
    },
    { id: "prompt", label: "Prompt", content: <pre tabIndex={0} role="region" aria-label="Prompt pour l’agent" className="max-h-[36rem] overflow-auto p-5 font-code text-xs leading-relaxed whitespace-pre-wrap text-ink-2 -outline-offset-2">{prompt}</pre> },
    {
      id: "install",
      label: "Install",
      content: (
        <div className="grid gap-6 p-5 lg:grid-cols-2">
          <Line label="Le kit, ses composants et les variables" text={install} />
          <Line label="Ou le dossier, dans le dépôt" text={kit.folder} />
        </div>
      ),
    },
  ];
  const copy = tab === "prompt" ? prompt : tab === "install" ? install : () => plainOf(file?.html ?? "");
  return <MorphingTabs label="Récupérer le kit" tabs={tabs} value={tab} onChange={setTab} aside={<CopyButton look="quiet" text={copy} label={tab === "files" ? "Copy Code" : "Copier"} className="min-h-9! px-3!" />} />;
}
