/** letters : où chaque lettre d'un texte est réellement dessinée. Le navigateur le sait, crénage et retours à la ligne compris. */

export interface Letter {
  text: string;
  /** Position dans l'élément, en pixels. */
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Écritures dont les lettres s'attachent ou se recomposent entre elles : les séparer casserait le mot. */
const JOINED = /[\u0600-\u08ff\u0900-\u0dff\u0f00-\u109f\u1780-\u18af\ufb50-\ufdff\ufe70-\ufeff]/;

/** Un texte en lettres entières : un accent, un drapeau ou un emoji composé reste d'un seul tenant. Une écriture liée se coupe aux mots. */
export function lettersIn(text: string): string[] {
  if (typeof Intl.Segmenter === "undefined") return JOINED.test(text) ? text.split(/(\s+)/).filter(Boolean) : [...text];
  return Array.from(new Intl.Segmenter(undefined, { granularity: JOINED.test(text) ? "word" : "grapheme" }).segment(text), (part) => part.segment);
}

/** Mesure les lettres visibles d'un élément qui ne contient que du texte. `box` : cadre de référence, l'élément lui-même par défaut. */
export function measureLetters(el: HTMLElement, box: Element = el): Letter[] {
  const node = el.firstChild;
  if (!(node instanceof Text)) return [];
  const from = box.getBoundingClientRect();
  // Un ancêtre agrandi ou réduit fausserait tout : on revient aux pixels de l'élément.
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
