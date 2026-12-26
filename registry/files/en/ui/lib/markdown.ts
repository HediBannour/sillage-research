/**
 * markdown: reads the Markdown of an answer while it arrives. No HTML tag is interpreted: it stays text.
 * `open`: more is still arriving. A mark not yet closed applies at once, instead of showing and then disappearing.
 */
export type Inline =
  | { kind: "text"; text: string }
  | { kind: "strong" | "em" | "del"; inside: Inline[] }
  | { kind: "code"; text: string }
  | { kind: "link"; href: string; inside: Inline[] }
  | { kind: "image"; src: string; alt: string }
  | { kind: "break" };

export type Block =
  | { kind: "heading"; level: number; inside: Inline[] }
  | { kind: "text"; inside: Inline[] }
  | { kind: "code"; lang: string; text: string; open: boolean }
  | { kind: "quote"; blocks: Block[] }
  | { kind: "list"; ordered: boolean; start: number; items: { done?: boolean; blocks: Block[] }[] }
  | { kind: "table"; align: ("center" | "end" | null)[]; head: Inline[][]; rows: Inline[][][] }
  | { kind: "rule" };

const FENCE = /^( {0,3})(`{3,}|~{3,})([^`]*)$/;
const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const RULE = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const QUOTE = /^ {0,3}> ?/;
const ITEM = /^([ \t]*)([-*+]|\d{1,9}[.)])(?:[ \t]+|$)/;
const DIVIDER = /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;
const indentOf = (line: string) => (line.match(/^[ \t]*/)?.[0] ?? "").replaceAll("\t", "    ").length;
const isBlank = (line: string) => line.trim() === "";
const isNumbered = (line: string) => /^[ \t]*\d/.test(line);

/** The level of the first heading. A model often starts at “###”: the headings that follow are ranked against that one. */
export function firstLevel(pieces: readonly string[]): number {
  for (const raw of pieces) {
    const marks = HEADING.exec(raw)?.[1];
    if (marks) return marks.length;
  }
  return 1;
}

/** The blocks of a text, still raw. Only the last one changes when more arrives: the others need not be read again. */
export function piecesOf(text: string): string[] {
  const out: string[] = [];
  let now: string[] = [];
  let kind: "" | "text" | "code" | "quote" | "list" | "table" = "";
  let fence = "";
  const close = () => {
    while (now.length && isBlank(now.at(-1) ?? "")) now.pop();
    if (now.length) out.push(now.join("\n"));
    now = [];
    kind = "";
  };
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    if (fence) {
      now.push(line);
      if (!line.trim().startsWith(fence) || line.trim().replaceAll(fence.charAt(0), "") !== "") continue;
      fence = "";
      if (kind === "code") close();
      continue;
    }
    if (kind === "list") {
      const after = isBlank(now.at(-1) ?? "");
      const item = ITEM.test(line) && !RULE.test(line);
      const same = item && (indentOf(line) > 1 || isNumbered(line) === isNumbered(now[0] ?? ""));
      if (isBlank(line) || same || (!item && (indentOf(line) > 1 || (!after && kindOf(line) === "text")))) {
        now.push(line);
        fence = line.trim().match(/^(`{3,}|~{3,})[^`]*$/)?.[1] ?? "";
        continue;
      }
      close();
    }
    const next = isBlank(line) ? "blank" : kindOf(line);
    if (next === "blank") close();
    else if (next === "heading" || next === "rule") {
      close();
      out.push(line);
    } else if (next === "code") {
      close();
      fence = line.match(FENCE)?.[2] ?? "```";
      kind = "code";
      now.push(line);
    } else if (next === "quote" || (next === "list" && !(kind === "text" && isNumbered(line) && !/^\s*1[.)]/.test(line)))) {
      if (kind !== next) close();
      kind = next;
      now.push(line);
    } else {
      const head = now.at(-1) ?? "";
      if (kind === "text" && line.includes("|") && head.includes("|") && DIVIDER.test(line) && cellsOf(head).length === cellsOf(line).length) {
        now.pop();
        close();
        now.push(head);
        kind = "table";
      }
      kind ||= "text";
      now.push(line);
    }
  }
  close();
  return out;
}

