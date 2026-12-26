import assert from "node:assert/strict";
import { clip } from "../browser.mjs";

const CLIPBOARD = { permissions: ["clipboard-read", "clipboard-write"] };
/** Un navigateur qui refuse le presse-papiers : page sans HTTPS, permission retirée. */
const noClipboard = () => {
  Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("refusé")) } });
};
const chosen = (page) => page.evaluate(() => getSelection()?.toString() ?? "");
const line = (n) => `const ligne${n} = ${n};`;
const number = (page, n) => page.locator(`[data-line="${n}"] > span`).first();
/** Le haut d'un élément, compté depuis le haut de la conversation. */
const topIn = (page, find) => page.evaluate((text) => {
  const box = document.querySelector('[role="log"]');
  const message = [...document.querySelectorAll("[data-message]")].find((m) => m.textContent.includes(text));
  return message.getBoundingClientRect().top - box.getBoundingClientRect().top;
}, find);

export const cases = [
  // --- Bloc de code ---
  ["Code : « Copier » n'emporte que les lignes choisies, sans leurs numéros", "code-lines", async ({ page, told }) => {
    await number(page, 13).click();
    await number(page, 15).click({ modifiers: ["Shift"] });
    await page.getByRole("button", { name: "Copier 3 lignes" }).click();
    await page.getByRole("button", { name: "Copié" }).waitFor();
    assert.equal(await clip(page), [line(3), line(4), line(5)].join("\n"));
    assert.deepEqual(await told(), ["13-13", "13-15"]);
  }, CLIPBOARD],
  ["Code : au clavier, les lignes se choisissent et Échap les rend", "code-lines", async ({ page, told }) => {
    await page.getByRole("region").focus();
    for (const key of ["Shift+ArrowDown", "Shift+ArrowDown", "Escape"]) await page.keyboard.press(key);
    assert.deepEqual(await told(), ["11-11", "11-12", "rien"]);
  }],
  ["Code : replié, « Copier » emporte quand même tout", "code-lines", async ({ page }) => {
    await page.getByRole("button", { name: "Copier", exact: true }).click();
    await page.getByRole("button", { name: "Copié" }).waitFor();
    assert.equal((await clip(page)).split("\n").length, 30);
  }, CLIPBOARD],
  ["Code : copie refusée, le code est sélectionné et cela se dit", "code-lines", async ({ page, text, soon }) => {
    await page.getByRole("button", { name: "Copier", exact: true }).click();
    await soon(async () => assert.match(await text(), /Le code est sélectionné/));
    const kept = await chosen(page);
    assert.match(kept, /const ligne1 = 1;/);
    assert.doesNotMatch(kept, /^\s*11/, "les numéros partent avec la copie");
  }, { init: noClipboard }],
  ["Code : une ligne montrée du doigt n'est jamais repliée", "code-marked", async ({ page }) => {
    assert.equal(await page.locator('[data-line="25"]').count(), 1);
    assert.equal(await page.locator('[data-line="26"]').count(), 0);
  }],
  ["Code : replier garde le bouton sous le doigt", "code-fold", async ({ page, box, wait }) => {
    const toggle = page.locator("button[aria-expanded]");
    await toggle.click();
    await toggle.scrollIntoViewIfNeeded();
    await wait(100);
    const before = await box(toggle);
    await toggle.click();
    await wait(100);
    const after = await box(toggle);
    assert.ok(Math.abs(after.y - before.y) < 2, `bouton à ${before.y}, puis à ${after.y}`);
  }],

  // --- Markdown ---
  ["Markdown : aucune marque ne se voit pendant que le texte s'écrit", "markdown", async ({ page, wait }) => {
    const seen = [];
    // Jusqu'à la dernière phrase : une machine chargée écrit plus lentement.
    for (let i = 0; i < 200 && !/après le tableau\./.test(seen.at(-1)); i++) {
      seen.push(await page.locator("#scene").innerText());
      await wait(60);
    }
    const bad = seen.find((s) => /\*\*|\]\(|```|\|---|^#{1,3} |^\s*[-*]$/m.test(s));
    assert.equal(bad, undefined);
    assert.match(seen.at(-1), /Une dernière phrase, après le tableau\./);
  }],
  ["Markdown : une sélection survit à la suite du texte", "markdown", async ({ page, soon, wait }) => {
    await soon(async () => assert.equal(await page.locator("#scene h3").count(), 1));
    await page.locator("#scene p").first().evaluate((p) => getSelection().selectAllChildren(p));
    await wait(1200);
    assert.equal(await chosen(page), "Le préavis dure deux mois pour un cadre, et un mois sinon.");
  }],
  ["Markdown : ni script, ni image piégée, et le vrai site est dit", "markdown-trap", async ({ page, text }) => {
    assert.equal(await page.locator("#scene img").count(), 0);
    assert.deepEqual(await page.locator("#scene a").evaluateAll((all) => all.map((a) => new URL(a.href).protocol)), ["https:", "https:"]);
    assert.match(await text(), /banque\.fr \(piege\.example\)/);
    assert.match(await text(), /<img src=x onerror=alert\(1\)>/);
  }],

  // --- Conversation ---
  ["Conversation : elle s'ouvre à la fin", "thread", async ({ page }) => {
    const left = await page.getByRole("log").evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight);
    assert.ok(left < 2, `il reste ${left} px`);
  }],
  ["Conversation : la question posée monte en haut, la réponse ne la chasse pas", "thread", async ({ page, wait }) => {
    await page.locator("#ask").click();
    await wait(1100);
    const first = await topIn(page, "La question");
    assert.ok(Math.abs(first - 16) < 3, `à ${first} px du haut`);
    await wait(1200);
    const then = await topIn(page, "La question");
    assert.ok(Math.abs(then - 16) < 3, `la réponse l'a déplacée à ${then} px`);
  }],
  ["Conversation : la réponse se suit, un pas vers le haut la lâche", "thread", async ({ page, wait, soon }) => {
    const left = () => page.getByRole("log").evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight);
    await page.locator("#ask").click();
    const follow = page.getByRole("button", { name: "Suivre la réponse" });
    await follow.click();
    await wait(600);
    assert.ok((await left()) < 60, `en retard de ${await left()} px`);
    await page.getByRole("log").hover();
    await page.mouse.wheel(0, -200);
    await wait(600);
    assert.ok((await left()) > 150, "la lecture a été ramenée en bas");
    await soon(async () => assert.equal(await follow.count(), 1));
  }],
  ["Conversation : des messages plus anciens ne déplacent pas la lecture", "thread", async ({ page, wait }) => {
    await page.getByRole("log").evaluate((el) => (el.scrollTop = 200));
    await wait(200);
    const before = await topIn(page, "Message 22.");
    await page.locator("#older").evaluate((button) => button.click());
    await wait(300);
    const after = await topIn(page, "Message 22.");
    assert.ok(Math.abs(after - before) < 2, `de ${before} à ${after}`);
  }],
  ["Conversation : une correction refusée garde le texte, et le dit", "thread", async ({ page, text, soon }) => {
    await page.getByRole("button", { name: "Corriger" }).last().click();
    const field = page.getByRole("textbox", { name: "Corriger le message" });
    await field.fill("Texte corrigé");
    await page.keyboard.press("Enter");
    await soon(async () => assert.match(await text(), /La correction n’est pas partie/));
    assert.equal(await field.inputValue(), "Texte corrigé");
  }],
  ["Conversation : vide, elle dit quoi faire", "thread-none", async ({ text }) => assert.match(await text(), /Posez une question/)],

  // --- Terminal ---
  ["Terminal : une réussite se replie, un échec garde sa fin", "terminal", async ({ page, text }) => {
    const said = await text();
    assert.match(said, /14 lignes au-dessus/);
    assert.equal(said.split("ok 1 ").length - 1, 1, "l'échec, court, devait rester entier");
    await page.getByRole("button", { name: "14 lignes au-dessus" }).click();
    assert.equal((await text()).split("ok 1 ").length - 1, 2);
  }],
  ["Terminal : la flèche haut rappelle la commande, et la saisie retrouve le focus", "terminal", async ({ page, soon, told }) => {
    const field = page.getByRole("textbox", { name: "Commande à lancer" });
    await field.focus();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    assert.equal(await field.inputValue(), "pnpm test");
    await page.keyboard.press("Enter");
    assert.deepEqual(await told(), ["pnpm test"]);
    await soon(async () => assert.equal(await page.evaluate(() => document.activeElement?.tagName), "INPUT"));
  }],
  ["Terminal : Ctrl + C arrête, sauf s'il y a du texte à copier", "terminal-busy", async ({ page, told }) => {
    await page.getByRole("log").focus();
    await page.locator("pre").first().evaluate((pre) => getSelection().selectAllChildren(pre));
    await page.keyboard.press("Control+c");
    assert.deepEqual(await told(), []);
    await page.evaluate(() => getSelection().removeAllRanges());
    await page.keyboard.press("Control+c");
    assert.deepEqual(await told(), ["arrêt 3"]);
  }],
  ["Terminal : vide, il le dit", "terminal-none", async ({ text }) => assert.match(await text(), /Aucune commande/)],

  // --- Appel ---
  ["Appel : un enregistrement absent se dit, la transcription reste", "call-broken", async ({ page, text, soon }) => {
    await soon(async () => assert.match(await text(), /ne se charge pas/));
    assert.equal(await page.getByRole("button", { name: "Écouter", exact: true }).isDisabled(), true);
    assert.match(await text(), /Demain à dix heures/);
  }, { quiet: ["Failed to load resource"] }],
  ["Appel : au clavier, on va de phrase en phrase, et l'attente se voit", "call", async ({ page, text }) => {
    const track = page.getByRole("slider");
    await track.focus();
    await page.keyboard.press("PageUp");
    await page.keyboard.press("PageUp");
    assert.equal(await track.getAttribute("aria-valuenow"), "9");
    assert.match(await track.getAttribute("aria-valuetext"), /Demain à dix heures/);
    assert.match(await text(), /4 s d’attente/);
    await page.keyboard.press("End");
    assert.equal(await track.getAttribute("aria-valuenow"), "12");
  }],
];
