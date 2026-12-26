/** Colore les quelques lignes qui changent avec les réglages. Le reste du code est coloré à la construction. */
const PARTS =
  /(?<comment>\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(?<string>"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(?<keyword>\b(?:import|from|export|default|function|const|let|return|if|new|type|as|true|false|null|undefined|for|of|await|async)\b)|(?<number>\b\d[\d_.]*\b)|(?<tag><\/?[A-Za-z][\w.]*)/g;
/** Les mêmes tons que scripts/build-catalog.mjs. */
const TONE: Record<string, string> = { comment: "c", string: "s", keyword: "k", number: "n", tag: "k" };
const safe = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export function paint(code: string): string {
  let html = "";
  let last = 0;
  for (const match of code.matchAll(PARTS)) {
    const kind = Object.entries(match.groups ?? {}).find(([, value]) => value !== undefined)?.[0] ?? "";
    html += `${safe(code.slice(last, match.index))}<span class="${TONE[kind] ?? "k"}">${safe(match[0])}</span>`;
    last = match.index + match[0].length;
  }
  return `<pre><code>${html}${safe(code.slice(last))}</code></pre>`;
}
