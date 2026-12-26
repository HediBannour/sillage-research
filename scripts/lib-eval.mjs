import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Ce que le modèle a sous les yeux pendant un essai : le skill et ses références. */
export const shown = (skill, root) =>
  skill.body + skill.files.filter((f) => f.startsWith("references/")).map((f) => `\n\n--- ${f} ---\n${readFileSync(join(root, skill.folder, f), "utf8")}`).join("");

/** Empreinte courte : si elle change, la mesure ne vaut plus pour le skill d'aujourd'hui. */
export const mark = (text) => createHash("sha256").update(text).digest("hex").slice(0, 12);

/**
 * Un cas d'évaluation qui reprend l'exemple de son skill mesure la mémoire du modèle, pas la méthode :
 * la réponse est déjà sous ses yeux. Ce fichier repère les reprises, `check-skills.mjs` les refuse.
 */

/** Mots sans accents ni ponctuation. « 1 840 » devient un seul nombre. */
const words = (text) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/(\d)[\s\u00a0\u202f](?=\d{3}(?!\d))/g, "$1")
    .match(/[a-z0-9]+/g) ?? [];

/** Nombres que deux situations partagent sans que l'une copie l'autre. */
const USUAL = new Set(["10", "12", "15", "20", "24", "30", "31", "50", "60", "100", "1000", "2025", "2026", "2027"]);

export const MOST_WORDS = 7;
export const MOST_NUMBERS = 2;

/** La plus longue suite de mots commune au skill et à la demande, et les nombres distinctifs communs. */
export function repeats(skill, input) {
  const known = words(skill), asked = words(input);
  const text = ` ${known.join(" ")} `;
  let run = "", length = 0;
  for (let i = 0; i < asked.length; i++)
    for (let n = length + 1; i + n <= asked.length; n++) {
      const part = asked.slice(i, i + n).join(" ");
      if (!text.includes(` ${part} `)) break;
      run = part;
      length = n;
    }
  const numbers = new Set(known.filter((w) => /^\d{2,}$/.test(w) && !USUAL.has(w)));
  const shared = [...new Set(asked.filter((w) => numbers.has(w)))];
  return { run, length, numbers: shared, copied: length > MOST_WORDS || shared.length > MOST_NUMBERS };
}
