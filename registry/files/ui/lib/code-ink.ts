/**
 * code-ink : colore un extrait de code, ligne par ligne, sans dépendance. Assez pour lire la réponse d'un agent, pas pour un éditeur.
 * Un texte coupé en plein milieu, comme un code en train d'arriver, se colore sans erreur : une chaîne ouverte reste une chaîne.
 */
export type Ink = "plain" | "comment" | "string" | "number" | "word" | "added" | "removed";
export interface InkPart {
  ink: Ink;
  text: string;
}

interface Grammar {
  parts: RegExp;
  words: Set<string>;
  /** Valeurs du langage, comme `true` ou `None` : elles se lisent comme des nombres. */
  values: Set<string>;
  /** `SELECT` et `select` sont le même mot. */
  loose: boolean;
}

/** La fin du texte reçu, et pas celle d'une ligne. */
const END = String.raw`(?![\s\S])`;
/** Une apostrophe après une lettre n'ouvre pas une chaîne : « l'agent » dans un texte reste un texte. */
const DOUBLE = String.raw`"(?:[^"\\\n]|\\.)*(?:"|${END})`;
const SINGLE = String.raw`(?<![\p{L}\p{N}_])'(?:[^'\\\n]|\\.)*(?:'|${END})`;
const SIGN = String.raw`'(?:[^'\\\n]|\\[^'\n]{1,6})'`;
const BLOCK = String.raw`\/\*[\s\S]*?(?:\*\/|${END})`;
const SLASHES = String.raw`(?<!:)\/\/[^\n]*`;
const HASH = String.raw`(?<![\p{L}\p{N}$&\{])#[^\n]*`;
const NUMBER = String.raw`(?<![\p{L}\p{N}_$])(?:0x[\da-fA-F]+|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?)(?![\p{L}\p{N}_])`;

interface Rules {
  comment?: string;
  string?: string;
  number?: string;
  /** Ce qui garde l'encre du texte, même entre guillemets : une clé. */
  plain?: string;
  /** Ce qui s'efface comme un mot du langage : une balise, une propriété. */
  mark?: string;
  words?: string;
  values?: string;
  loose?: boolean;
}

const grammar = ({ comment, string, number = NUMBER, plain, mark, words = "", values = "true false null", loose = false }: Rules): Grammar => {
  const groups = { comment, plain, string, word: mark, number, name: String.raw`[\p{L}_$@][\p{L}\p{N}_$]*` };
  const source = Object.entries(groups).flatMap(([ink, rule]) => (rule ? [`(?<${ink}>${rule})`] : []));
  return { parts: new RegExp(source.join("|"), loose ? "gimu" : "gmu"), words: new Set(words.split(" ")), values: new Set(values.split(" ")), loose };
};

