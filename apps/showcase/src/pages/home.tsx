import { useState } from "react";
import { Link, useLocation } from "wouter";
import { SkillBenchmarkChart } from "@/charts/skill-benchmark-chart";
import { bench, benchRows, benchSource, benchTotal, type Arm } from "~/lib/bench";
import { catalog, origin, published, type Family, type Section } from "~/lib/catalog";
import { faq } from "~/lib/faq";
import { BASE } from "~/lib/lang";
import { CLAUDE_CODE, setMcp } from "~/lib/mcp";
import { prepare } from "~/lib/route";
import { Line } from "~/ui/code";
import { Gallery } from "~/ui/gallery";
import { Gesture } from "~/ui/gesture";
import { GitHubStar, TryMcp } from "~/ui/head-actions";
import { Live } from "~/ui/live";
import { Showroom } from "~/ui/showroom";
import { SiteWall } from "~/ui/site-wall";
import { Versus } from "~/ui/versus";
import { Wall } from "~/ui/wall";

const FACT = "underline decoration-rule-strong underline-offset-4 hover:decoration-ink";

export function HomePage() {
  return (
    <div className="mx-auto max-w-[96rem] px-5 pb-28 sm:px-8">
      <div className="grid gap-x-12 gap-y-7 pt-8 pb-9 sm:pt-10 min-[85rem]:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0">
          <a href="/LICENSE.txt" className="press inline-flex min-h-8 items-center rounded-control border border-rule-strong px-3 text-sm hover:border-edge hover:bg-lift">100% Free &amp; Open Source · MIT</a>
          <h1 className="title mt-5 text-3xl">Tout est ouvert.<br />Tout se copie.</h1>
          <p className="mt-5 text-ink-2 sm:text-lg">{catalog.counts.saas} sites SaaS complets, des composants React, des pages WebGL et des skills pour agents. À copier, ou à prendre par MCP.</p>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <TryMcp big />
            <GitHubStar big />
            <Link href="/#catalog" className="press ms-3 inline-flex min-h-11 items-center text-sm font-medium text-ink-2 hover:text-ink max-sm:ms-1">Explorer le catalogue →</Link>
          </div>
        </div>
        <Counted />
      </div>
      <Showroom />
      <SiteWall />
      <Contents />
      <Wall />
      <Gesture />
      <section id="catalog" aria-labelledby="catalog-title" className="pt-28">
        <h2 id="catalog-title" className="title mb-6 text-2xl">Le catalogue</h2>
        <Gallery rows={4} />
      </section>
      <Start />
      <Proof />
      <Versus />
      <Live />
      <Questions />
    </div>
  );
}

/** Les comptes affichés. Leur valeur vient de registry/index.json. */
const COUNTED: [Section | "components", string, string][] = [
  ["components", "composants", "/#catalog"],
  ["transitions", "transitions", "/transitions"],
  ["demos", "démos", "/demos"],
  ["saas", "sites SaaS", "/saas"],
  ["pages", "pages futuristes", "/pages"],
  ["engines", "moteurs", "/engines"],
  ["kits", "kits SaaS", "/kits"],
  ["skills", "skills", "/skills"],
];
const Counted = () => (
  <ul aria-label="Ce que contient le dépôt" className="flex flex-wrap gap-x-5 min-[85rem]:block min-[85rem]:self-end">
    {COUNTED.map(([key, label, href]) => (
      <li key={key} className="min-[85rem]:border-t min-[85rem]:border-rule">
        <Link href={href} className="flex min-h-8 items-center gap-1.5 text-sm text-ink-2 -outline-offset-2 transition-colors duration-(--sr-dur-quick) hover:text-ink pointer-coarse:min-h-11 min-[85rem]:gap-3">
          <span className="font-medium text-ink tabular-nums min-[85rem]:w-9 min-[85rem]:text-end">{catalog.counts[key]}</span>
          {label}
        </Link>
      </li>
    ))}
  </ul>
);

/** Tout ce que le site range, jusqu'au sous-groupe : on arrive droit sur ce que l'on cherche. */
const PLACES: { id: Section; inside: [label: string, href: string][] }[] = (() => {
  const { groups, kits, domains } = catalog;
  const listed = (names: Record<string, string>, to: (id: string) => string) => Object.entries(names).map(([id, name]): [string, string] => [name, to(id)]);
  const family = (id: Family) => ({ id, inside: listed(groups[id], (group) => `/${id}?tag=${group}`) });
  return [
    { id: "saas", inside: listed(groups.saas, (group) => `/saas?category=${group}`) },
    { id: "pages", inside: listed(groups.pages, (group) => `/pages#pages-${group}`) },
    family("sections"),
    family("cta"),
    { id: "demos", inside: listed(groups.demos, (group) => `/demos#groupe-${group}`) },
    family("effects"),
    family("transitions"),
    family("agent-ui"),
    family("charts"),
    family("interactions"),
    { id: "kits", inside: kits.map((kit): [string, string] => [kit.title, `/kits/${kit.name}`]) },
    { id: "engines", inside: listed(groups.engines, (group) => `/engines#moteurs-${group}`) },
    { id: "skills", inside: listed(domains, (domain) => `/skills?domain=${domain}`) },
  ];
})();

