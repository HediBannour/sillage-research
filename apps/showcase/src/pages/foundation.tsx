import { Suspense, use, useState } from "react";
import { FluidSegmentedControl } from "@/interactions/fluid-segmented-control";
import { MorphingTabs } from "@/interactions/morphing-tabs";
import { loadDoc, type Doc } from "~/lib/catalog";
import { installOf } from "~/lib/copy";
import { cssFile, jsonFile, tailwindFile } from "~/lib/exports";
import { BASE } from "~/lib/lang";
import { paint } from "~/lib/paint";
import { hexOf, tokensOf, type Mode } from "~/lib/tokens";
import { useView } from "~/lib/view";
import { Button } from "~/ui/button";
import { Code, CopyButton, Line } from "~/ui/code";
import { Waiting } from "~/ui/waiting";

const LEGEND: { title: string; items: [token: string, role: string][] }[] = [
  { title: "Fonds", items: [["paper", "La page"], ["side", "La navigation"], ["surface", "Un panneau, une scène"], ["card", "Une carte interactive, un champ"], ["lift", "Survol, sélection douce"]] },
  { title: "Encres et traits", items: [["ink", "Texte"], ["ink-2", "Texte secondaire"], ["ink-3", "Précision, unité"], ["edge", "Bord d’un champ"], ["rule-strong", "Bordure au survol"], ["rule", "Séparation"]] },
  { title: "Action", items: [["mark", "Bouton principal, sélection, focus"], ["mark-hover", "Le même au survol"], ["on-mark", "Le texte posé dessus"], ["mark-wash", "Fond d’une ligne choisie"], ["note", "Passage cité"]] },
  { title: "Lumière des effets", items: [["ember", "Braise\u00a0: l’activité la plus forte"], ["amber", "Ambre\u00a0: le travail en cours"], ["day", "Jour\u00a0: le point le plus chaud"], ["ice", "Glace\u00a0: l’écoute, l’attente"]] },
  { title: "Données", items: [["series-1", "Série 1"], ["series-2", "Série 2"], ["series-3", "Série 3"], ["series-0", "Le reste, sans nom"]] },
  { title: "États", items: [["good", "Réussi"], ["good-wash", "Son fond"], ["warn", "À surveiller"], ["warn-wash", "Son fond"], ["bad", "En échec"], ["bad-wash", "Son fond"]] },
];
const DURATIONS: [string, string][] = [["tap", "Appui"], ["quick", "Sortie, survol"], ["base", "Entrée, déplacement"], ["slow", "Panneau"], ["scene", "Une scène par écran"]];
const EASES: [string, string][] = [["enter", "Arriver"], ["exit", "Partir"], ["move", "Se déplacer"], ["settle", "Se poser après un geste"]];
const TYPE: [string, string][] = [["3xl", "Titre"], ["2xl", "Titre de section"], ["xl", "Sous-titre"], ["lg", "Chapeau"], ["base", "Texte"], ["sm", "Interface"], ["xs", "Code"], ["label", "Sous une vignette"]];
const SHIFTS: [string, string][] = [["1", "Une puce, une infobulle"], ["2", "Un menu, une ligne"], ["3", "Une fenêtre"], ["4", "Une image, une page"]];

const values = new Map(tokensOf(cssFile).map((token) => [token.name, token]));
const valueOf = (name: string, mode: Mode) => values.get(name)?.[mode] ?? "";
/** « clamp(2.75rem, …, 5.5rem) » : seules ses deux bornes se lisent d'un coup d'œil. */
const sizeOf = (name: string) => valueOf(name, "dark").replace(/^clamp\(([\d.]+)rem,.+,\s*([\d.]+)rem\)$/, "$1–$2rem");

