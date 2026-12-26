import { Suspense, use, useEffect, useRef, useState } from "react";
import { MorphingTabs } from "@/interactions/morphing-tabs";
import type { PageCode } from "~/lib/catalog";
import { installOf } from "~/lib/copy";
import { BASE } from "~/lib/lang";
import { plainOf } from "~/lib/snippet";
import { Code, CopyButton, Line } from "~/ui/code";
import { Safe, Waiting } from "~/ui/waiting";

interface TakeProps {
  /** Ce que l'on récupère, pour qui l'entend. */
  label: string;
  /** Son fichier, sans son extension. */
  name: string;
  /** Sa fiche dans le registre. */
  item: string;
  dependencies: readonly string[];
  /** Ce que pose chacune des deux commandes. */
  said: [whole: string, packages: string];
  load: () => Promise<PageCode> | null;
  /** La demande pour un agent, le code compris. */
  promptOf: (code: string) => string;
  /** La copie, code ou prompt. */
  copy: (what: "code" | "prompt") => Promise<string>;
}

/** Une page entière à emporter : le code en un fichier, le prompt et la commande. Le code pèse plus que tout le reste de la fiche : il arrive quand on s'en approche. */
export function Take({ label, name, item, dependencies, said, load, promptOf, copy }: TakeProps) {
  const [tab, setTab] = useState("code");
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    const watch = new IntersectionObserver(([e]) => e?.isIntersecting && setNear(true), { rootMargin: "100% 0px" });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  const code = near ? load() : null;
  const shown = (as: "code" | "prompt") => <Safe><Suspense fallback={<Waiting className="h-[36rem]" />}>{code ? <Text name={name} code={code} as={as} promptOf={promptOf} /> : <Later item={item} />}</Suspense></Safe>;
  const install = installOf(item);
  const tabs = [
    { id: "code", label: "Code", content: shown("code") },
    { id: "prompt", label: "Prompt", content: shown("prompt") },
    {
      id: "install",
      label: "Install",
      content: (
        <div className="grid gap-6 p-5 lg:grid-cols-2">
          <Line label={said[0]} text={install} />
          <Line label={said[1]} text={`npm install ${dependencies.join(" ")}`} />
        </div>
      ),
    },
  ];
  return (
    <div ref={box}>
      <MorphingTabs label={label} tabs={tabs} value={tab} onChange={setTab} aside={<CopyButton look="quiet" text={tab === "install" ? install : () => copy(tab === "code" ? "code" : "prompt")} label={tab === "code" ? "Copy Code" : "Copier"} className="min-h-9! px-3!" />} />
    </div>
  );
}

/** Le code de la page, ou le prompt qui le porte. */
function Text({ name, code, as, promptOf }: { name: string; code: Promise<PageCode>; as: "code" | "prompt"; promptOf: (code: string) => string }) {
  const { html } = use(code);
  if (as === "code") return <Code title={`${name}.tsx`} html={html} className="h-[36rem] p-5" />;
  return <pre tabIndex={0} role="region" aria-label="Prompt pour l’agent" className="h-[36rem] overflow-auto p-5 font-code text-xs leading-relaxed whitespace-pre-wrap text-ink-2 -outline-offset-2">{promptOf(plainOf(html))}</pre>;
}

/** La place du code avant qu'il arrive : rien ne bouge ensuite. Qui lit la page sans script le trouve dans le registre. */
const Later = ({ item }: { item: string }) => (
  <div className="h-[36rem] p-5">
    <noscript><a href={`/registry/r/${BASE && "en/"}${item}.json`} className="underline decoration-rule-strong underline-offset-4 hover:decoration-ink">Le code de la page, au format du registre</a></noscript>
  </div>
);
