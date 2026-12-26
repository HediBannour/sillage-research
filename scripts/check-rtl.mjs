#!/usr/bin/env node
/**
 * Chaque composant sur une page de droite à gauche : la mise en page s'inverse, pas les valeurs. « +87 » ne devient pas « 87+ ».
 * Usage : node scripts/check-rtl.mjs   (serveur lancé, BASE pour changer d'adresse)
 */
import { readFileSync } from "node:fs";
import { report, scene } from "./scene.mjs";

const { components } = JSON.parse(readFileSync(new URL("../apps/showcase/src/generated/catalog.json", import.meta.url), "utf8"));

await Promise.all(
  components.map(({ name }) =>
    scene(name, async (page, expect) => {
      const read = await page.evaluate(() => {
        const root = document.querySelector("main, #root") ?? document.body;
        const box = (node, from, to) => {
          const r = document.createRange();
          r.setStart(node, from);
          r.setEnd(node, to);
          return r.getBoundingClientRect();
        };
        const visible = () => {
          const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
          const texts = [];
          for (let node = walk.nextNode(); node; node = walk.nextNode()) {
            const text = node.data.trim();
            if (!text || node.parentElement.closest(".sr-only, style, script") || !node.parentElement.checkVisibility({ visibilityProperty: true })) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            texts.push({ node, text, parts: [...range.getClientRects()] });
          }
          return texts;
        };
        /**
         * Les textes qui touchent celui d'avant, sur la même ligne, sans une espace entre eux. Morceau par morceau : de droite à gauche, l'apostrophe
         * d'un « L’ » en cours d'écriture part au bout de la ligne, et le cadre des deux recouvrirait tout ce qui les sépare.
         */
        const touching = (texts) =>
          texts.slice(1).filter((b, i) => {
            const a = texts[i];
            if (/\s$/.test(a.node.data) || /^\s/.test(b.node.data)) return false;
            return a.parts.some((one) => b.parts.some((two) => Math.abs(one.top - two.top) <= 4 && Math.max(one.left, two.left) - Math.min(one.right, two.right) < 2));
          });
        // Une virgule, une unité ou les lettres d'un mot animé se touchent déjà de gauche à droite : seul ce qui se colle en changeant de sens est un défaut.
        const before = new Set(touching(visible()).map((t) => t.node));
        document.documentElement.dir = "rtl";
        const texts = visible();
        const flipped = texts.filter(({ node, text }) => {
          if (!/^[+−-]?\d.*\S$/.test(text)) return false;
          const start = node.data.indexOf(text);
          const [first, last] = [box(node, start, start + 1), box(node, start + text.length - 1, start + text.length)];
          return Math.abs(first.top - last.top) < 4 && first.left > last.left;
        });
        const stuck = touching(texts).filter((t) => !before.has(t.node));
        // Un prix dont chaque chiffre roule est fait d'un élément par signe : ils se rangent eux aussi de gauche à droite.
        const rolled = [...root.querySelectorAll('[aria-hidden="true"]')].filter(({ children: signs }) => {
          const single = (s) => s.textContent.length === 1 || s.firstElementChild?.checkVisibility({ visibilityProperty: true }) === false;
          return signs.length > 2 && [...signs].every(single) && signs[0].getBoundingClientRect().left > signs[signs.length - 1].getBoundingClientRect().left;
        });
        return { values: texts.length, flipped: [...flipped.map((t) => t.text), ...rolled.map((r) => r.previousElementSibling?.textContent ?? r.textContent)], stuck: stuck.map((t) => t.text), wide: document.documentElement.scrollWidth - innerWidth };
      });
      expect("de droite à gauche : les valeurs restent lisibles", read.flipped.length === 0, read.flipped.join(" | "));
      expect("de droite à gauche : aucun texte collé au précédent", read.stuck.length === 0, read.stuck.join(" | "));
      expect("de droite à gauche : rien ne déborde", read.wide <= 0, read.wide);
    }),
  ),
);
await report("mises en page conformes de droite à gauche");
