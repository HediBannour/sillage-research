import { Suspense, use, useEffect, useRef, useState, type AnchorHTMLAttributes, type CSSProperties, type ReactNode } from "react";
import { Link, useSearch } from "wouter";
import { catalog } from "~/lib/catalog";
import { BASE, LANG } from "~/lib/lang";
import { fetchSite, loadSite, loadSiteCode, sitePrompt, sites, type SiteDetail, type SiteEntry } from "~/lib/saas";
import { still } from "~/lib/view";
import { NotFound } from "~/pages/not-found";
import { Step } from "~/pages/piece";
import { Button } from "~/ui/button";
import { Clip } from "~/ui/clip";
import { CopyButton } from "~/ui/code";
import { Fact } from "~/ui/fact";
import { Chips, refine, SMALL } from "~/ui/gallery";
import { ItemLink } from "~/ui/link";
import { Preview } from "~/ui/preview";
import { Poster } from "~/ui/reel";
import { Screen } from "~/ui/screen";
import { Take } from "~/ui/take";
import { Waiting } from "~/ui/waiting";
import "~/styles/fonts.css";

const FACT = "underline decoration-rule-strong underline-offset-4 hover:decoration-ink";
const { heroes, moods } = catalog;
const groups = catalog.groups.saas;
/** Les filtres, tels qu'ils s'écrivent dans l'adresse. */
const FILTERS = [
  { param: "category", label: "Catégorie", names: groups, fits: (site: SiteEntry, id: string) => site.group === id },
  { param: "mood", label: "Ambiance", names: moods, fits: (site: SiteEntry, id: string) => site.moods.includes(id) },
  { param: "hero", label: "Hero", names: heroes, fits: (site: SiteEntry, id: string) => site.hero === id },
];

/** Les cent sites. Sans filtre, une famille après l'autre ; avec, les réponses à la suite. */
export function SitesPage() {
  const asked = new URLSearchParams(useSearch());
  const { label, line } = catalog.categories.saas;
  const [live, setLive] = useState<string>();
  const chosen = FILTERS.map(({ param, names, ...filter }) => ({ ...filter, param, names, value: Object.keys(names).find((id) => id === asked.get(param)) }));
  const list = sites.filter((site) => chosen.every(({ value, fits }) => !value || fits(site, value)));
  const filtered = chosen.some(({ value }) => value);
  // « 0 site » en français, « 0 sites » en anglais.
  const several = LANG === "en" ? list.length !== 1 : list.length > 1;
  const clear = () => refine((params) => FILTERS.forEach(({ param }) => params.delete(param)));
  const plates = (own: readonly SiteEntry[], eager = 0) => own.map((site, i) => <Plate key={site.name} site={site} eager={i < eager} live={live === site.name} onLive={(on) => setLive(on ? site.name : undefined)} />);
  return (
    <div className="mx-auto max-w-[96rem] px-5 pt-10 pb-28 sm:px-8 sm:pt-16">
      <h1 className="title text-3xl">{label}</h1>
      <p className="mt-5 max-w-2xl text-lg text-ink-2">{line}</p>
      <p className="mt-2 max-w-2xl text-ink-2 pointer-coarse:hidden">Passez la souris de gauche à droite sur un site&nbsp;: il défile sous vos yeux.</p>
      <div className="mt-10 grid gap-y-2.5">
        {chosen.map(({ param, label: name, names, value }) => (
          <div key={param} className="grid items-baseline gap-x-4 sm:grid-cols-[6.5rem_minmax(0,1fr)]">
            <p aria-hidden="true" className="label">{name}</p>
            <Chips label={name} param={param} names={names} chosen={value} className="max-sm:-mx-5 max-sm:overflow-x-auto max-sm:px-5 max-sm:[scrollbar-width:none] sm:flex-wrap [&>button]:shrink-0" />
          </div>
        ))}
        <div className="mt-1 flex min-h-10 flex-wrap items-center gap-x-4 sm:ps-[7.5rem]">
          <p aria-live="polite" className="label">{list.length} {several ? "sites" : "site"}</p>
          {filtered && <Button look="quiet" className="-ms-1 min-h-8! px-2.5!" onClick={clear}>Effacer les filtres</Button>}
        </div>
      </div>
      {filtered ? (
        <ul className="mt-6 grid gap-x-6 gap-y-11 md:grid-cols-2 xl:grid-cols-3">{plates(list, 3)}</ul>
      ) : (
        Object.entries(groups).map(([id, name], i) => {
          const own = list.filter((site) => site.group === id);
          return (
            <section key={id} aria-labelledby={`saas-${id}`} className="grid gap-x-6 gap-y-11 pt-16 md:grid-cols-2 xl:grid-cols-3">
              {/* Deux cases de texte et dix sites : trois colonnes ou deux, aucune rangée ne reste ouverte. */}
              <div className="md:col-span-2 xl:self-center">
                <h2 id={`saas-${id}`} className="title text-2xl">{name}</h2>
                <p className="mt-4 max-w-prose text-ink-2">Inspirés de {own.map((site) => site.inspired).join(", ")}.</p>
              </div>
              <ul className="contents">{plates(own, i === 0 ? 1 : 0)}</ul>
            </section>
          );
        })
      )}
      {list.length === 0 && <p className="mt-6 max-w-prose text-lg text-ink-2">Aucun des cent sites ne réunit ces filtres. Retirez-en un pour en voir d’autres.</p>}
    </div>
  );
}

