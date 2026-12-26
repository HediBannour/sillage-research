/** De quoi ouvrir une pièce seule dans un navigateur, la manipuler et noter ce qui est attendu. Sert aux contrôles d'interaction. Des noms de pièces en arguments : elles seules. */
import { keepCopies, lanes, launch, patience, why } from "./browser.mjs";

export const base = process.env.BASE ?? "http://localhost:4173";
const browser = await launch();
const results = [];
const only = process.argv.slice(2);

// Peu de pages à la fois : au-delà, les délais mesurés sont ceux de la machine, pas ceux du composant.
let free = lanes(5, true);
const waiting = [];
const enter = () => (free > 0 ? void free-- : new Promise((go) => waiting.push(go)));
const leave = () => (waiting.length ? waiting.shift()() : free++);

export async function scene(name, act, { query = "", kind = "components", permissions = [], init } = {}) {
  if (only.length && !only.includes(name)) return;
  await enter();
  const context = await browser.newContext({ viewport: { width: 900, height: 720 }, permissions });
  const page = await context.newPage();
  page.setDefaultTimeout(12000 * patience);
  await page.addInitScript(keepCopies);
  if (init) await page.addInitScript(init);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const expect = (label, ok, got) => results.push({ name: name + query, label, ok: Boolean(ok), got });
  try {
    await page.goto(`${base}/preview/${kind}/${name}${query}`, { waitUntil: "load", timeout: 15000 * patience });
    // La pièce arrive après la page : sur une machine chargée, une demi-seconde ne suffit pas.
    await page.locator(".isolated > *").first().waitFor({ state: "attached" });
    await page.waitForTimeout(500);
    await act(page, expect);
  } catch (e) {
    expect("parcours", false, why(e));
  }
  expect("aucune erreur de page", errors.length === 0, errors[0]);
  await context.close();
  leave();
}
export const focused = (page) => page.evaluate(() => document.activeElement?.textContent?.trim().slice(0, 60) ?? "");
/** Attend qu'une condition soit vraie, sans parier sur un délai. */
export const until = async (read, wanted, ms = 3000) => {
  const end = Date.now() + ms * patience;
  let value = await read();
  while (!wanted(value) && Date.now() < end) {
    await new Promise((r) => setTimeout(r, 40));
    value = await read();
  }
  return value;
};
export const lands = async (page, start) => {
  const text = await until(() => focused(page), (t) => t.startsWith(start));
  return [text.startsWith(start), text];
};
/** Le texte est visible, ou le devient dans les trois secondes. */
export const has = (page, text) => page.getByText(text, { exact: false }).first().waitFor({ timeout: 3000 * patience }).then(() => true, () => false);

/** Ferme le navigateur, écrit le bilan, et sort en erreur s'il manque quelque chose. */
export async function report(what) {
  await browser.close();
  const bad = results.filter((r) => !r.ok);
  if (only.length && !results.length) throw new Error(`Aucune vérification ici pour ${only.join(", ")}.`);
  for (const name of [...new Set(results.map((r) => r.name))]) {
    const own = results.filter((r) => r.name === name);
    console.log(`${own.every((r) => r.ok) ? "VERT " : "ROUGE"} ${name} (${own.filter((r) => r.ok).length}/${own.length})`);
  }
  for (const r of bad) console.log(`  ✗ ${r.name} : ${r.label}${r.got !== undefined ? ` [${r.got}]` : ""}`);
  console.log(`${results.length - bad.length}/${results.length} ${what}.`);
  process.exit(bad.length ? 1 : 0);
}
