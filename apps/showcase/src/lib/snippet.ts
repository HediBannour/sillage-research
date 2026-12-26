/** Assemble le fichier copié : imports, exemple aux réglages affichés, composant autonome. Aussi employé par scripts/check-standalone.mjs. */

export interface Source {
  title: string;
  export: string;
  /** Données d'exemple, telles qu'écrites dans la démo. */
  data: string;
  /** Noms importés, module par module. */
  imports: Record<string, string[]>;
}
export interface Shot {
  hooks?: string;
  jsx: string;
}

const pad = (text: string, by: number) => text.replace(/^(?=.)/gm, " ".repeat(by));
const HOOKS = /\buse(?:State|Effect|Ref|Id|Memo|Callback|LayoutEffect)\b/g;
const bare = (name: string) => name.replace(/^type /, "");

function importLine(from: string, names: string[]) {
  const line = `import { ${names.join(", ")} } from "${from}";`;
  return line.length <= 110 ? line : `import {\n${names.map((n) => `  ${n},`).join("\n")}\n} from "${from}";`;
}

/** Les données dont cet exemple se sert, et elles seules : un projet strict refuse une constante inutile. */
function dataFor(data: string, code: string): string {
  const parts = data.split(/\n(?=(?:\/\/|\/\*\*|const |type |interface |function ))/).reduce<string[]>((list, part) => {
    // Un commentaire reste avec la déclaration qu'il annonce.
    const last = list.at(-1);
    if (last !== undefined && /^(?:\/\/|\/\*\*)/.test(last) && !/^(?:const|type|interface|function) /m.test(last)) list[list.length - 1] = `${last}\n${part}`;
    else list.push(part);
    return list;
  }, []);
  const named = parts.map((text) => ({ text, name: /^(?:const|type|interface|function) (\w+)/m.exec(text)?.[1] ?? "" }));
  const kept = new Set<string>();
  const follow = (text: string) => {
    for (const { name, text: own } of named)
      if (name && !kept.has(name) && new RegExp(`\\b${name}\\b`).test(text)) {
        kept.add(name);
        follow(own);
      }
  };
  follow(code);
  return named.filter(({ name }) => !name || kept.has(name)).map(({ text }) => text.trimEnd()).join("\n");
}

/** L'exemple seul : données, puis fonction. */
export function exampleOf(item: Source, shot: Shot, mode: "dark" | "light" = "dark"): string {
  const data = dataFor(item.data, `${shot.hooks ?? ""}\n${shot.jsx}`);
  return [
    ...(data ? [data, ""] : []),
    "export default function Example() {",
    ...(shot.hooks ? [pad(shot.hooks, 2)] : []),
    "  return (",
    `    <div className="grid min-h-dvh place-items-center bg-(--sr-paper) p-8 text-(--sr-ink) scheme-${mode}">`,
    pad(shot.jsx, 6),
    "    </div>",
    "  );",
    "}",
  ].join("\n");
}

/** Les lignes qui précèdent le composant : elles changent avec les réglages. */
export function headOf(item: Source, shot: Shot, mode: "dark" | "light" = "dark"): string {
  const example = exampleOf(item, shot, mode);
  const react = new Set([...(item.imports.react ?? []), ...(example.match(HOOKS) ?? [])]);
  const all = { ...item.imports, react: [...react].sort((a, b) => bare(a).localeCompare(bare(b))) };
  return [
    '"use client";',
    `// Sillage Research, ${item.title}. Licence MIT.`,
    "// Un seul fichier : React 19 et Tailwind CSS v4. Sombre ou clair selon color-scheme, ou la classe « dark ».",
    ...Object.entries(all).filter(([, names]) => names.length).map(([from, names]) => importLine(from, names)),
    "",
    example,
  ].join("\n");
}

/** `body` : le composant et ses outils, sans imports. */
export const fileOf = (item: Source, body: string, shot: Shot, mode: "dark" | "light" = "dark") => `${headOf(item, shot, mode)}\n\n${body}`;

const SIGN: Record<string, string> = { "&lt;": "<", "&gt;": ">", "&amp;": "&" };
/** Le texte d'un code coloré. Une fiche n'envoie que la version colorée : celle que l'on copie s'en déduit, à la lettre près. */
export const plainOf = (html: string): string => `${html.replace(/<[^>]+>|&(?:lt|gt|amp);/g, (found) => SIGN[found] ?? "")}\n`;

/** Un groupe de lignes colorées qui change avec la langue : la première, combien partent, celles qui viennent. */
export type Hunk = [at: number, cut: number, lines: string[]];

/** Le composant coloré, avec ses textes anglais. */
export function inEnglish(html: string, hunks: readonly Hunk[]): string {
  const lines = html.split("\n");
  for (const [at, cut, own] of hunks.toReversed()) lines.splice(at, cut, ...own);
  return lines.join("\n");
}

/** Le composant aux couleurs d'une marque : seules changent les valeurs du bloc Tokens, dans le texte comme dans sa version colorée. */
export function brandedBody(body: string, vars: Record<string, string>): string {
  const at = body.search(/const\s*(?:<\/span>)?\s*(?:<span[^>]*>)?\s*Tokens\b/);
  if (at < 0) return body;
  return body.slice(0, at) + Object.entries(vars).reduce((text, [name, value]) => text.replace(new RegExp(`((?:\\n|>)\\s*${name}:\\s*)[^;<]+;`), (_, before: string) => `${before}${value};`), body.slice(at));
}

/** CSS d'une transition, avec les valeurs choisies à la place de celles de :root. */
export function tunedCss(css: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce((text, [name, value]) => text.replace(new RegExp(`(\\n\\s*${name}:\\s*)[^;]+;`), `$1${value};`), css);
}
