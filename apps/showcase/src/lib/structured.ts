import { catalog, published } from "~/lib/catalog";
import { faq } from "~/lib/faq";
import { fullHeadOf, type FullHead } from "~/lib/describe";
import { shareOf, type Head } from "~/lib/head";
import { BASE, LANG } from "~/lib/lang";

/** Une fiche du vocabulaire schema.org. */
interface Thing {
  "@type": string;
  [property: string]: unknown;
}

const HOME = `${catalog.site}${BASE}/`;
const MIT = "https://opensource.org/license/mit";
/** Une machine cite la phrase telle quelle : sans les espaces insécables de l'écran. */
const plain = (text: string) => text.replaceAll("\u00a0", " ");

/** De quel code il s'agit, section par section. Un moteur appartient à d'autres, un skill est un texte : ni l'un ni l'autre n'y est. */
const WRITTEN: Record<string, string[]> = {
  saas: ["TypeScript"],
  pages: ["TypeScript", "GLSL"],
  demos: ["TypeScript"],
  effects: ["TypeScript"],
  transitions: ["CSS"],
  sections: ["TypeScript"],
  cta: ["TypeScript"],
  "agent-ui": ["TypeScript"],
  charts: ["TypeScript"],
  interactions: ["TypeScript"],
  kits: ["TypeScript"],
};

/** Du code gratuit, sous licence MIT. L'adresse du dépôt n'est dite qu'une fois publique. */
const code = (path: string, { name, description, ...head }: FullHead, languages: string[]): Thing => ({
  "@type": "SoftwareSourceCode",
  name,
  description: plain(description),
  url: catalog.site + BASE + path,
  image: catalog.site + shareOf({ name, ...head }),
  programmingLanguage: languages,
  license: MIT,
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  inLanguage: LANG,
  isPartOf: { "@id": `${HOME}#website` },
  ...(published && { codeRepository: `https://github.com/${catalog.githubRepo}` }),
});

const trail = (path: string, { name, within }: Head): Thing[] =>
  within
    ? [{ "@type": "BreadcrumbList", itemListElement: [{ name: within.label, path: within.path }, { name, path }].map((step, i) => ({ "@type": "ListItem", position: i + 1, name: step.name, item: catalog.site + BASE + step.path })) }]
    : [];

/**
 * Ce que la page dit aux moteurs et aux assistants, en plus de son texte. Rien qui ne soit aussi à l'écran.
 * Écrit dans l'en-tête par scripts/build-pages.mjs ; le site, lui, ne le charge jamais.
 */
export function structuredOf(path: string): Thing[] {
  const head = fullHeadOf(path);
  if (path !== "/") {
    const languages = head.within && WRITTEN[head.within.path.slice(1)];
    return [...trail(path, head), ...(languages ? [code(path, head, languages)] : [])];
  }
  return [
    { "@type": "WebSite", "@id": `${HOME}#website`, name: "Sillage Research", url: HOME, description: plain(head.description), inLanguage: LANG, license: MIT, isAccessibleForFree: true },
    { ...code(path, { ...head, name: "Sillage Research" }, ["TypeScript", "CSS", "GLSL"]), "@id": `${HOME}#code`, runtimePlatform: ["React 19", "Tailwind CSS 4"] },
    { "@type": "FAQPage", "@id": `${HOME}#faq`, inLanguage: LANG, mainEntity: faq.map(({ question, answer }) => ({ "@type": "Question", name: plain(question), acceptedAnswer: { "@type": "Answer", text: plain(answer) } })) },
  ];
}
