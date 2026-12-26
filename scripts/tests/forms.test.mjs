/** Les calculs derrière les formulaires, les pages et le tableau de cartes. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./load-component.mjs";

const { nearMail } = await load("packages/ui/interactions/text-field.tsx");
const { sweep } = await load("packages/ui/interactions/choice-list.tsx");
const { pagesOf } = await load("packages/ui/interactions/page-nav.tsx");
const { placeCard } = await load("packages/ui/interactions/kanban-board.tsx");

test("adresse mail : une faute de frappe se corrige, un domaine inconnu se respecte", () => {
  const cases = { "lea@gmial.com": "lea@gmail.com", "lea@gmail.co": "lea@gmail.com", "lea@gmail.fr": "lea@gmail.com", "lea@hotmial.fr": "lea@hotmail.fr", "lea@orage.fr": "lea@orange.fr", "lea@GMAIL.com": null, "lea@yahoo.it": null, "lea@atelier-odile.fr": null, "lea@": null, "@gmial.com": null, lea: null };
  assert.deepEqual(Object.entries(cases).filter(([given, want]) => nearMail(given) !== want).map(([given]) => `${given} : ${nearMail(given)}`), []);
  assert.equal(nearMail("lea@musee.fr", ["musees.fr"]), "lea@musees.fr");
});
test("cases : le passage donne son état, saute les lignes désactivées et s'arrête à la limite", () => {
  const rows = ["a", "b", "c", "d", "e"].map((value) => ({ value, label: value, disabled: value === "c" }));
  assert.deepEqual(sweep(rows, ["e"], 0, 3, true), ["a", "b", "d", "e"]);
  assert.deepEqual(sweep(rows, ["a", "b", "e"], 4, 1, false), ["a"]);
  assert.deepEqual(sweep(rows, [], 0, 4, true, 2), ["a", "b"], "les premières rencontrées");
  assert.deepEqual(sweep(rows, [], 4, 0, true, 2), ["d", "e"], "dans le sens du geste");
});
test("pages : toujours le même nombre de cases, et la page en cours y est toujours", () => {
  for (const room of [7, 9, 11])
    for (const pages of [1, 6, 7, 8, 12, 120])
      for (let page = 1; page <= pages; page++) {
        const cells = pagesOf(page, pages, room);
        assert.equal(cells.length, Math.min(pages, room), `${page}/${pages}, ${room} cases : ${cells}`);
        assert.ok(cells.includes(page));
        assert.equal(cells[0], 1);
        assert.equal(cells.at(-1), pages);
        // Un « … » cache au moins deux pages : pour une seule, autant l'écrire.
        cells.forEach((c, i) => c === null && assert.ok(cells[i + 1] - cells[i - 1] > 2, `${page}/${pages} : ${cells}`));
      }
});
test("tableau : poser une carte ne change pas l'ordre des autres", () => {
  const cards = ["a1", "a2", "b1", "a3"].map((id) => ({ id, column: id[0] }));
  const show = (list) => list.map((c) => `${c.id}${c.column === c.id[0] ? "" : `>${c.column}`}`).join(" ");
  assert.equal(show(placeCard(cards, { id: "a1", column: "b", index: 0 })), "a2 a1>b b1 a3");
  assert.equal(show(placeCard(cards, { id: "a1", column: "a", index: 2 })), "a2 b1 a3 a1");
  assert.equal(show(placeCard(cards, { id: "a1", column: "vide", index: 0 })), "a2 b1 a3 a1>vide");
  assert.equal(show(placeCard(cards, { id: "absente", column: "b", index: 0 })), "a1 a2 b1 a3");
});