const GRAMMARS = {
  js: grammar({
    comment: `${SLASHES}|${BLOCK}`,
    string: `${DOUBLE}|${SINGLE}|\`(?:[^\`\\\\]|\\\\[\\s\\S])*(?:\`|${END})`,
    mark: String.raw`<\/?[A-Za-z][\w.]*`,
    words: "import from export default function const let var return if else for of in while do switch case break continue new class extends implements interface type enum as satisfies async await yield try catch finally throw typeof instanceof keyof readonly void delete this super static public private protected declare",
    values: "true false null undefined NaN Infinity",
  }),
  json: grammar({ comment: `${SLASHES}|${BLOCK}`, plain: String.raw`"(?:[^"\\\n]|\\.)*"(?=\s*:)`, string: DOUBLE }),
  css: grammar({
    comment: BLOCK,
    string: `${DOUBLE}|${SINGLE}`,
    plain: String.raw`--[\w-]+`,
    mark: String.raw`@[\w-]+|!important|(?<=[;{\s])[a-z-]+(?=\s*:\s)`,
    number: String.raw`#[\da-fA-F]{3,8}(?![\w-])|(?<![\w-])-?\d*\.?\d+(?:%|[a-z]+)?`,
    values: "",
  }),
  html: grammar({ comment: String.raw`<!--[\s\S]*?(?:-->|${END})`, string: String.raw`(?<==)(?:"[^"]*(?:"|${END})|'[^']*(?:'|${END}))`, mark: String.raw`<\/?[A-Za-z][\w:-]*|\/?>`, number: "(?!)", values: "" }),
  bash: grammar({
    comment: HASH,
    string: `"(?:[^"\\\\]|\\\\[\\s\\S])*(?:"|${END})|${SINGLE}`,
    number: String.raw`\$\{[^}\n]*\}|\$[\w?#@*!]+|(?<=\s)--?[A-Za-z][\w-]*`,
    words: "if then elif else fi for in do done while until case esac function return export local set unset source sudo",
    values: "true false",
  }),
  python: grammar({
    comment: HASH,
    string: String.raw`(?<![\p{L}\p{N}_])[rbfuRBFU]{0,2}(?:"""[\s\S]*?(?:"""|${END})|'''[\s\S]*?(?:'''|${END})|"(?:[^"\\\n]|\\.)*(?:"|${END})|'(?:[^'\\\n]|\\.)*(?:'|${END}))`,
    mark: String.raw`^\s*@[\w.]+`,
    words: "def class return if elif else for while in not and or is import from as with try except finally raise lambda yield pass break continue global nonlocal async await match case assert del",
    values: "True False None self",
  }),
  sql: grammar({
    comment: String.raw`--[^\n]*|${BLOCK}`,
    string: String.raw`'(?:[^'])*(?:'|${END})`,
    words: "select from where join left right inner outer full cross on group by order limit offset insert into values update set delete create replace table view index alter add drop column constraint primary foreign key references not default unique check and or in is as distinct having union all case when then else end begin commit rollback with recursive returning exists between like ilike asc desc using if cascade grant revoke to function trigger language",
    loose: true,
  }),
  /** Go, Rust, Java, C, C#, Swift, Kotlin, PHP : les mêmes commentaires, les mêmes guillemets, des mots voisins. */
  c: grammar({
    comment: `${SLASHES}|${BLOCK}`,
    string: `${DOUBLE}|${SIGN}|\`[^\`]*(?:\`|${END})`,
    words:
      "package import func fn fun function return if else for range while do loop switch match case default break continue go defer chan map struct interface trait impl type enum union class extends implements let var val const mut pub use mod namespace using static public private protected internal final abstract override virtual new delete this self Self super throw throws try catch finally async await yield where as in is ref move dyn unsafe guard extension protocol echo void int long float double char bool boolean string byte",
    values: "true false null nil None nullptr iota",
  }),
  yaml: grammar({ comment: HASH, plain: String.raw`^[\t -]*[\w./-]+(?=\s*[:=](?:\s|${END}))|^\s*\[[^\]\n]*\]`, string: `${DOUBLE}|${SINGLE}`, values: "true false null yes no on off" }),
};

const NAMES: Record<keyof typeof GRAMMARS, string> = {
  js: "js jsx ts tsx mjs cjs mts cts javascript typescript",
  json: "json jsonc json5",
  css: "css scss less",
  html: "html xml svg vue svelte astro",
  bash: "bash sh shell zsh fish console",
  python: "python py",
  sql: "sql postgres postgresql mysql sqlite",
  c: "go golang rust rs java c h cpp c++ cs csharp kotlin kt swift php dart scala",
  yaml: "yaml yml toml ini dotenv properties",
};
const BY_NAME = new Map(Object.entries(NAMES).flatMap(([id, all]) => all.split(" ").map((name) => [name, GRAMMARS[id as keyof typeof GRAMMARS]] as const)));

/** Les lignes d'un code, chacune découpée par encre. Une langue inconnue garde une seule encre. */
export function inkLines(code: string, lang = ""): InkPart[][] {
  const text = code.replace(/\r\n?/g, "\n");
  const name = lang.trim().toLowerCase();
  if (name === "diff" || name === "patch") {
    return text.split("\n").map((line) => (line ? [{ ink: /^\+(?!\+\+)/.test(line) ? "added" : /^-(?!--)/.test(line) ? "removed" : /^(?:@@|diff|index|\+\+\+|---)/.test(line) ? "comment" : "plain", text: line }] : []));
  }
  let line: InkPart[] = [];
  const lines = [line];
  const put = (ink: Ink, part: string) =>
    part.split("\n").forEach((piece, i) => {
      if (i > 0) lines.push((line = []));
      const before = line.at(-1);
      if (piece && before?.ink === ink) before.text += piece;
      else if (piece) line.push({ ink, text: piece });
    });
  const rules = BY_NAME.get(name);
  let last = 0;
  for (const match of rules ? text.matchAll(rules.parts) : []) {
    const found = Object.entries(match.groups ?? {}).find(([, value]) => value !== undefined);
    if (!found || !rules) continue;
    const [kind, value = ""] = found;
    put("plain", text.slice(last, match.index));
    const known = rules.loose ? value.toLowerCase() : value;
    put(kind === "name" ? (rules.words.has(known) ? "word" : rules.values.has(known) ? "number" : "plain") : (kind as Ink), value);
    last = match.index + value.length;
  }
  put("plain", text.slice(last));
  return lines;
}

/** L'encre de chaque sorte de mot. */
export const INKS: Record<Ink, string> = {
  plain: "",
  comment: "text-(--sr-ink-3)",
  string: "text-(--sr-code-string)",
  number: "text-(--sr-code-number)",
  word: "text-(--sr-ink-2)",
  added: "text-(--sr-good)",
  removed: "text-(--sr-bad)",
};
