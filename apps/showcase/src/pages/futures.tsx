import { Suspense, use, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { catalog, loadDetail, type PageCode, type PageDetail, type PageEntry } from "~/lib/catalog";
import { fetchPage, pagePrompt } from "~/lib/copy";
import { BASE } from "~/lib/lang";
import { NotFound } from "~/pages/not-found";
import { Step } from "~/pages/piece";
import { Clip } from "~/ui/clip";
import { CopyButton } from "~/ui/code";
import { Fact } from "~/ui/fact";
import { ItemLink } from "~/ui/link";
import { Preview } from "~/ui/preview";
import { Poster } from "~/ui/reel";
import { Screen } from "~/ui/screen";
import { Take } from "~/ui/take";
import { Waiting } from "~/ui/waiting";
import "~/styles/fonts.css";

const FACT = "underline decoration-rule-strong underline-offset-4 hover:decoration-ink";
/** Les pages futuristes, rangées par domaine. Chaque carte joue son film ; celle que survole la souris devient la vraie page. */
export function FuturesPage() {
  const { label, line } = catalog.categories.pages;
  const [live, setLive] = useState<string>();
  const groups = Object.entries(catalog.groups.pages).map(([id, name]) => ({ id, name, list: catalog.pages.filter((p) => p.group === id) })).filter((g) => g.list.length > 0);
  return (
    <div className="mx-auto max-w-[96rem] px-5 pt-10 pb-28 sm:px-8 sm:pt-16">
      <h1 className="title text-3xl">{label}</h1>
      <p className="mt-5 max-w-2xl text-lg text-ink-2">{line}</p>
      <p className="mt-2 max-w-2xl text-ink-2 pointer-coarse:hidden">Passez la souris de gauche à droite sur une page&nbsp;: elle défile sous vos yeux.</p>
      {groups.map(({ id, name, list }, i) => (
        <section key={id} aria-labelledby={`pages-${id}`} className="pt-16">
          <h2 id={`pages-${id}`} className="title text-xl">{name}</h2>
          <ul className="mt-6 grid gap-x-6 gap-y-12 lg:grid-cols-2">
            {/* Un nombre impair laisserait un trou au bout de la dernière rangée. */}
            {list.map((page, n) => <Plate key={page.name} page={page} eager={i === 0 && n < 2} wide={n === 0 && list.length % 2 === 1} live={live === page.name} onLive={setLive} />)}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Plate({ page, eager, wide, live, onLive }: { page: PageEntry; eager: boolean; wide: boolean; live: boolean; onLive: (name: string | undefined) => void }) {
  const { name, title, line, niche, back } = page;
  const src = `${BASE}/preview/pages/${name}`;
  return (
    <li className={wide ? "lg:col-span-2" : ""}>
      <Screen
        src={src}
        film={`page-${name}.webm`}
        back={back}
        live={live}
        onLive={(on) => onLive(on ? name : undefined)}
        shape={wide ? "aspect-[16/10] lg:aspect-[2/1]" : undefined}
        poster={<Poster name={name} eager={eager} sizes={wide ? "(min-width: 64rem) 72rem, 100vw" : "(min-width: 64rem) 36rem, 100vw"} className="absolute inset-0 size-full object-cover object-top" />}
      >
        <h3 className="mt-4 text-lg font-medium">
          <ItemLink href={`/pages/${name}`} className="outline-none after:absolute after:inset-0">{title}</ItemLink>
        </h3>
        <p className="mt-1 max-w-prose text-ink-2">{line}.</p>
      </Screen>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <p className="text-sm text-ink-3">{niche}</p>
        <div className="-mx-3 flex">
          <a href={src} aria-label={`${title}, plein écran`} className="press inline-flex min-h-9 items-center rounded-control px-3 text-sm font-medium text-ink-2 hover:bg-lift hover:text-ink">Plein écran</a>
          <CopyButton look="quiet" label="Copy Code" name={`Copy Code, ${title}`} text={() => fetchPage(name, "code")} className="min-h-9! px-3!" />
          <CopyButton look="quiet" label="Copy Prompt" name={`Copy Prompt, ${title}`} text={() => fetchPage(name, "prompt")} className="min-h-9! px-3!" />
        </div>
      </div>
    </li>
  );
}

export function FuturePage({ name }: { name: string }) {
  const { pages } = catalog;
  const at = pages.findIndex((p) => p.name === name);
  const detail = loadDetail<PageDetail>("pages", name);
  const before = pages[(at + pages.length - 1) % pages.length];
  const after = pages[(at + 1) % pages.length];
  if (at < 0 || !detail || !before || !after) return <NotFound what={`la page «\u00a0${name}\u00a0»`} />;
  const steps = (
    <span className="-me-2 flex items-center">
      <Step piece={{ href: `/pages/${before.name}`, title: before.title }} way="Précédente" />
      <Step piece={{ href: `/pages/${after.name}`, title: after.title }} way="Suivante" />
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

const Points = ({ list }: { list: readonly string[] }) => (
  <ul className="mt-6 grid max-w-prose gap-4">
    {list.map((one) => <li key={one} className="border-t border-rule pt-4">{one}</li>)}
  </ul>
);

function Item({ name, detail, steps }: { name: string; detail: Promise<PageDetail>; steps: ReactNode }) {
  const page = use(detail);
  return (
    <article>
      <div className="flex items-center justify-between gap-4">
        <nav aria-label="Fil d’Ariane" className="label">
          <Link href="/pages" className="press inline-flex items-center whitespace-nowrap hover:text-ink">{catalog.categories.pages.label}</Link>
        </nav>
        {steps}
      </div>
      <header className="mt-6 mb-10 flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div className="max-w-3xl">
          <h1 className="title text-3xl">{page.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-ink-2">{page.summary}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyButton look="primary" label="Copy Prompt" text={() => fetchPage(name, "prompt")} />
          <CopyButton label="Copy Code" text={() => fetchPage(name, "code")} />
        </div>
      </header>
      <Preview long src={`${BASE}/preview/pages/${name}`} title={page.title} poster={<Poster name={name} eager sizes="(min-width: 64rem) 72rem, 100vw" className="absolute inset-0 size-full object-cover object-top" />} film={<Clip file={`page-${name}.webm`} />} />
      <div className="mt-20 grid gap-x-16 gap-y-16 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-16">
          <section>
            <h2 className="title text-xl">Direction artistique</h2>
            <p className="mt-6 max-w-prose text-lg">{page.direction}</p>
            <Palette list={page.palette} />
          </section>
          <section>
            <h2 className="title text-xl">Ce qui fait la page</h2>
            <Points list={page.craft} />
          </section>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-16">
          <section>
            <h2 className="title text-xl">À remplacer d’abord</h2>
            <Points list={page.change} />
          </section>
          <section>
            <h2 className="title text-xl">Repères</h2>
            <dl className="mt-6 grid gap-5 text-sm">
              <Fact name="Niche">{page.niche}</Fact>
              <Fact name={page.fonts.length > 1 ? "Polices" : "Police"}>
                <ul className="grid gap-3">
                  {page.fonts.map((f) => (
                    <li key={f.family}>
                      <span className="block text-2xl leading-tight" style={{ fontFamily: `"${f.family}"` }}>{f.name}</span>
                      <span className="text-ink-2">{f.role}. Licence SIL Open Font.</span>
                    </li>
                  ))}
                </ul>
              </Fact>
              <Fact name="Paquets à installer">{page.dependencies.join(", ")}</Fact>
              {page.sources.length > 0 && (
                <Fact name="Sources">
                  <ul className="grid gap-1">
                    {page.sources.map(({ label, href }) => <li key={href}><a href={href} target="_blank" rel="noreferrer" className={FACT}>{label}</a></li>)}
                  </ul>
                </Fact>
              )}
              <Fact name="Licence"><a href="/LICENSE.txt" className={FACT}>MIT</a>, y compris pour un projet vendu.</Fact>
            </dl>
          </section>
        </div>
      </div>
      <div className="mt-20">
        <Take
          label="Récupérer la page"
          name={name}
          item={`page-${name}`}
          dependencies={page.dependencies}
          said={["La page, ses outils et ses polices", "Ou ses paquets, avec le code copié"]}
          load={() => loadDetail<PageCode>("code", name)}
          promptOf={(code) => pagePrompt(page, code)}
          copy={(what) => fetchPage(name, what)}
        />
      </div>
    </article>
  );
}

/** Les couleurs de la page, côte à côte comme sur un nuancier. Chacune se copie. */
function Palette({ list }: { list: PageDetail["palette"] }) {
  return (
    <ul className="relative mt-8 grid gap-px overflow-hidden rounded-panel border border-rule max-sm:grid-cols-[minmax(0,1fr)] sm:grid-flow-col sm:auto-cols-fr">
      {list.map(({ role, value }) => (
        <li key={role} className="flex items-center sm:block">
          <span aria-hidden="true" className="block h-14 w-20 sm:h-28 sm:w-full" style={{ background: value }} />
          <span className="flex min-w-0 flex-1 items-center justify-between gap-2 ps-4 pe-1 sm:block sm:px-3 sm:py-3">
            <span className="block truncate text-sm">{role}</span>
            <CopyButton look="quiet" label={value} name={`Copier ${value}`} text={value} className="min-h-8! px-3! font-code text-xs! font-normal! sm:-ms-3" />
          </span>
        </li>
      ))}
    </ul>
  );
}
