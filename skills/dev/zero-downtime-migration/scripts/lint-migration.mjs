#!/usr/bin/env node
/**
 * Repère dans du SQL PostgreSQL les opérations qui bloquent ou cassent une base en service.
 * Usage : node lint-migration.mjs <fichier.sql> [autre.sql …]
 * Sortie 1 si une opération bloquante est trouvée. Aucune dépendance.
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/** Découpe en instructions, en respectant chaînes, blocs $$ et commentaires. */
export function statements(sql) {
  const out = [];
  let text = "", start = 1, line = 1;
  const push = () => {
    if (text.trim()) out.push({ line: start, sql: text.trim().replace(/\s+/g, " ") });
    text = "";
  };
  for (let i = 0; i < sql.length; ) {
    const rest = sql.slice(i);
    const skip = /^(?:--[^\n]*|\/\*[\s\S]*?\*\/)/.exec(rest)?.[0];
    const keep = skip ? undefined : /^(?:'(?:[^']|'')*'|"(?:[^"]|"")*"|\$(\w*)\$[\s\S]*?\$\1\$)/.exec(rest)?.[0];
    const part = skip ?? keep ?? sql[i];
    if (!skip && part.trim() && !text.trim()) start = line;
    if (part === ";") push();
    else text += skip ? " " : part;
    line += part.split("\n").length - 1;
    i += part.length;
  }
  push();
  return out;
}

const RULES = [
  { id: "rename", level: "bloquant", when: /^ALTER TABLE .*\bRENAME (?:COLUMN |TO |(?!CONSTRAINT)"?\w+"? TO )/i, why: "Le code déployé cherche encore l'ancien nom. Ajouter, écrire en double, basculer, retirer." },
  { id: "type-change", level: "bloquant", when: /\bALTER (?:COLUMN )?"?\w+"? (?:SET DATA )?TYPE\b/i, why: "Réécrit la table sous verrou exclusif, sauf vers text ou un varchar plus long." },
  { id: "not-null", level: "bloquant", when: /\bALTER (?:COLUMN )?"?\w+"? SET NOT NULL/i, why: "Parcourt la table sous verrou, sauf si une contrainte CHECK (… IS NOT NULL) est déjà validée." },
  { id: "blocking-index", level: "bloquant", when: /^CREATE (?:UNIQUE )?INDEX (?!CONCURRENTLY)/i, why: "Bloque les écritures. Employer CREATE INDEX CONCURRENTLY, hors transaction." },
  { id: "validated-constraint", level: "bloquant", when: /\bADD (?:CONSTRAINT "?\w+"? )?(?:FOREIGN KEY|CHECK)\b(?!.*\bNOT VALID\b)/i, why: "Vérifie toutes les lignes sous verrou. Ajouter NOT VALID, puis VALIDATE CONSTRAINT à part." },
  { id: "unique-or-key", level: "bloquant", when: /\bADD (?:CONSTRAINT "?\w+"? )?(?:UNIQUE|PRIMARY KEY)\b(?!.*\bUSING INDEX\b)/i, why: "Construit l'index sous verrou. Le créer avec CONCURRENTLY, puis ADD CONSTRAINT … USING INDEX." },
  { id: "drop", level: "bloquant", when: /\bDROP (?:COLUMN|TABLE)\b/i, why: "Sans retour. Vérifier que plus aucune version déployée ne lit la donnée." },
  { id: "volatile-default", level: "bloquant", when: /\bADD (?:COLUMN )?.*\bDEFAULT (?:gen_random_uuid|uuid_generate_v\d|random|clock_timestamp|nextval)\s*\(/i, why: "Une valeur calculée par ligne réécrit la table. Ajouter la colonne vide, puis remplir par lots." },
  { id: "not-null-without-default", level: "bloquant", when: /\bADD (?:COLUMN )(?!.*\bDEFAULT\b).*\bNOT NULL\b/i, why: "Échoue si la table contient des lignes, et l'ancien code n'écrit pas cette colonne." },
  { id: "mass-update", level: "à revoir", when: /^(?:UPDATE|DELETE FROM)\b(?!.*\bWHERE\b)/i, why: "Touche toutes les lignes en une transaction. Procéder par lots." },
];

export function lint(sql) {
  const list = statements(sql);
  const created = new Set();
  const found = [];
  let inside = false, timeout = false;
  const table = (s) => /(?:TABLE|INDEX.*? ON|UPDATE|FROM)\s+(?:IF (?:NOT )?EXISTS )?(?:ONLY )?"?([\w.]+)"?/i.exec(s)?.[1]?.toLowerCase();
  for (const { line, sql: s } of list) {
    if (/^BEGIN\b|^START TRANSACTION/i.test(s)) inside = true;
    if (/^(?:COMMIT|ROLLBACK)\b/i.test(s)) inside = false;
    if (/^SET (?:LOCAL |SESSION )?lock_timeout/i.test(s)) timeout = true;
    if (/^CREATE TABLE/i.test(s)) created.add(table(s));
    if (/^CREATE (?:UNIQUE )?INDEX CONCURRENTLY/i.test(s) && inside)
      found.push({ line, id: "concurrently-in-transaction", level: "bloquant", why: "PostgreSQL refuse CONCURRENTLY dans une transaction.", sql: s });
    // Une table créée dans la même migration est vide : rien à bloquer.
    if (created.has(table(s)) && !/\bDROP\b/i.test(s)) continue;
    for (const r of RULES) if (r.when.test(s)) found.push({ line, id: r.id, level: r.level, why: r.why, sql: s });
  }
  const touches = list.find(({ sql: s }) => /^ALTER TABLE/i.test(s) && !created.has(table(s)));
  if (touches && !timeout) found.push({ line: touches.line, id: "no-lock-timeout", level: "à revoir", why: "Ajouter SET lock_timeout = '2s' avant la première modification.", sql: touches.sql });
  return found.sort((a, b) => a.line - b.line);
}

function main() {
  const files = process.argv.slice(2);
  if (!files.length) {
    console.error("Usage : node lint-migration.mjs <fichier.sql> [autre.sql …]");
    process.exit(2);
  }
  let blocking = 0;
  for (const file of files) {
    const found = lint(readFileSync(file, "utf8"));
    blocking += found.filter((f) => f.level === "bloquant").length;
    for (const f of found) console.log(`${file}:${f.line}  ${f.level.toUpperCase()}  ${f.id}\n    ${f.sql.slice(0, 100)}\n    ${f.why}`);
    if (!found.length) console.log(`${file} : aucune forme dangereuse connue. Vérifier quand même la taille des tables et le code déployé.`);
  }
  process.exit(blocking ? 1 : 0);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