function Plate({ site, eager = false, live, onLive }: { site: SiteEntry; eager?: boolean; live: boolean; onLive: (on: boolean) => void }) {
  const { name, title, line, back, inspired } = site;
  const src = `${BASE}/preview/saas/${name}`;
  return (
    <li className="plate min-w-0" style={{ "--plate": `plate-saas-${name}` } as CSSProperties}>
      <Screen
        src={src}
        film={`saas-${name}.webm`}
        back={back}
        live={live}
        onLive={onLive}
        poster={<Poster of="saas" name={name} eager={eager} sizes="(min-width: 80rem) 24rem, (min-width: 48rem) 45vw, 92vw" className="absolute inset-0 size-full object-cover object-top" />}
      >
        <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3">
          <h3 className="font-medium">
            <ItemLink href={`/saas/${name}`} className="outline-none after:absolute after:inset-0">{title}</ItemLink>
          </h3>
          {/* Au-dessus du lien : copier ne quitte pas la galerie. */}
          <div className="relative z-10 -me-2 flex">
            <CopyButton look="quiet" label="Code" name={`Copy Code, ${title}`} text={() => fetchSite(name, "code")} className={SMALL} />
            <CopyButton look="quiet" label="Prompt" name={`Copy Prompt, ${title}`} text={() => fetchSite(name, "prompt")} className={SMALL} />
            <a href={src} aria-label={`${title}, plein écran`} title="Plein écran" className="press grid min-h-8 w-8 place-items-center rounded-control text-ink-2 hover:bg-lift hover:text-ink pointer-coarse:min-h-11 pointer-coarse:w-11">
              <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth="1.5" aria-hidden="true"><path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9" /></svg>
            </a>
          </div>
          <p className="col-span-2 text-sm text-balance text-ink-2">{line}.</p>
          <p className="col-span-2 mt-1 text-sm text-ink-3">Inspiré de {inspired}</p>
        </div>
      </Screen>
    </li>
  );
}

export function SitePage({ name }: { name: string }) {
  const at = sites.findIndex((s) => s.name === name);
  const detail = loadSite(name);
  const before = sites[(at + sites.length - 1) % sites.length];
  const after = sites[(at + 1) % sites.length];
  if (at < 0 || !detail || !before || !after) return <NotFound what={`le site «\u00a0${name}\u00a0»`} />;
  const steps = (
    <span className="-me-2 flex items-center">
      <Step piece={{ href: `/saas/${before.name}`, title: before.title }} way="Précédente" />
      <Step piece={{ href: `/saas/${after.name}`, title: after.title }} way="Suivante" />
    </span>
  );
  return (
    <div className="mx-auto max-w-[96rem] px-5 pt-8 pb-28 sm:px-8">
      <Suspense fallback={<Waiting />}>
        <Item key={name} detail={detail} steps={steps} />
      </Suspense>
    </div>
  );
}

/** Les sections d'un site, sous les noms que leur donne aussi le prompt. */
const PARTS: Record<string, string> = { nav: "Navigation", hero: "Hero", demo: "Démonstration", proof: "Preuve", features: "Fonctions", plans: "Tarifs", faq: "Questions", end: "Appel final", foot: "Pied de page", extra: "Section signature" };

