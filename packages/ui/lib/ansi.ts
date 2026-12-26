/**
 * ansi : lit la sortie brute d'une commande, couleurs et lignes réécrites comprises.
 * Les couleurs de la commande deviennent celles de la page : elles restent lisibles en clair comme en sombre.
 */
export type AnsiTone = "bad" | "good" | "warn" | "info" | "note" | "soft";
export interface AnsiPart {
  text: string;
  tone?: AnsiTone;
  bold?: boolean;
  dim?: boolean;
  underline?: boolean;
}
type Style = Omit<AnsiPart, "text">;

const BASE: readonly (AnsiTone | undefined)[] = ["soft", "bad", "good", "warn", "info", "note", "info", undefined];

/** La teinte la plus proche d'une couleur quelconque. Un gris sombre s'efface, un gris clair est du texte. */
function toneOf(r: number, g: number, b: number): AnsiTone | undefined {
  const [high, low] = [Math.max(r, g, b), Math.min(r, g, b)];
  if (high - low < 32) return high < 150 ? "soft" : undefined;
  const turn = high === r ? (g - b) / (high - low) : high === g ? 2 + (b - r) / (high - low) : 4 + (r - g) / (high - low);
  const hue = (turn * 60 + 360) % 360;
  return hue < 20 || hue >= 335 ? "bad" : hue < 72 ? "warn" : hue < 170 ? "good" : hue < 265 ? "info" : "note";
}
function indexed(n: number): AnsiTone | undefined {
  if (n < 16) return n === 8 ? "soft" : BASE[n % 8];
  if (n > 231) return n < 246 ? "soft" : undefined;
  const step = (v: number) => (v ? 55 + v * 40 : 0);
  const at = n - 16;
  return toneOf(step(Math.floor(at / 36)), step(Math.floor(at / 6) % 6), step(at % 6));
}

/** Applique une suite de codes, « 1;31 », au style en cours. */
function restyle(style: Style, codes: string): Style {
  const list = codes.split(/[;:]/).map(Number);
  let next = { ...style };
  for (let i = 0; i < list.length; i++) {
    const code = list[i] ?? 0;
    if (code === 0) next = {};
    else if (code === 1) next.bold = true;
    else if (code === 2) next.dim = true;
    else if (code === 4) next.underline = true;
    else if (code === 22) next = { ...next, bold: undefined, dim: undefined };
    else if (code === 24) next.underline = undefined;
    else if (code >= 30 && code <= 37) next.tone = BASE[code - 30];
    else if (code >= 90 && code <= 97) next.tone = code === 90 ? "soft" : BASE[code - 90];
    else if (code === 39) next.tone = undefined;
    else if (code === 38 || code === 48) {
      const [kind, a = 0, b = 0, c = 0] = list.slice(i + 1);
      if (code === 38) next.tone = kind === 5 ? indexed(a) : toneOf(a, b, c);
      i += kind === 5 ? 2 : 4;
    }
  }
  return next;
}

/** Échappement et cloche, remplacés par leur dessin : un code de contrôle ne se cherche pas dans un texte. */
const visible = (text: string) => text.replaceAll(String.fromCharCode(27), "␛").replaceAll(String.fromCharCode(7), "␇").replaceAll(String.fromCharCode(8), "");
const ORDERS = /␛(?:\[([\d;:?]*)[ -/]*([@-~])|\](?:(?!␇|␛\\)[\s\S])*(?:␇|␛\\|$)|[()][\dA-Z]|[=>\dA-Z]|\[[\d;:?]*$|$)/g;

/** Les lignes que l'on verrait à la fin dans un terminal : une barre de progression n'y laisse que son dernier état. */
export function ansiLines(output: string): AnsiPart[][] {
  const text = visible(output).replaceAll("\r\n", "\n");
  const lines: AnsiPart[][] = [[]];
  let style: Style = {};
  let row = 0;
  /** Le curseur est revenu au début d'une ligne déjà écrite : la suite la remplace. */
  let over = false;
  const put = (part: string) => {
    if (!part) return;
    if (over) lines[row] = [];
    over = false;
    (lines[row] ??= []).push({ text: part, ...style });
  };
  const write = (part: string) =>
    part.split(/([\n\r])/).forEach((piece) => {
      if (piece === "\n") {
        row++;
        over = row < lines.length;
        lines[row] ??= [];
      } else if (piece === "\r") over = true;
      else put(piece);
    });
  let last = 0;
  for (const match of text.matchAll(ORDERS)) {
    write(text.slice(last, match.index));
    last = match.index + match[0].length;
    const [, codes = "", order] = match;
    const times = Math.max(1, Number.parseInt(codes, 10) || 1);
    if (order === "m") style = restyle(style, codes);
    else if (order === "A" || order === "F") {
      row = Math.max(0, row - times);
      over = true;
    } else if (order === "B" || order === "E") {
      for (let i = 0; i < Math.min(times, 200); i++) lines[++row] ??= [];
      over = true;
    } else if (order === "K" && (over || codes === "2" || codes === "1")) lines[row] = [];
    else if (order === "J" && codes !== "1") {
      if (codes === "2" || codes === "3") row = 0;
      lines.length = row + 1;
      if (over || row === 0) lines[row] = [];
    }
  }
  write(text.slice(last));
  while (lines.length > 1 && !lines.at(-1)?.length) lines.pop();
  return lines;
}

/** La même sortie, sans aucune couleur : ce que l'on copie. */
export const ansiText = (output: string) => ansiLines(output).map((line) => line.map((p) => p.text).join("")).join("\n");