export function FoundationPage() {
  const [play, setPlay] = useState(false);
  const { mode } = useView();
  return (
    <div className="mx-auto max-w-[96rem] px-5 pt-10 pb-28 sm:px-8 sm:pt-16">
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div>
          <h1 className="title text-3xl">Principes</h1>
          <p className="mt-5 max-w-xl text-lg text-ink-2">L’interface reste noire, grise et blanche. La couleur vient des effets, des données et des états, jamais du décor.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyButton look="primary" text={cssFile} label="Copy CSS" name="Copy CSS, toutes les variables" />
          <CopyButton text={tailwindFile} label="Copy Tailwind" name="Copy Tailwind, toutes les variables" />
          <CopyButton text={() => jsonFile(mode)} label="Copy JSON" name="Copy JSON, toutes les variables" />
        </div>
      </header>

      <section className="mt-24">
        <h2 className="title text-2xl">Couleurs</h2>
        <p className="mt-3 max-w-prose text-ink-2">Chaque couleur a un emploi. Les contrastes sont calculés sur chaque fond, en sombre et en clair. Une valeur se copie d’un clic.</p>
        <div className="mt-8 grid gap-x-12 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
          {LEGEND.map((g) => (
            <div key={g.title}>
              <h3 className="font-medium">{g.title}</h3>
              <ul className="mt-3">
                {g.items.map(([token, role]) => {
                  const value = hexOf(valueOf(token, mode));
                  return (
                    <li key={token} className="flex items-center gap-4 border-t border-rule py-2.5 text-sm">
                      <span className="size-9 shrink-0 rounded-control border border-rule" style={{ background: `var(--sr-${token})` }} aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block">{role}</span>
                        <code className="text-xs text-ink-3">--sr-{token}</code>
                      </span>
                      <CopyButton look="quiet" text={value} label={value} name={`Copier ${value}, ${role}`} className="-me-3 min-h-8! px-3! font-code text-xs! font-normal!" />
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <h3 className="mt-10 font-medium">Une quantité, une seule teinte</h3>
        <div className="mt-3 flex overflow-hidden rounded-control">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <span key={n} className="flex h-16 flex-1 items-end p-2.5 text-sm tabular-nums" style={{ background: `var(--sr-depth-${n})`, color: `var(--sr-on-depth-${n})` }}>{n}</span>
          ))}
        </div>
      </section>

      <section className="mt-24 grid gap-x-16 gap-y-20 lg:grid-cols-2">
        <div className="min-w-0">
          <h2 className="title flex min-h-10 items-end text-2xl">Texte</h2>
          <ul className="mt-6 border-t border-rule">
            {TYPE.map(([size, role]) => (
              <li key={size} className="flex flex-wrap items-baseline gap-x-6 gap-y-1 border-b border-rule py-3">
                <span className={/xl/.test(size) ? "title" : size === "label" ? "label" : "leading-tight"} style={{ fontSize: `var(--sr-text-${size})` }}>{role}</span>
                <code className="ms-auto grid grid-cols-[2.5rem_5.5rem] text-xs text-ink-3">{size}<span className="text-end text-ink-2">{sizeOf(`text-${size}`)}</span></code>
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0">
          <div className="flex min-h-10 items-end justify-between gap-4">
            <h2 className="title text-2xl">Mouvement</h2>
            <Button onClick={() => setPlay(!play)}>Lancer</Button>
          </div>
          <ul className="mt-6 border-t border-rule">
            {[...DURATIONS.map(([d, role]) => ({ id: d, role, token: `dur-${d}`, time: `var(--sr-dur-${d})`, ease: "var(--sr-ease-move)" })), ...EASES.map(([e, role]) => ({ id: e, role, token: `ease-${e}`, time: "var(--sr-dur-slow)", ease: `var(--sr-ease-${e})` }))].map((m) => (
              <li key={m.id} className="grid grid-cols-[10rem_minmax(0,1fr)] items-center gap-4 border-b border-rule py-2.5 text-sm">
                <span>
                  <span className="block">{m.role}</span>
                  <code className="text-xs text-ink-3">{m.token}{m.token.startsWith("dur-") && <span className="ms-3 text-ink-2">{valueOf(m.token, mode)}</span>}</code>
                </span>
                <span className="block h-4 pe-4" aria-hidden="true">
                  <span className="block h-full transition-transform" style={{ transform: play ? "translateX(100%)" : "none", transitionDuration: m.time, transitionTimingFunction: m.ease }}>
                    <span className="block size-4 rounded-full bg-ink" />
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-24 grid gap-x-16 gap-y-20 lg:grid-cols-2">
        <div className="min-w-0">
          <h2 className="title text-2xl">Rayons</h2>
          <p className="mt-3 max-w-prose text-ink-2">Ils décroissent vers l’intérieur&nbsp;: un angle suit toujours celui qui l’entoure.</p>
          <Nest names={["panel", "control", "inner"]} />
        </div>
        <div className="min-w-0">
          <h2 className="title text-2xl">Distances</h2>
          <p className="mt-3 max-w-prose text-ink-2">Le chemin d’un élément qui entre, à sa vraie longueur. Il tombe à zéro en mouvement réduit.</p>
          <ul className="mt-6 border-t border-rule">
            {SHIFTS.map(([n, role]) => (
              <li key={n} className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-4 border-b border-rule py-3 text-sm">
                <span aria-hidden="true" className="h-3 rounded-[1px] bg-ink" style={{ width: valueOf(`shift-${n}`, mode) }} />
                <span>{role}</span>
                <code className="text-xs text-ink-3">shift-{n}<span className="ms-3 inline-block min-w-8 text-end text-ink-2">{valueOf(`shift-${n}`, mode)}</span></code>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-24">
        <h2 className="title text-2xl">Emporter les variables</h2>
        <p className="mt-3 mb-8 max-w-prose text-ink-2">Les mêmes valeurs, dans la forme que votre projet attend. Chaque pièce copiée apporte déjà celles qu’elle emploie.</p>
        <Take />
      </section>

      <div className="mt-28 grid gap-x-16 gap-y-20 min-[90rem]:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
        <Suspense fallback={<Waiting />}>
          <Text doc={loadDoc("motion")} />
          <Text doc={loadDoc("anti-slop")} />
        </Suspense>
      </div>
    </div>
  );
}

/** Chaque rayon dans celui qui le contient. */
function Nest({ names: [name, ...rest] }: { names: string[] }) {
  if (!name) return null;
  return (
    <div className="mt-6 border border-rule-strong bg-surface p-4 nth-2:mt-4 nth-2:bg-card" style={{ borderRadius: `var(--sr-radius-${name})` }}>
      <code className="text-xs text-ink-3">radius-{name}<span className="ms-3 text-ink-2">{valueOf(`radius-${name}`, "dark")}</span></code>
      <Nest names={rest} />
    </div>
  );
}

const TALL = "max-h-[34rem]";
/** Trois formes des mêmes variables, et la commande. */
function Take() {
  const page = useView();
  const [tab, setTab] = useState("css");
  const [own, setMode] = useState<Mode>();
  const mode = own ?? page.mode;
  const files = { css: cssFile, tailwind: tailwindFile, json: jsonFile(mode) };
  const address = (one: Mode) => `${BASE}/craft/${one}.tokens.json`;
  const tabs = [
    { id: "css", label: "CSS", content: <Code title="tokens.css" html={paint(files.css.trim())} className={`p-5 ${TALL}`} /> },
    { id: "tailwind", label: "Tailwind", content: <Code title="Variables et thème Tailwind" html={paint(files.tailwind.trim())} className={`p-5 ${TALL}`} /> },
    {
      id: "json",
      label: "JSON",
      content: (
        <>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-rule px-5 py-3">
            <FluidSegmentedControl label="Mode" options={[{ value: "dark", label: "Sombre" }, { value: "light", label: "Clair" }]} value={mode} onChange={setMode} />
            <p className="max-w-prose flex-1 basis-72 text-sm text-ink-2">Au format du <a href="https://www.designtokens.org/tr/2025.10/format/" className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink">Design Tokens Community Group</a>, version 2025.10. Il ne connaît pas les modes&nbsp;: c’est un fichier pour chacun.</p>
          </div>
          <Code title={`${mode}.tokens.json`} html={paint(files.json.trim())} className={`p-5 ${TALL}`} />
        </>
      ),
    },
    {
      id: "install",
      label: "Install",
      content: (
        <div className="grid gap-6 p-5 lg:grid-cols-2">
          <Line label="Toutes les variables, par la CLI shadcn" text={installOf("sillage-tokens")} />
          <Line label="Ou les couleurs de votre thème shadcn, pour toutes les pièces" text={installOf("sillage-shadcn")} />
          <p className="text-sm text-ink-2 lg:col-span-2">
            Les fichiers JSON ont aussi une adresse&nbsp;: <a href={address("dark")} className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink">mode sombre</a>, <a href={address("light")} className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink">mode clair</a>.
          </p>
        </div>
      ),
    },
  ];
  const copy = tab === "install" ? installOf("sillage-tokens") : files[tab as keyof typeof files];
  return <MorphingTabs label="Emporter les variables" tabs={tabs} value={tab} onChange={setTab} aside={<CopyButton look="quiet" text={copy} label="Copier" className="min-h-9! px-3!" />} />;
}

function Text({ doc }: { doc: Promise<Doc> }) {
  const { title, text, html } = use(doc);
  return (
    <section className="min-w-0">
      <div className="flex items-center justify-between gap-4">
        <h2 className="title text-2xl">{title}</h2>
        <CopyButton text={text} />
      </div>
      <div className="prose mt-6" dangerouslySetInnerHTML={{ __html: html }} />
    </section>
  );
}