/** Mène l'aperçu à une section. Faux quand la page n'en a pas : le lien ouvre alors le site à cet endroit. */
type Go = (part: string) => boolean;
interface ToProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  site: string;
  part: string;
  go: Go;
}
const To = ({ site, part, go, ...rest }: ToProps) => (
  <a href={`${BASE}/preview/saas/${site}?part=${part}`} onClick={(e) => !e.metaKey && !e.ctrlKey && !e.shiftKey && go(part) && e.preventDefault()} {...rest} />
);

/** Replié, le panneau le reste d'un site à l'autre. */
let folded = false;

function Item({ detail, steps }: { detail: Promise<SiteDetail>; steps: ReactNode }) {
  const site = use(detail);
  const { name, title } = site;
  const frame = useRef<HTMLIFrameElement>(null);
  const [arrivals, setArrivals] = useState(0);
  const [shown, setShown] = useState<string>();
  const [open, setOpen] = useState(() => !folded);
  // La section que l'aperçu montre : la dernière dont le haut a passé le milieu du cadre.
  useEffect(() => {
    const view = frame.current?.contentWindow;
    if (!arrivals || !view) return;
    const read = () => {
      const parts = [...view.document.querySelectorAll<HTMLElement>("[data-part]")];
      const end = view.scrollY + view.innerHeight > view.document.documentElement.scrollHeight - 4;
      const at = end ? parts.at(-1) : parts.findLast((el) => el.getBoundingClientRect().top < view.innerHeight / 2);
      setShown(at?.dataset.part);
    };
    read();
    view.addEventListener("scroll", read, { passive: true });
    return () => view.removeEventListener("scroll", read);
  }, [arrivals]);
  const go: Go = (part) => {
    const target = frame.current?.contentDocument?.querySelector(`[data-part="${part}"]`);
    if (!target) return false;
    const behavior = still() ? "instant" : "smooth";
    target.scrollIntoView({ behavior });
    frame.current?.closest("section")?.scrollIntoView({ block: "nearest", behavior });
    return true;
  };
  const fold = () => {
    folded = open;
    setOpen(!open);
  };
  const code = () => fetchSite(name, "code");
  const prompt = () => fetchSite(name, "prompt");
  return (
    <article>
      <div className="flex items-center justify-between gap-4">
        <nav aria-label="Fil d’Ariane" className="label flex min-w-0 items-center gap-2">
          <Link href="/saas" className="press inline-flex items-center whitespace-nowrap hover:text-ink">{catalog.categories.saas.label}</Link>
          <span aria-hidden="true" className="text-ink-3">/</span>
          <Link href={`/saas?category=${site.group}`} className="press inline-flex min-w-0 items-center hover:text-ink"><span className="truncate">{groups[site.group]}</span></Link>
        </nav>
        {steps}
      </div>
      <header className="mt-5 mb-8 flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
        <div className="min-w-0">
          <h1 className="title text-3xl">{title}</h1>
          <p className="mt-3 text-lg text-ink-2">{site.line}.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyButton look="primary" label="Copy Prompt" text={prompt} />
          <CopyButton label="Copy Code" text={code} />
        </div>
      </header>
      <div className={`grid gap-4 ${open ? "xl:grid-cols-[minmax(0,1fr)_23rem]" : ""}`}>
        <Preview
          long
          src={`${BASE}/preview/saas/${name}`}
          title={title}
          frame={frame}
          onArrive={() => setArrivals((n) => n + 1)}
          poster={<Poster of="saas" name={name} eager sizes="(min-width: 64rem) 60rem, 100vw" className="absolute inset-0 size-full object-cover object-top" />}
          film={<Clip file={`saas-${name}.webm`} />}
          tail={
            <Button look="quiet" aria-expanded={open} aria-controls={open ? "breakdown" : undefined} onClick={fold} className="min-h-9! gap-2! px-3! aria-expanded:text-ink">
              <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth="1.5" aria-hidden="true">
                <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2" />
                <path d="M10 3v10" />
                {open && <path d="M10.5 3.5h3v9h-3z" className="fill-current stroke-none" />}
              </svg>
              Breakdown
            </Button>
          }
          foot={
            <nav aria-label="Sections du site" className="flex gap-1 overflow-x-auto border-t border-rule px-3 pt-2 pb-3 [scrollbar-width:none]">
              {site.outline.map(({ part }) => (
                <To
                  key={part}
                  site={name}
                  part={part}
                  go={go}
                  aria-current={shown === part ? "true" : undefined}
                  className="flex-1 border-t-2 border-rule px-1 pt-2 pb-1 text-center text-xs whitespace-nowrap text-ink-2 -outline-offset-2 transition-colors duration-(--sr-dur-quick) hover:border-edge hover:text-ink aria-current:border-ink aria-current:text-ink"
                >
                  {PARTS[part]}
                </To>
              ))}
            </nav>
          }
        />
        {open && <Breakdown site={site} go={go} code={code} prompt={prompt} />}
      </div>
      <div className="mt-20 grid gap-x-16 gap-y-16 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <section>
          <h2 className="title text-xl">De haut en bas</h2>
          <ol className="mt-6">
            {site.outline.map((one) => (
              <li key={one.part} className="grid gap-x-6 gap-y-1 border-t border-rule py-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
                <span><To site={name} part={one.part} go={go} className={`text-ink-2 hover:text-ink ${FACT}`}>{PARTS[one.part]}</To></span>
                <div className="max-w-prose">
                  {one.title && <p className="font-medium">{one.title}</p>}
                  {one.text && <p className="text-ink-2">{one.text}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h2 className="title text-xl">Repères</h2>
          <dl className="mt-6 grid gap-5 text-sm">
            <Fact name={site.fonts.length > 1 ? "Polices" : "Police"}>
              <ul className="grid gap-3">
                {site.fonts.map((f) => (
                  <li key={f.family}>
                    <span className="block text-2xl leading-tight" style={{ fontFamily: `"${f.family}"` }}>{f.name}</span>
                    <span className="text-ink-2">{f.role}. Licence SIL Open Font.</span>
                  </li>
                ))}
              </ul>
            </Fact>
            <Fact name="Paquets à installer">{site.dependencies.join(", ")}</Fact>
            <Fact name="Licence"><a href="/LICENSE.txt" className={FACT}>MIT</a>, y compris pour un projet vendu.</Fact>
            <Fact name="Contenu">Le nom, les clients, les prix et les avis sont inventés. Remplacez-les avant de publier.</Fact>
          </dl>
        </section>
      </div>
      <div className="mt-20">
        <Take
          label="Récupérer le site"
          name={name}
          item={`saas-${name}`}
          dependencies={site.dependencies}
          said={["Le site et ses polices", "Ou ses polices, avec le code copié"]}
          load={() => loadSiteCode(name)}
          promptOf={(text) => sitePrompt(site, text)}
          copy={(what) => fetchSite(name, what)}
        />
      </div>
      <Near site={site} />
    </article>
  );
}

const Block = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-t border-rule pt-5">
    <h3 className="font-medium">{title}</h3>
    {children}
  </section>
);
const Trait = ({ name, children }: { name: string; children: ReactNode }) => (
  <div>
    <dt className="text-ink-3">{name}</dt>
    <dd className="mt-0.5">{children}</dd>
  </div>
);
/** Une étiquette qui mène aux sites qui la portent. */
const Tag = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link href={`/saas?${to}`} className="press inline-flex min-h-7 items-center rounded-control border border-rule px-2.5 text-ink-2 hover:border-edge hover:text-ink pointer-coarse:min-h-11">{children}</Link>
);

/** L'analyse du site, à côté de lui : d'où il vient, pourquoi il fonctionne, de quoi il est fait, pour qui. Une section citée s'ouvre dans l'aperçu. */
function Breakdown({ site, go, code, prompt }: { site: SiteDetail; go: Go; code: () => Promise<string>; prompt: () => Promise<string> }) {
  return (
    <aside id="breakdown" aria-labelledby="breakdown-title" className="min-w-0 xl:relative">
      <div className="flex flex-col overflow-hidden rounded-panel border border-rule bg-surface xl:absolute xl:inset-0">
        <div className="grid min-h-0 flex-1 content-start gap-6 overflow-y-auto overscroll-contain p-5 [scrollbar-width:thin] md:max-xl:grid-cols-2">
          <div className="md:max-xl:col-span-2">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id="breakdown-title" className="title text-xl">Breakdown</h2>
              <p className="text-sm text-ink-2">Inspiré de <a href={site.inspired.href} target="_blank" rel="noreferrer" className={`text-ink ${FACT}`}>{site.inspired.name}<span className="sr-only">, dans un nouvel onglet</span></a></p>
            </div>
            <p className="mt-3 max-w-prose text-sm text-ink-2">{site.summary}</p>
          </div>
          <Block title="Pourquoi ce design fonctionne">
            <ul className="mt-3 grid gap-4 text-sm">
              {site.principles.map((one) => (
                <li key={one.title}>
                  <To site={site.name} part={one.part} go={go} className={FACT}>{one.title}</To>
                  <p className="mt-1 text-ink-2">{one.text}</p>
                </li>
              ))}
            </ul>
          </Block>
          <Block title="Direction artistique">
            <Swatches list={site.palette} />
            <dl className="mt-4 grid gap-3.5 text-sm">
              <Trait name="Ambiance">
                {site.mood}
                <span className="mt-2 flex flex-wrap gap-1.5">{site.moods.map((id) => <Tag key={id} to={`mood=${id}`}>{moods[id]}</Tag>)}</span>
              </Trait>
              <Trait name="Hero"><Tag to={`hero=${site.hero}`}>{heroes[site.hero]}</Tag></Trait>
              <Trait name="Mouvement">{site.motion}</Trait>
            </dl>
          </Block>
          <Block title="Niche et cas d’usage">
            <p className="mt-3 text-sm">{site.niche}</p>
            <ul className="mt-3 grid list-disc gap-1.5 ps-4 text-sm text-ink-2 marker:text-ink-3">{site.uses.map((one) => <li key={one}>{one}</li>)}</ul>
          </Block>
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-rule p-3">
          <CopyButton look="primary" label="Copy Prompt" text={prompt} />
          <CopyButton label="Copy Code" text={code} />
        </div>
      </div>
    </aside>
  );
}

/** Le nuancier du site. La couleur que l'on désigne dit son rôle dessous, et se copie. */
function Swatches({ list }: { list: SiteDetail["palette"] }) {
  const [at, setAt] = useState(list.length - 2);
  const [copied, setCopied] = useState(false);
  const one = list[at];
  const take = (i: number, value: string) => {
    setAt(i);
    void navigator.clipboard.writeText(value).then(() => setCopied(true), () => undefined);
  };
  const point = (i: number) => {
    setAt(i);
    setCopied(false);
  };
  return (
    <div className="mt-3">
      <div className="flex h-14 overflow-hidden rounded-control border border-rule">
        {list.map(({ role, value }, i) => (
          <button key={role} type="button" aria-label={`Copier ${role}, ${value}`} onPointerEnter={() => point(i)} onFocus={() => point(i)} onClick={() => take(i, value)} style={{ background: value }} className={`min-w-0 -outline-offset-2 transition-[flex-grow] duration-(--sr-dur-base) ease-move ${i === at ? "grow-[2.4]" : "grow"}`} />
        ))}
      </div>
      <p aria-live="polite" className="mt-2 flex justify-between gap-3 text-sm">
        <span>{one?.role}</span>
        <span className="font-code text-xs leading-5 text-ink-2">{copied ? "Copié" : one?.value}</span>
      </p>
    </div>
  );
}

/** Trois sites proches, chacun d'une autre famille : la même façon de s'ouvrir d'abord, puis une ambiance en commun. */
function near(site: SiteDetail): SiteEntry[] {
  const close = (other: SiteEntry) => (other.hero === site.hero ? 2 : 0) + other.moods.filter((mood) => site.moods.includes(mood)).length;
  const seen = new Set([site.group]);
  return sites
    .toSorted((a, b) => close(b) - close(a))
    .filter(({ group }) => !seen.has(group) && seen.add(group))
    .slice(0, 3);
}
function Near({ site }: { site: SiteDetail }) {
  const [live, setLive] = useState<string>();
  return (
    <section aria-labelledby="near-title" className="mt-24">
      <h2 id="near-title" className="title text-xl">Dans le même esprit</h2>
      <ul className="mt-6 grid gap-x-6 gap-y-11 md:grid-cols-2 xl:grid-cols-3">
        {near(site).map((one) => <Plate key={one.name} site={one} live={live === one.name} onLive={(on) => setLive(on ? one.name : undefined)} />)}
      </ul>
    </section>
  );
}
