import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { useSearch } from "wouter";
import { MorphingTabs } from "@/interactions/morphing-tabs";
import type { PieceDetail, UxDemo } from "~/lib/catalog";
import { brandCss, useBrand } from "~/lib/brand";
import { codeOf, installOf, paintedBody, promptOf, type Mode } from "~/lib/copy";
import { fromAddress, initialValues, markupOf, remainingControls, settle, toAddress, varsOf, type AnyValues, type Demo } from "~/lib/demo";
import { paint } from "~/lib/paint";
import { pickOf, retune, togglePick, usePicks } from "~/lib/selection";
import { tongue } from "~/lib/tongue";
import { headOf, tunedCss } from "~/lib/snippet";
import { useView } from "~/lib/view";
import { Button } from "~/ui/button";
import { Code, CopyButton, Line } from "~/ui/code";
import { Fields, Switch, TongueField } from "~/ui/fields";
import { PickIcon } from "~/ui/pick-icon";
import { Safe } from "~/ui/waiting";

const MIN = 280;
const same = (a: AnyValues, b: Partial<AnyValues>) => Object.entries(b).every(([key, value]) => a[key] === value);

/** Tout ce que la page et les boutons partagent : un seul jeu de réglages. */
export interface Desk {
  item: PieceDetail;
  demo: Demo;
  values: AnyValues;
  setValues: (values: AnyValues) => void;
  mode: Mode;
  setMode: (mode: Mode) => void;
  /** Réglages de départ : ceux du composant, ou ceux de la démo commentée. */
  start: AnyValues;
  ux?: UxDemo;
}
/** `addressed` : les réglages s'écrivent dans l'adresse. Le lien les partage, le retour en arrière les retrouve. */
export function useDesk(item: PieceDetail, demo: Demo, { ux, addressed = true }: { ux?: UxDemo; addressed?: boolean } = {}): Desk {
  const page = useView();
  const search = useSearch();
  const [start] = useState<AnyValues>(() => ({ ...initialValues(demo.controls), ...ux?.values }));
  // Une pièce déjà choisie rouvre à ses réglages, et la sélection suit ceux que l'on change ici. Un lien reçu passe devant.
  const [values, setOwn] = useState<AnyValues>(() => ({ ...start, ...settle(demo, pickOf(item.name)?.values), ...(addressed ? fromAddress(demo, search) : {}) }));
  useEffect(() => {
    if (!addressed) return;
    // Un curseur que l'on tire change cent fois par seconde ; Safari refuse d'écrire l'adresse aussi souvent.
    const timer = setTimeout(() => {
      const next = toAddress(demo, start, values, location.search);
      if (next !== location.search) history.replaceState(history.state, "", `${location.pathname}${next}${location.hash}`);
    }, 300);
    return () => clearTimeout(timer);
  }, [addressed, demo, start, values]);
  const [own, setMode] = useState<Mode | null>(null);
  const setValues = (next: AnyValues) => {
    setOwn(next);
    retune(item.name, next);
  };
  return { item, demo, values, setValues, mode: own ?? page.mode, setMode, start, ux };
}

/** Les deux copies, aux réglages affichés, et la sélection pour en réunir plusieurs. */
export function CopyPair({ desk, className = "" }: { desk: Desk; className?: string }) {
  const { item, demo, values, mode, ux } = desk;
  const picked = usePicks().some((p) => p.name === item.name);
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      <CopyButton look="primary" label="Copy Code" text={() => codeOf(item, demo, values, mode)} />
      <CopyButton label="Copy Prompt" text={() => promptOf(item, demo, values, mode, ux)} />
      <Button look="quiet" aria-pressed={picked} onClick={() => togglePick(item.name, values)} className="gap-1.5! px-3! aria-pressed:text-ink">
        <PickIcon on={picked} />
        Sélection
      </Button>
    </div>
  );
}