function Contents() {
  return (
    <section aria-labelledby="contents-title" className="pt-28">
      <h2 id="contents-title" className="title text-2xl">Sommaire</h2>
      <ul className="mt-7 border-t border-rule">
        {PLACES.map(({ id, inside }) => (
          <li key={id} className="grid gap-x-8 border-b border-rule py-2.5 lg:grid-cols-[17rem_minmax(0,1fr)] lg:py-3.5">
            <h3><Link href={`/${id}`} className="flex min-h-7 items-center justify-between font-medium hover:underline hover:decoration-rule-strong hover:underline-offset-4 pointer-coarse:min-h-11">{catalog.categories[id].label} <span className="font-normal text-ink-3 tabular-nums lg:hidden">{catalog.counts[id]}</span></Link></h3>
            <ul className="flex flex-wrap gap-x-5 max-sm:hidden">
              {inside.map(([label, href]) => (
                <li key={href}><Link href={href} className="flex min-h-7 items-center text-sm text-ink-2 transition-colors duration-(--sr-dur-quick) hover:text-ink pointer-coarse:min-h-11">{label}</Link></li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Start() {
  const ways: [string, string, string][] = [
    ["Prendre une pièce", `npx shadcn@latest add ${published ? `${catalog.githubRepo}/thinking-orb` : `${origin}/registry/r/thinking-orb.json`}`, "Ou sans rien installer\u00a0: «\u00a0Code\u00a0» sur chaque carte donne un fichier unique."],
    ["Brancher votre agent, par MCP", CLAUDE_CODE, "Dans Claude Code. Il cherche et prend les pièces lui-même, sans clé ni compte."],
    ["Lui donner le catalogue à lire", `${origin}${BASE}/llms.txt`, "Une adresse à coller\u00a0: il y lit quoi prendre, et quand s’en passer."],
    ["Lancer tout le site chez vous", "pnpm install && pnpm dev", "Depuis une copie du dépôt, avec Node 22.18 ou plus récent."],
  ];
  return (
    <section id="start" aria-labelledby="start-title" className="grid gap-x-16 gap-y-8 pt-28 xl:grid-cols-[22rem_minmax(0,1fr)]">
      <div>
        <h2 id="start-title" className="title text-2xl">Quatre façons de commencer</h2>
        <p className="mt-5 text-ink-2">Où arrivent les fichiers, vos couleurs, Next.js, les mises à jour&nbsp;: <Link href="/guides/installer" className={`text-ink ${FACT}`}>le guide d’installation</Link>. Pour ChatGPT, Codex, Cursor et Claude Desktop, <button type="button" aria-haspopup="dialog" onClick={() => setMcp(true)} className={`text-ink ${FACT}`}>les étapes MCP</button>.</p>
      </div>
      <dl className="grid min-w-0 gap-8">
        {ways.map(([title, command, note]) => (
          <div key={title} className="min-w-0">
            <dt className="font-medium">{title}</dt>
            <dd className="mt-3 min-w-0">
              <Line text={command} />
              <p className="mt-2 text-sm text-ink-2">{note}</p>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Un par domaine, dans l'ordre du catalogue : le premier mesuré, pas le meilleur. */
const MEASURED = Object.keys(catalog.domains).flatMap((domain) => {
  const first = catalog.skills.find((s) => s.domain === domain && benchRows.some((row) => row.id === s.name));
  return benchRows.filter((row) => row.id === first?.name);
});

function Proof() {
  const [view, setView] = useState<Arm>("with");
  const [, navigate] = useLocation();
  const unchanged = bench.cases.filter((c) => c.with === c.without).length;
  return (
    <section aria-labelledby="skills-title" className="grid gap-x-16 gap-y-10 pt-28 xl:grid-cols-[22rem_minmax(0,1fr)]">
      <div>
        <h2 id="skills-title" className="title text-2xl">Des skills, avec leur preuve</h2>
        <p className="mt-5 text-ink-2">
          {benchTotal.without} critères satisfaits sur {benchTotal.of} sans skill, {benchTotal.with} avec. Mais {unchanged} demandes sur {bench.cases.length} donnent le même score&nbsp;: le modèle savait déjà faire.
        </p>
        <p className="mt-3 text-ink-2">Ici, le premier skill mesuré de chaque domaine. Une ligne ouvre les réponses complètes et le verdict, critère par critère.</p>
        <Link href="/skills" className="press mt-6 inline-flex min-h-10 items-center rounded-control border border-rule-strong px-4 text-sm font-medium hover:border-edge hover:bg-lift">Voir les {catalog.counts.skills} skills</Link>
      </div>
      <SkillBenchmarkChart
        title="Critères satisfaits, un skill par domaine"
        data={MEASURED}
        view={view}
        onViewChange={setView}
        note={benchSource}
        onChange={(id) => {
          void prepare(`/skills/${id}`);
          navigate(`/skills/${id}`);
        }}
      />
    </section>
  );
}

/** Toutes les réponses sont ouvertes : on les parcourt des yeux, et une recherche dans la page les trouve. */
function Questions() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="grid gap-x-16 gap-y-8 pt-28 xl:grid-cols-[22rem_minmax(0,1fr)]">
      <h2 id="faq-title" className="title text-2xl">Questions fréquentes</h2>
      <div>
        {faq.map(({ question, answer, more }) => (
          <div key={question} className="border-t border-rule py-6 first:border-t-0 first:pt-0">
            <h3 className="text-lg font-medium">{question}</h3>
            <p className="mt-2 max-w-prose text-ink-2 wrap-anywhere">{answer}</p>
            {more && <a href={more.href} className={`mt-2 inline-flex min-h-8 items-center text-sm font-medium ${FACT}`}>{more.label}</a>}
          </div>
        ))}
      </div>
    </section>
  );
}
