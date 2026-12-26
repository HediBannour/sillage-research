/** letters: where each letter of a text is really drawn. The browser knows it, kerning and line breaks included. */

export interface Letter {
  text: string;
  /** Position in the element, in pixels. */
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Scripts whose letters join or recompose with each other: separating them would break the word. */
const JOINED = /[\u0600-\u08ff\u0900-\u0dff\u0f00-\u109f\u1780-\u18af\ufb50-\ufdff\ufe70-\ufeff]/;

/** A text in whole letters: an accent, a flag or a composed emoji stays in one piece. A joined script is cut at words. */
export function lettersIn(text: string): string[] {
  if (typeof Intl.Segmenter === "undefined") return JOINED.test(text) ? text.split(/(\s+)/).filter(Boolean) : [...text];
  return Array.from(new Intl.Segmenter(undefined, { granularity: JOINED.test(text) ? "word" : "grapheme" }).segment(text), (part) => part.segment);
}

/** Measures the visible letters of an element that only contains text. `box`: reference frame, the element itself by default. */
export function measureLetters(el: HTMLElement, box: Element = el): Letter[] {
  const node = el.firstChild;
  if (!(node instanceof Text)) return [];
  const from = box.getBoundingClientRect();
  // An enlarged or reduced ancestor would skew everything: back to the pixels of the element.
  const scale = from.width / ((box as HTMLElement).offsetWidth || from.width) || 1;
  const range = document.createRange();
  let at = 0;
  return lettersIn(node.data).flatMap((text) => {
    range.setStart(node, at);
    range.setEnd(node, (at += text.length));
    if (!text.trim()) return [];
    const rect = range.getClientRects()[0];
    return rect ? [{ text, left: (rect.left - from.left) / scale, top: (rect.top - from.top) / scale, width: rect.width / scale, height: rect.height / scale }] : [];
  });
}