/** La scène et ses réglages. `stacked` : les réglages passent dessous, pour laisser la place à une fiche à côté. */
export function Studio({ desk, stacked = false }: { desk: Desk; stacked?: boolean }) {
  const { demo, values, setValues, mode, setMode, start } = desk;
  const page = useView();
  const [calm, setCalm] = useState(false);
  const always = page.motion === "reduce";
  const [rtl, setRtl] = useState(false);
  const [take, setTake] = useState(0);
  const has = Object.keys(demo.controls).length > 0;
  return (
    <section aria-label="Studio" className={`grid overflow-clip rounded-panel border border-rule ${stacked ? "" : "xl:grid-cols-[minmax(0,1fr)_19rem]"}`}>
      {/* Une pièce porte souvent un titre de niveau 3 : il lui faut un titre au-dessus. */}
      <h2 className="sr-only">La pièce en marche</h2>
      <Frame key={take} mode={mode === page.mode ? undefined : mode} calm={calm || always} rtl={rtl} fill={demo.fill ?? false} beside={!stacked}>
        <Safe resetKey={JSON.stringify(values)}>
          <div className={demo.fill ? "flex size-full" : "contents"} style={calm || always ? undefined : varsOf(demo, values)}>
            {demo.render(values)}
          </div>
        </Safe>
      </Frame>
      {/* Au clavier, un réglage atteint ne reste pas caché sous la scène collée en haut. */}
      <div className={`border-rule bg-surface p-5 max-xl:**:scroll-mt-[70dvh] ${stacked ? "grid items-start gap-x-10 md:grid-cols-[minmax(0,1fr)_15rem]" : "flex flex-col xl:border-s"}`}>
        <div>
        <div className="flex min-h-8 items-center justify-between">
          <h2 className="label">Réglages</h2>
          <Button look="quiet" className="-me-2 min-h-8! px-2.5!" disabled={same(values, start)} onClick={() => setValues(start)}>Reset</Button>
        </div>
        {demo.presets && (
          <div className="mt-2 mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Réglages prêts">
            {demo.presets.map(({ label, set }) => (
              <button
                key={label}
                type="button"
                aria-pressed={same(values, set)}
                onClick={() => setValues({ ...values, ...set })}
                className="press min-h-8 rounded-control border border-rule px-2.5 text-sm text-ink-2 hover:border-rule-strong hover:text-ink aria-pressed:border-ink aria-pressed:text-ink"
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {has ? <Fields controls={remainingControls(demo)} values={values} onChange={setValues} /> : <p className="mt-1 text-sm text-ink-2">Aucun réglage&nbsp;: la pièce se manipule directement.</p>}
        </div>
        <div className={stacked ? "max-md:pt-5" : "mt-auto pt-5"}>
          <div className={stacked ? "" : "border-t border-rule pt-3"}>
            <Switch label="Fond clair" checked={mode === "light"} onChange={(on) => setMode(on ? "light" : "dark")} />
            <Switch label="Mouvement réduit" checked={calm || always} disabled={always} onChange={setCalm} />
            <Switch label="Droite à gauche" checked={rtl} onChange={setRtl} />
            <div className="-ms-4 flex flex-wrap">
              <Button look="quiet" className="min-h-10!" onClick={() => setTake(take + 1)}>Rejouer</Button>
              <CopyButton look="quiet" label="Copier le lien" className="min-h-10!" text={() => `${location.origin}${location.pathname}${toAddress(demo, start, values, location.search)}`} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Un lien d'exemple ne mène nulle part : la scène le retient, sauf s'il désigne une partie d'elle-même. */
const hold = (e: MouseEvent<HTMLElement>) => {
  const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
  if (!link || link.origin !== location.origin) return;
  const part = link.pathname === location.pathname && link.hash ? document.getElementById(decodeURIComponent(link.hash.slice(1))) : null;
  if (!e.currentTarget.contains(part)) e.preventDefault();
};

/** Scène d'essai : le composant réel, dans une largeur et une lumière choisies. Sans `mode`, elle suit celle de la page. `beside` : les réglages se tiennent à côté dès que la place le permet. */
function Frame({ mode, calm, rtl, fill, beside, children }: { mode: Mode | undefined; calm: boolean; rtl: boolean; fill: boolean; beside: boolean; children: React.ReactNode }) {
  const [width, setWidth] = useState<number | null>(null);
  const [room, setRoom] = useState(0);
  // Quand les réglages passent dessous, la scène reste en vue pendant qu'on les change. Plus haute que cela, elle les cacherait.
  const [stays, setStays] = useState(false);
  const from = useRef<{ x: number; width: number } | null>(null);
  const measure = (el: HTMLDivElement | null) => {
    if (!el) return;
    const observer = new ResizeObserver(() => {
      setRoom(Math.floor(el.clientWidth));
      setStays(el.clientHeight < innerHeight * 0.64);
    });
    observer.observe(el);
    return () => observer.disconnect();
  };
  const shown = Math.min(width ?? room, room);
  const clamp = (w: number) => setWidth(w >= room - 4 ? null : Math.max(MIN, Math.round(w)));
  const grab = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    from.current = { x: e.clientX, width: shown };
  };
  // La scène est centrée : elle perd autant de chaque côté, le geste compte donc double.
  const pull = (e: PointerEvent<HTMLDivElement>) => from.current && clamp(from.current.width + (e.clientX - from.current.x) * 2);
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -20, ArrowRight: 20 }[e.key];
    if (step) clamp(shown + step);
    else if (e.key === "Home") clamp(MIN);
    else if (e.key === "End") setWidth(null);
    else return;
    e.preventDefault();
  };
  return (
    <div ref={measure} className={`min-w-0 border-b border-rule bg-surface ${beside ? "xl:border-b-0" : ""} ${stays ? `sticky top-14 z-10 ${beside ? "xl:static" : ""}` : "relative"}`}>
      <div className="relative mx-auto h-full" style={{ width: width === null ? "100%" : shown }}>
        <div
          data-mode={mode}
          data-motion={calm ? "reduce" : undefined}
          dir={rtl ? "rtl" : undefined}
          onClickCapture={hold}
          className={`piece-stage branded flex h-full min-h-[min(38rem,58svh)] lg:min-h-[min(38rem,72svh)] overflow-auto bg-paper font-sans text-base text-ink ${fill ? "" : "items-center justify-center p-6 sm:p-12"}`}
        >
          {children}
        </div>
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Largeur de l’aperçu, en pixels"
          aria-valuenow={shown}
          aria-valuemin={MIN}
          aria-valuemax={room}
          tabIndex={0}
          onPointerDown={grab}
          onPointerMove={pull}
          onPointerUp={() => (from.current = null)}
          onPointerCancel={() => (from.current = null)}
          onKeyDown={keys}
          onDoubleClick={() => setWidth(null)}
          className="group absolute inset-y-0 end-0 z-10 hidden w-5 cursor-ew-resize touch-none items-center justify-center outline-none pointer-fine:flex"
        >
          <span className="h-10 w-1 rounded-full bg-rule-strong transition-colors duration-(--sr-dur-quick) group-hover:bg-ink group-focus-visible:bg-ink group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-mark" />
          {width !== null && <output className="label absolute end-6 bottom-3 rounded-inner bg-card px-2 py-1 whitespace-nowrap">{shown} px</output>}
        </div>
      </div>
    </div>
  );
}

const TALL = "max-h-[34rem]";

/** Code, prompt et installation : trois sorties du même réglage. */
export function Outputs({ desk }: { desk: Desk }) {
  const [tab, setTab] = useState("code");
  const { item, demo, values, mode, ux } = desk;
  // Lues ici pour que les trois sorties suivent la marque et la langue pendant qu'on les choisit.
  useBrand();
  tongue.use();
  const sheet = brandCss();
  const prompt = promptOf(item, demo, values, mode, ux);
  const tabs = [
    {
      id: "code",
      label: "Code",
      content:
        item.kind === "components" ? (
          <Code
            title={`${item.export}, fichier complet`}
            html={paint(headOf(item, demo.usage?.(values) ?? { jsx: "" }, mode)) + paintedBody(item)}
            className={`p-5 [&>pre+pre]:mt-5 ${TALL}`}
          />
        ) : (
          <div className="grid lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <Code title="transition.css" html={paint(tunedCss(item.css, varsOf(demo, values)).trim())} className={`p-5 ${TALL}`} />
            <Code title="Structure HTML" html={demo.attributes ? paint(markupOf(item.markup, demo, values)) : item.markupHtml} className={`border-t border-rule p-5 xl:border-s xl:border-t-0 ${TALL}`} />
          </div>
        ),
    },
    {
      id: "prompt",
      label: "Prompt",
      content: (
        <pre tabIndex={0} role="region" aria-label="Prompt pour l’agent" className={`overflow-auto p-5 font-code text-xs leading-relaxed whitespace-pre-wrap text-ink-2 -outline-offset-2 ${TALL}`}>
          {prompt}
        </pre>
      ),
    },
    {
      id: "install",
      label: "Install",
      content: (
        <div className="grid gap-6 p-5 lg:grid-cols-2">
          <Line label="Avec la CLI shadcn" text={installOf(item.name)} />
          <Line label="Dans le dépôt" text={item.path} />
          <p className="max-w-prose text-sm text-ink-2 lg:col-span-2">
            {item.kind === "components" ? (
              <>
                La commande installe aussi les variables <code>--sr-*</code>, partagées par toutes les pièces.
                {item.shared.length > 0 && <> Le fichier du dépôt importe {item.shared.map((f, i) => <span key={f}>{i > 0 && " et "}<code>{f.replace("packages/ui/", "")}</code></span>)}.</>}
                {" "}Pour un seul fichier sans rien d’autre, prenez l’onglet Code.
              </>
            ) : (
              "La commande dépose le fichier CSS dans src/sillage/transitions. À importer dans votre feuille principale."
            )}
          </p>
          {sheet && (
            <div className="lg:col-span-2">
              <div className="mb-2 flex items-center justify-between gap-4">
                <p className="label">Votre marque, à poser une fois dans votre feuille principale</p>
                <CopyButton look="quiet" text={sheet} name="Copier les variables de votre marque" className="min-h-9! px-3!" />
              </div>
              <Code title="Variables de votre marque" html={paint(sheet.trim())} className="max-h-72 rounded-control border border-rule bg-card p-4" />
            </div>
          )}
        </div>
      ),
    },
  ];
  // Une pièce sans texte est la même dans les deux langues : rien à choisir.
  const spoken = item.kind === "components" && item.english.length > 0;
  const copy = tab === "prompt" ? prompt : tab === "install" ? installOf(item.name) : () => codeOf(item, demo, values, mode);
  return <MorphingTabs label="Récupérer la pièce" tabs={spoken ? tabs.map((t) => ({ ...t, content: <><TongueField className="border-b border-rule px-5 py-1.5" />{t.content}</> })) : tabs} value={tab} onChange={setTab} aside={<CopyButton look="quiet" text={copy} label="Copier" className="min-h-9! px-3!" />} />;
}
