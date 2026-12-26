#!/usr/bin/env node
/**
 * Finds, in PostgreSQL SQL, the operations that block or break a live database.
 * Usage: node lint-migration.mjs <file.sql> [other.sql …]
 * Exits with 1 if a blocking operation is found. No dependency.
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/** Splits into statements, respecting strings, $$ blocks and comments. */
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
  { id: "rename", level: "blocking", when: /^ALTER TABLE .*\bRENAME (?:COLUMN |TO |(?!CONSTRAINT)"?\w+"? TO )/i, why: "The deployed code still looks for the old name. Add, write to both, switch over, remove." },
  { id: "type-change", level: "blocking", when: /\bALTER (?:COLUMN )?"?\w+"? (?:SET DATA )?TYPE\b/i, why: "Rewrites the table under an exclusive lock, except to text or to a longer varchar." },
  { id: "not-null", level: "blocking", when: /\bALTER (?:COLUMN )?"?\w+"? SET NOT NULL/i, why: "Scans the table under a lock, unless a CHECK constraint (… IS NOT NULL) is already validated." },
  { id: "blocking-index", level: "blocking", when: /^CREATE (?:UNIQUE )?INDEX (?!CONCURRENTLY)/i, why: "Blocks writes. Use CREATE INDEX CONCURRENTLY, outside a transaction." },
  { id: "validated-constraint", level: "blocking", when: /\bADD (?:CONSTRAINT "?\w+"? )?(?:FOREIGN KEY|CHECK)\b(?!.*\bNOT VALID\b)/i, why: "Checks every row under a lock. Add NOT VALID, then VALIDATE CONSTRAINT separately." },
  { id: "unique-or-key", level: "blocking", when: /\bADD (?:CONSTRAINT "?\w+"? )?(?:UNIQUE|PRIMARY KEY)\b(?!.*\bUSING INDEX\b)/i, why: "Builds the index under a lock. Create it with CONCURRENTLY, then ADD CONSTRAINT … USING INDEX." },
  { id: "drop", level: "blocking", when: /\bDROP (?:COLUMN|TABLE)\b/i, why: "No way back. Check that no deployed version still reads the data." },
  { id: "volatile-default", level: "blocking", when: /\bADD (?:COLUMN )?.*\bDEFAULT (?:gen_random_uuid|uuid_generate_v\d|random|clock_timestamp|nextval)\s*\(/i, why: "A value computed per row rewrites the table. Add the column empty, then fill it in batches." },
  { id: "not-null-without-default", level: "blocking", when: /\bADD (?:COLUMN )(?!.*\bDEFAULT\b).*\bNOT NULL\b/i, why: "Fails if the table has rows, and the old code does not write this column." },
  { id: "mass-update", level: "to review", when: /^(?:UPDATE|DELETE FROM)\b(?!.*\bWHERE\b)/i, why: "Touches every row in one transaction. Work in batches." },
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
      found.push({ line, id: "concurrently-in-transaction", level: "blocking", why: "PostgreSQL refuses CONCURRENTLY inside a transaction.", sql: s });
    // A table created in the same migration is empty: nothing to block.
    if (created.has(table(s)) && !/\bDROP\b/i.test(s)) continue;
    for (const r of RULES) if (r.when.test(s)) found.push({ line, id: r.id, level: r.level, why: r.why, sql: s });
  }
  const touches = list.find(({ sql: s }) => /^ALTER TABLE/i.test(s) && !created.has(table(s)));
  if (touches && !timeout) found.push({ line: touches.line, id: "no-lock-timeout", level: "to review", why: "Add SET lock_timeout = '2s' before the first change.", sql: touches.sql });
  return found.sort((a, b) => a.line - b.line);
}

function main() {
  const files = process.argv.slice(2);
  if (!files.length) {
    console.error("Usage: node lint-migration.mjs <file.sql> [other.sql …]");
    process.exit(2);
  }
  let blocking = 0;
  for (const file of files) {
    const found = lint(readFileSync(file, "utf8"));
    blocking += found.filter((f) => f.level === "blocking").length;
    for (const f of found) console.log(`${file}:${f.line}  ${f.level.toUpperCase()}  ${f.id}\n    ${f.sql.slice(0, 100)}\n    ${f.why}`);
    if (!found.length) console.log(`${file}: no known dangerous form. Still check the size of the tables and the deployed code.`);
  }
  process.exit(blocking ? 1 : 0);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
