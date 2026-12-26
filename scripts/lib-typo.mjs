/** La typographie française d'un fichier de code : espaces insécables devant « : ; ? ! », apostrophes courbes. Le code montré, les classes et les shaders n'y passent pas. */
import ts from "typescript";

const BEFORE = / (?=[:;!?»](?:[\s.,)…»]|$))/g;
const AFTER = /« /g;
/** En fin de texte, seulement après une élision, « d'${…} » : ailleurs, le guillemet ferme un mot, comme dans une requête SQL. */
const APOSTROPHE = /(?<=\p{L})'(?=[\p{L}\d«])|(?<=(?<!\p{L})(?:[cdjlmnst]|\p{L}*qu|entr))'(?=\$?$)/giu;
const UNIT = "(?:€|%|‰|°C?|[KMGT][oB]|[kMG]?Hz|k?Wh?|[kmcµn]?m[²³]?|[km]?g|[mcd]?[lL]|ha|min|ms|[hsjc]|px|dB|am|pm|ft|lb|oz)(?![\\p{L}\\d'’=(])";
/** Un nombre et son unité, « 9 h 30 », « 12 000 » : la fin de ligne passe avant ou après, jamais au milieu. */
const MEASURE = new RegExp(`(?<=\\d) (?=${UNIT})|(?<=\\d h) (?=\\d\\d(?!\\d))|(?<=(?<![\\w.,-])\\d{1,3}(?: \\d{3})*) (?=\\d{3}(?!\\d|px|%))`, "gu");
/** Après une valeur calculée : `${poids} Ko`. */
const MEASURED = new RegExp(`^ (?=${UNIT})`, "u");
/** Un tracé, une boîte de vue, des classes, une ombre : des nombres qui ne se lisent pas. */
const isDrawing = (text) => /^[`"']?\s*[Mm] ?(?:-?\d|\$\{)/.test(text) || /^[`"']?[\d\s.,-]+[`"']?$/.test(text) && text.trim().split(/\s+/).length > 2 || /\b(?:rotate|translate|scale|matrix|polygon|inset|cubic-bezier|rgb|hsl|calc|var)\w*\(|\d(?:px|rem|em|%|deg|fr)(?![\p{L}\d])/u.test(text) || (/(?:^|\s)-?[a-z]+(?:-[a-z]+)*-(?:\d|\[)/.test(text) && !/[à-ÿ’«]|, /.test(text));
/** Les nombres d'un texte, liés à ce qui les suit. */
export const tie = (text, nbsp = "\u00a0") => (isDrawing(text) ? text : text.replace(MEASURE, nbsp));

/** Du code montré à l'écran, une classe, un type ou une police CSS : pas de la typographie. */
const isCode = (text) => /(?:\d|^)(?:px|rem|em) ['"]/.test(text) || /=>|[{}]|\bconst\b|\bimport\b|\s\?\s\w+\s:\s|--\w+:/.test(text) || /^[\w\s:[\]()/%.,&>*!-]+$/.test(text) && !/ [:;!?»]/.test(text);

/** Un shader est coupé par ses `${…}` : on juge le gabarit entier, pas le morceau. */
const inShader = (node) => {
  const whole = ts.isTemplateHead(node) ? node.parent : ts.isTemplateMiddle(node) || ts.isTemplateTail(node) ? node.parent.parent : ts.isNoSubstitutionTemplateLiteral(node) ? node : null;
  return whole !== null && /\b(?:vec[234]|uniform|varying|gl_\w+|void main)\b|#include </.test(whole.getText());
};

/** Les textes à reprendre : leur place, ce qui est écrit, ce qu'il faudrait écrire. Les nombres ne sont liés que dans les sites entiers, où les phrases vont à la ligne. */
export function oversights(path, source) {
  const measured = /saas-sites\//.test(path);
  const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found = [];
  const visit = (node, attribute) => {
    if (ts.isJsxAttribute(node)) attribute = node.name.getText();
    if (ts.isPropertyAssignment(node) && node.name.getText() === "usage") return;
    const jsx = ts.isJsxText(node) || (ts.isStringLiteral(node) && ts.isJsxAttribute(node.parent));
    const text = ts.isJsxText(node) || ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node);
    if (text && attribute !== "className" && attribute !== "style" && attribute !== "d" && !inShader(node)) {
      // Dans du JSX, l’espace qui suit une valeur fait partie du texte : `getStart` la sauterait.
      const start = ts.isJsxText(node) ? node.pos : node.getStart(tree, false);
      const raw = source.slice(start, node.getEnd());
      const nbsp = jsx ? "&nbsp;" : "\\u00a0";
      const written = ts.isJsxText(node) ? raw : raw.slice(1, -1);
      let better = isCode(written) ? written : written.replace(BEFORE, nbsp).replace(AFTER, `«${nbsp}`).replace(APOSTROPHE, "’");
      const whole = ts.isTemplateHead(node) ? node.parent.getText() : ts.isTemplateMiddle(node) || ts.isTemplateTail(node) ? node.parent.parent.getText() : written;
      if (measured && !isDrawing(whole) && !/^(?:viewBox|points|transform|strokeDasharray)$/.test(attribute ?? "")) {
        better = tie(better, nbsp);
        if (ts.isTemplateMiddle(node) || ts.isTemplateTail(node) || (ts.isJsxText(node) && source[start - 1] === "}")) better = better.replace(MEASURED, nbsp);
      }
      const at = start + (ts.isJsxText(node) ? 0 : 1);
      if (better !== written) found.push({ at, line: tree.getLineAndCharacterOfPosition(at).line + 1, written, better });
    }
    ts.forEachChild(node, (child) => visit(child, attribute));
  };
  visit(tree);
  return found;
}
/** Le même fichier, repris. */
export const typeset = (path, source) => oversights(path, source).sort((a, b) => b.at - a.at).reduce((text, { at, written, better }) => text.slice(0, at) + better + text.slice(at + written.length), source);
