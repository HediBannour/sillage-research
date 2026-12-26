import assert from "node:assert/strict";
import { test } from "node:test";
import { effort, load } from "./load-component.mjs";

const { blocksOf, firstLevel, heldBack, hiddenHost, inlineOf, piecesOf, safeHref, textOf } = await load("packages/ui/lib/markdown.ts");
const kinds = (text, open) => blocksOf(text, open).map((b) => b.kind);
/** Écrit un arbre en une ligne : « gras(a italique(b)) ». */
const show = (inside) => inside.map((n) => (n.kind === "text" ? n.text : n.kind === "code" ? `code(${n.text})` : n.kind === "break" ? "⏎" : n.kind === "image" ? `image(${n.alt}|${n.src})` : `${n.kind}(${show(n.inside)}${n.kind === "link" ? `|${n.href}` : ""})`)).join("");
const line = (text, open) => show(inlineOf(text, open));

const DOCUMENT = `# Remboursements

Le délai est de **quatorze jours**, sauf pour les *cartes cadeaux* et le code \`REF_2\`.
Voir [les conditions](https://exemple.fr/cgv "CGV") ou ~~l'ancienne page~~.

1. Ouvrir la facture
2. Vérifier :
   - le montant,
   - la **carte**
3. Envoyer

- [x] Prévenir le client
- [ ] Clore

| Motif | Part |
|:------|-----:|
| Retard | 12 % |
| \`a|b\` | 3 % |

> Un remboursement ne s'annule pas.
> Il se compense.

\`\`\`ts
const a = 1; // **pas gras**

- pas une liste
\`\`\`

---

Fin.`;