function kindOf(line: string): "heading" | "rule" | "code" | "quote" | "list" | "text" {
  if (FENCE.test(line)) return "code";
  if (HEADING.test(line)) return "heading";
  if (RULE.test(line)) return "rule";
  if (QUOTE.test(line)) return "quote";
  return ITEM.test(line) ? "list" : "text";
}

/** The cells of a table row. A bar inside code, or preceded by a backslash, does not open one. */
function cellsOf(line: string): string[] {
  const inner = line.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "");
  const cells = [""];
  let code = false;
  for (let i = 0; i < inner.length; i++) {
    const sign = inner.charAt(i);
    if (sign === "`") code = !code;
    if (sign === "\\" && inner.charAt(i + 1) === "|") {
      cells[cells.length - 1] += "|";
      i++;
    } else if (sign === "|" && !code) cells.push("");
    else cells[cells.length - 1] += sign;
  }
  return cells.map((c) => c.trim());
}

/** Beyond that, nesting no longer makes sense to anyone: it is read as text. */
const DEEP = 10;

/** Reads a raw block returned by `piecesOf`. */
export function blockOf(raw: string, open = false, depth = 0): Block | null {
  const lines = raw.split("\n");
  const first = lines[0] ?? "";
  const kind = depth > DEEP ? "text" : kindOf(first);
  if (kind === "rule") return { kind };
  if (kind === "heading") {
    const [, marks = "#", title = ""] = first.match(HEADING) ?? [];
    return { kind, level: marks.length, inside: inlineOf(title, open) };
  }
  if (kind === "code") {
    const [, lead = "", mark = "```", info = ""] = first.match(FENCE) ?? [];
    const end = lines.length > 1 && lines.at(-1)?.trim().startsWith(mark) && lines.at(-1)?.trim().replaceAll(mark.charAt(0), "") === "";
    const inner = lines.slice(1, end ? -1 : undefined).map((l) => l.replace(new RegExp(`^ {0,${lead.length}}`), ""));
    // The fence arrives sign by sign: its first backticks are not code.
    if (open && !end && /^\s*[`~]{1,2}$/.test(inner.at(-1) ?? "")) inner.pop();
    return { kind, lang: info.trim().split(/\s/)[0] ?? "", text: inner.join("\n"), open: !end };
  }
  if (kind === "quote") return { kind, blocks: blocksOf(lines.map((l) => l.replace(QUOTE, "")).join("\n"), open, depth + 1) };
  if (kind === "list") return listOf(lines, open, depth);
  const divided = DIVIDER.test(lines[1] ?? "") && first.includes("|") && cellsOf(first).length === cellsOf(lines[1] ?? "").length;
  // A line that starts with a bar announces a table: it is drawn without waiting for its second line.
  if (divided || (open && /^\s*\|/.test(first) && lines.length < 3 && /^[\s|:-]*$/.test(lines[1] ?? ""))) {
    const head = cellsOf(first);
    return {
      kind: "table",
      align: divided ? cellsOf(lines[1] ?? "").map((c) => (c.endsWith(":") ? (c.startsWith(":") ? "center" : "end") : null)) : [],
      head: head.map((c, i) => inlineOf(c, open && !divided && i === head.length - 1)),
      rows: divided ? lines.slice(2).map((l, at, all) => head.map((_, i) => inlineOf(cellsOf(l)[i] ?? "", open && at === all.length - 1))) : [],
    };
  }
  const inside = inlineOf(lines.map((l) => l.replace(/^[ \t]+/, "")).join("\n"), open);
  return inside.length ? { kind: "text", inside } : null;
}

export const blocksOf = (text: string, open = false, depth = 0): Block[] => piecesOf(text).flatMap((raw, i, all) => blockOf(raw, open && i === all.length - 1, depth) ?? []);

function listOf(lines: readonly string[], open: boolean, depth: number): Block {
  const items: string[][] = [];
  const base = indentOf(lines[0] ?? "");
  let deep = 0;
  for (const line of lines) {
    const mark = line.match(ITEM);
    if (mark && indentOf(line) <= base + 1) {
      deep = Math.min(indentOf(line) + (mark[2]?.length ?? 1) + 1, mark[0].length);
      items.push([line.slice(mark[0].length)]);
    } else items.at(-1)?.push(line.replace(new RegExp(`^[ \\t]{0,${deep}}`), ""));
  }
  return {
    kind: "list",
    ordered: isNumbered(lines[0] ?? ""),
    start: Number.parseInt(lines[0]?.trim() ?? "", 10) || 1,
    items: items.map((content, i) => {
      const task = content[0]?.match(/^\[([ xX])\](?:\s+|$)/);
      const text = [task ? (content[0] ?? "").slice(task[0].length) : (content[0] ?? ""), ...content.slice(1)].join("\n");
      return { ...(task ? { done: task[1] !== " " } : {}), blocks: blocksOf(text, open && i === items.length - 1, depth + 1) };
    }),
  };
}

/** A run of emphasis signs, before knowing whether they open or close something. */
interface Marks {
  kind: "marks";
  sign: string;
  size: number;
  closes: boolean;
}
const PUNCTUATION = /[!-/:-@[-`{-~]/;
const URL_HERE = /https?:\/\/[^\s<]+/y;
const ANGLE = /<(https?:\/\/[^\s<>]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)>/y;

/** The bracket, or the parenthesis, that closes the one at `at`. -1 if it has not arrived. */
function closing(text: string, at: number, [from, to]: readonly [string, string]): number {
  let depth = 0;
  for (let i = at; i < text.length && i < at + 4000; i++) {
    const sign = text.charAt(i);
    if (sign === "\\") i++;
    else if (sign === from) depth++;
    else if (sign === to && --depth === 0) return i;
  }
  return -1;
}

/** The text of a line or a paragraph: bold, italic, code, links. */
export function inlineOf(text: string, open = false, depth = 0): Inline[] {
  if (depth > DEEP) return [{ kind: "text", text }];
  const nodes: (Inline | Marks)[] = [];
  const say = (more: string) => {
    const last = nodes.at(-1);
    if (last?.kind === "text") last.text += more;
    else if (more) nodes.push({ kind: "text", text: more });
  };
  for (let i = 0; i < text.length; ) {
    const sign = text.charAt(i);
    const next = text.charAt(i + 1);
    if (sign === "\\" && next === "\n") {
      nodes.push({ kind: "break" });
      i += 2;
    } else if (sign === "\\" && (PUNCTUATION.test(next) || (open && next === ""))) {
      say(next);
      i += 2;
    } else if (sign === "\n") {
      const last = nodes.at(-1);
      const hard = last?.kind === "text" && / {2,}$/.test(last.text);
      if (last?.kind === "text") last.text = last.text.trimEnd();
      if (hard) nodes.push({ kind: "break" });
      else say(" ");
      i++;
    } else if (sign === "`") {
      const run = text.slice(i).match(/^`+/)?.[0] ?? "`";
      let end = text.indexOf(run, i + run.length);
      while (end >= 0 && (text.charAt(end + run.length) === "`" || text.charAt(end - 1) === "`")) end = text.indexOf(run, end + 1);
      if (end < 0 && !open) {
        say(run);
        i += run.length;
        continue;
      }
      const inner = text.slice(i + run.length, end < 0 ? undefined : end).replaceAll("\n", " ");
      const code = /^ .*[^ ].* $/.test(inner) ? inner.slice(1, -1) : end < 0 ? inner.replace(/`+$/, "") : inner;
      if (code) nodes.push({ kind: "code", text: code });
      i = end < 0 ? text.length : end + run.length;
    } else if (sign === "[" || (sign === "!" && next === "[")) {
      const at = sign === "!" ? i + 1 : i;
      const label = closing(text, at, ["[", "]"]);
      const end = label > 0 && text.charAt(label + 1) === "(" ? closing(text, label + 1, ["(", ")"]) : -1;
      const inner = text.slice(at + 1, label < 0 ? undefined : label);
      if (end > 0) {
        const href = (text.slice(label + 2, end).trim().match(/^<([^>]*)>|^\S+/) ?? [""]).map((part) => part ?? "").findLast(Boolean) ?? "";
        nodes.push(sign === "!" ? { kind: "image", src: href, alt: inner } : { kind: "link", href, inside: inlineOf(inner, false, depth + 1) });
        i = end + 1;
      } else if (open && label < 0) {
        // The bracket has only just opened: its words are written without it.
        i = at + 1;
      } else if (open && text.charAt(label + 1) === "(") {
        // The address has not fully arrived: the words of the link are shown, never its cut address.
        if (sign !== "!") nodes.push(...inlineOf(inner, true, depth + 1));
        i = text.length;
      } else {
        say(text.slice(i, at + 1));
        i = at + 1;
      }
    } else if (sign === "<" && ((ANGLE.lastIndex = i), ANGLE.test(text))) {
      const address = text.slice(i + 1, ANGLE.lastIndex - 1);
      nodes.push({ kind: "link", href: address.includes("://") ? address : `mailto:${address}`, inside: [{ kind: "text", text: address }] });
      i = ANGLE.lastIndex;
    } else if (sign === "h" && !/[\p{L}\p{N}]/u.test(text.charAt(i - 1)) && ((URL_HERE.lastIndex = i), URL_HERE.test(text))) {
      // The punctuation that follows an address is not part of it, except a parenthesis opened inside.
      let address = text.slice(i, URL_HERE.lastIndex);
      for (let cut = ""; cut !== address; ) {
        cut = address;
        address = address.replace(/[.,;:!?'"»*_~\u00a0]+$/, "");
        if (address.endsWith(")") && address.split(")").length > address.split("(").length) address = address.slice(0, -1);
      }
      nodes.push({ kind: "link", href: address, inside: [{ kind: "text", text: address }] });
      i += address.length;
    } else if (sign === "*" || sign === "_" || (sign === "~" && next === "~")) {
      let size = 1;
      while (text.charAt(i + size) === sign) size++;
      const [before, after] = [text.charAt(i - 1), text.charAt(i + size)];
      const word = (c: string) => /[\p{L}\p{N}]/u.test(c);
      const [touchesNext, touchesBefore] = [/\S/.test(after) && (word(after) || !word(before) || !PUNCTUATION.test(after)), /\S/.test(before) && (word(before) || !word(after) || !PUNCTUATION.test(before))];
      // An underscore inside a word, as in snake_case, is never emphasis.
      const opens = touchesNext && (sign !== "_" || !word(before));
      const closes = touchesBefore && (sign !== "_" || !word(after));
      if (opens || closes || (open && after === "")) wrap(nodes, { kind: "marks", sign, size, closes }, opens || (open && after === ""));
      else say(sign.repeat(size));
      i += size;
    } else {
      say(sign);
      i++;
    }
  }
  return settle(nodes, open);
}

const styleOf = (sign: string, size: number): "strong" | "em" | "del" => (sign === "~" ? "del" : size > 1 ? "strong" : "em");

/** Closes, with these signs, what was opened before. What remains of them opens in turn, or becomes text again. */
function wrap(nodes: (Inline | Marks)[], marks: Marks, opens: boolean) {
  while (marks.closes && marks.size > 0) {
    const at = nodes.findLastIndex((n) => n.kind === "marks" && n.sign === marks.sign && (marks.sign !== "~" || (n.size > 1 && marks.size > 1)));
    const from = nodes[at];
    if (at < 0 || from?.kind !== "marks" || at === nodes.length - 1) break;
    const size = Math.min(2, from.size, marks.size);
    nodes.push({ kind: styleOf(marks.sign, size), inside: plain(nodes.splice(at + 1)) });
    from.size -= size;
    marks.size -= size;
    if (from.size === 0) nodes.splice(at, 1);
  }
  if (marks.size === 0) return;
  if (opens) nodes.push(marks);
  else nodes.push({ kind: "text", text: marks.sign.repeat(marks.size) });
}

/** Signs never closed go back to what they were: text. */
const plain = (nodes: readonly (Inline | Marks)[]): Inline[] =>
  nodes.reduce<Inline[]>((out, node) => {
    const text = node.kind === "marks" ? node.sign.repeat(node.size) : node.kind === "text" ? node.text : null;
    const last = out.at(-1);
    if (text === null) out.push(node as Inline);
    else if (last?.kind === "text") out[out.length - 1] = { kind: "text", text: last.text + text };
    else if (text) out.push({ kind: "text", text });
    return out;
  }, []);

function settle(nodes: (Inline | Marks)[], open: boolean): Inline[] {
  if (!open) return plain(nodes);
  // More is arriving: what is open runs to the end, and a mark at the edge of the text waits without showing.
  for (let at = nodes.findLastIndex((n) => n.kind === "marks"); at >= 0; at = nodes.findLastIndex((n) => n.kind === "marks")) {
    const marks = nodes[at];
    if (marks?.kind !== "marks") break;
    let inside = plain(nodes.splice(at + 1));
    nodes.pop();
    if (marks.sign === "~" && marks.size < 2) nodes.push({ kind: "text", text: "~" }, ...inside);
    else if (inside.length) {
      for (let left = marks.size; left > 0; left -= 2) inside = [{ kind: styleOf(marks.sign, Math.min(2, left)), inside }];
      nodes.push(...inside);
    }
  }
  return plain(nodes);
}

/** While it arrives, a last line that is still only a sign (“-”, “##”, “1.”) waits for its content before showing. */
export const heldBack = (text: string): string => text.replace(/(^|\n)[ \t]*(?:[-*_]{1,2}|\+|\d{1,9}[.)]?|#{1,6}|`{1,2}|~{1,2}|>|\|)[ \t]*$/, "$1");

const SAFE = /^(?:https?:|mailto:|tel:|[/#?.]|[\w-]+(?:[/?#.]|$))/i;
/** An address that can be opened, or `null`: `javascript:` and `data:` are not. */
export function safeHref(href: string): string | null {
  // The browser ignores spaces and invisible signs in an address: “java\nscript:” would be read as a script.
  const clean = Array.from(href).filter((c) => c > " " && c !== "\u007f").join("");
  return SAFE.test(clean) && !/^[\w+.-]*(?:script|data):/i.test(clean) ? clean : null;
}

/** The real address of a link whose text names another site: “bank.com” that leads elsewhere. Otherwise, `null`. */
export function hiddenHost(label: string, href: string): string | null {
  const said = label.match(/(?:[\w-]+\.)+[a-z]{2,}/i)?.[0].toLowerCase();
  const real = href.match(/^(?:https?:)?\/\/(?:[^/?#@]*@)?([^/?#:]+)/i)?.[1]?.toLowerCase();
  const bare = (host: string) => host.replace(/^www\./, "");
  return said && real && bare(real) !== bare(said) && !real.endsWith(`.${bare(said)}`) ? real : null;
}

/** The text alone, without any mark: for a copy or for reading aloud. */
export const textOf = (inside: readonly Inline[]): string => inside.map((n) => (n.kind === "text" || n.kind === "code" ? n.text : n.kind === "break" ? "\n" : n.kind === "image" ? n.alt : textOf(n.inside))).join("");