test("Markdown : chaque sorte de bloc est reconnue", () => {
  assert.deepEqual(kinds(DOCUMENT), ["heading", "text", "list", "list", "table", "quote", "code", "rule", "text"]);
  const [, , steps, tasks, table, , code] = blocksOf(DOCUMENT);
  assert.deepEqual([steps.ordered, steps.items.length, steps.items[1].blocks[1].kind, steps.items[1].blocks[1].items.length], [true, 3, "list", 2]);
  assert.deepEqual(tasks.items.map((i) => i.done), [true, false]);
  assert.deepEqual([table.align, table.head.length, table.rows.length, show(table.rows[1][0])], [[null, "end"], 2, 2, "code(a|b)"]);
  assert.deepEqual([code.lang, code.text, code.open], ["ts", "const a = 1; // **pas gras**\n\n- pas une liste", false]);
});
test("Markdown : gras, italique, code, liens", () => {
  assert.equal(line("a **b *c* d** e"), "a strong(b em(c) d) e");
  assert.equal(line("***a*** et __b__ et _c_"), "em(strong(a)) et strong(b) et em(c)");
  assert.equal(line("snake_case_name, 5 * 3 * 2, 2*3"), "snake_case_name, 5 * 3 * 2, 2*3");
  assert.equal(line("`a **b**` et ``c ` d``"), "code(a **b**) et code(c ` d)");
  assert.equal(line("[a **b**](https://x.fr/a_(b) \"t\")"), "link(a strong(b)|https://x.fr/a_(b))");
  assert.equal(line("Voir https://x.fr/a_b(c), puis <moi@x.fr>."), "Voir link(https://x.fr/a_b(c)|https://x.fr/a_b(c)), puis link(moi@x.fr|mailto:moi@x.fr).");
  assert.equal(line("a  \nb\nc\\\nd"), "a⏎b c⏎d");
  assert.equal(line("\\*pas gras\\* et l'été **« a »**."), "*pas gras* et l'été strong(« a »).");
  assert.equal(line("![plan](https://x.fr/p.png)"), "image(plan|https://x.fr/p.png)");
  assert.equal(line("[1] et [a] (b)"), "[1] et [a] (b)");
  assert.equal(line("**a"), "**a", "terminé, une marque jamais fermée reste écrite");
  assert.equal(line("Un**mot**collé"), "Unstrong(mot)collé");
});
test("Markdown : pendant l'arrivée, aucune marque ne se montre", () => {
  const words = (block) => {
    if (block.kind === "list") return block.items.flatMap((i) => i.blocks.map(words)).join(" ");
    if (block.kind === "quote") return block.blocks.map(words).join(" ");
    if (block.kind === "table") return [...block.head, ...block.rows.flat()].map(textOf).join(" ");
    return block.kind === "rule" || block.kind === "code" ? "" : textOf(block.inside);
  };
  for (let i = 0; i <= DOCUMENT.length; i++) {
    const cut = DOCUMENT.slice(0, i);
    const seen = blocksOf(heldBack(cut), true).map(words).join("\n");
    assert.ok(!/\*\*|\]\(|https|~~|```|(?:^|\n)[#>|-]|\|\s*:?-/.test(seen.replaceAll("a|b", "")), `coupé à ${i} : ${JSON.stringify(seen.slice(-60))}`);
  }
});
test("Markdown : un bloc fini ne change plus quand la suite arrive", () => {
  const whole = piecesOf(DOCUMENT);
  for (let i = 0; i <= DOCUMENT.length; i++) {
    const now = piecesOf(DOCUMENT.slice(0, i)).slice(0, -1);
    assert.deepEqual(now, whole.slice(0, now.length), `coupé à ${i}`);
  }
});
test("Markdown : la suite d'une ligne ouverte s'applique tout de suite", () => {
  assert.equal(line("Un **mot en cou", true), "Un strong(mot en cou)");
  assert.equal(line("Un **mot *double", true), "Un strong(mot em(double))");
  assert.equal(line("Un **", true), "Un ");
  assert.equal(line("Voir [la page](https://exe", true), "Voir la page");
  assert.equal(line("Le code `REF", true), "Le code code(REF)");
  assert.deepEqual(kinds("| Motif | Part |", true), ["table"]);
  assert.deepEqual(kinds("```ts\nconst a", true), ["code"]);
});
test("Markdown : le premier titre donne le niveau, pas un dièse dans du code", () => {
  const level = (text) => firstLevel(piecesOf(text));
  assert.equal(level("### Trois causes\n\n#### La première\n\n## Et après"), 3);
  assert.equal(level("```bash\n# installer\npnpm i\n```\n\n## Ensuite"), 2);
  assert.equal(level("#hashtag, pas un titre\n\n- un\n- deux"), 1);
});

test("Markdown : une adresse dangereuse n'est jamais un lien", () => {
  for (const bad of ["javascript:alert(1)", "JaVaScript:alert(1)", " java\nscript:alert(1)", "data:text/html,x", "vbscript:x", "\u0001javascript:x", "file:///etc/passwd", ""]) assert.equal(safeHref(bad), null, bad);
  for (const good of ["https://x.fr", "http://x.fr", "/aide", "#titre", "?q=1", "mailto:a@b.fr", "tel:+33100000000", "docs/a.md", "../a"]) assert.equal(safeHref(good), good);
});
test("Markdown : un lien qui cite un autre site montre le vrai", () => {
  assert.equal(hiddenHost("banque.fr", "https://banque.fr.piege.com/a"), "banque.fr.piege.com");
  assert.equal(hiddenHost("https://banque.fr/compte", "//piege.com"), "piege.com");
  assert.equal(hiddenHost("banque.fr", "https://moi@www.banque.fr/a"), null);
  assert.equal(hiddenHost("docs.exemple.fr", "https://exemple.fr/docs"), "exemple.fr");
  assert.equal(hiddenHost("les conditions", "https://exemple.fr"), null);
});
test("Markdown : un texte fait pour le ralentir se lit quand même vite", () => {
  const spent = effort(() => {
    for (const part of ["*a ", "a* ", "**a_b", "[", "[a](", "`", "``a", "<https://", "![", "~~a", "> ", "- ", "| a ", "\\", "_a_*b*"]) blocksOf(part.repeat(4000), true);
  });
  assert.ok(spent < 1500, `${spent} ms`);
});
