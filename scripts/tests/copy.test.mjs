/** Ce que le site écrit dans le presse-papiers : fonctions sans navigateur, chargées telles quelles. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { root } from "../lib-catalog.mjs";
import { repository } from "../lib-registry.mjs";
import { convertClasses, standalone, tokenCss, usedTokens, wholePage } from "../lib-standalone.mjs";
import { load } from "./load-component.mjs";

const { brandedBody, exampleOf, fileOf, headOf, inEnglish, plainOf, tunedCss } = await load("apps/showcase/src/lib/snippet.ts");
const { carries, prop, remainingControls, tag, varsOf } = await load("apps/showcase/src/lib/demo.ts");

/** Une fiche telle que le site la lit. */
const sheet = (kind, name) => JSON.parse(readFileSync(join(root, "apps/showcase/src/generated/items", `${kind}.${name}.json`), "utf8"));
const item = { title: "Essai", export: "Essai", imports: { react: ["useRef"] }, data: "// Pour l'achat.\nconst A = [1];\nconst B = [2];\nconst C = B.map(String);\ntype D = string;" };

test("exemple : seules les données employées partent, avec leur commentaire et celles dont elles dépendent", () => {
  const code = exampleOf(item, { jsx: "<Essai data={C} />" });
  assert.ok(code.includes("const B") && code.includes("const C"));
  assert.ok(!code.includes("const A") && !code.includes("Pour l'achat") && !code.includes("type D"));
  assert.ok(exampleOf(item, { jsx: "<Essai data={A} />" }).startsWith("// Pour l'achat.\nconst A"));
});
test("copie : une constante partagée, lue dès le chargement, passe au-dessus de celle qui la lit ; le reste suit le composant", () => {
  const { body } = standalone({
    name: "essai",
    export: "Essai",
    path: "packages/ui/effects/essai.tsx",
    source: 'import { later, TOOL } from "../lib/tool";\nconst NAMES = { later: 1 };\nconst FULL = `a${TOOL}b`;\nexport function Essai() {\n  return <p title={FULL + NAMES.later}>{later()}</p>;\n}',
    shared: [{ path: "packages/ui/lib/tool.ts", content: 'const PART = "x";\nexport const TOOL = `(${PART})`;\nexport const later = () => "plus tard";' }],
  });
  const order = ["const NAMES", "const PART", "const TOOL", "const FULL", "function Essai", "const later"].map((text) => body.indexOf(text));
  assert.ok(order.every((at, i) => at >= 0 && (i === 0 || at > order[i - 1])), body);
});
const essai = (source, tool) => standalone({ name: "essai", export: "Essai", path: "packages/ui/effects/essai.tsx", source, shared: [{ path: "packages/ui/lib/tool.ts", content: tool }] }).body;
test("copie : ce qu'une fonction lit passe aussi au-dessus de la constante qui l'appelle", () => {
  const body = essai('import { clamp } from "../lib/tool";\nfunction soften(n: number) {\n  return clamp(n);\n}\nconst HALF = soften(2);\nexport function Essai() {\n  return <p>{HALF}</p>;\n}', "export const clamp = (n: number) => Math.min(1, n);");
  assert.ok(body.includes("const clamp") && body.indexOf("const clamp") < body.indexOf("const HALF"), body);
});
test("copie : ce que lit une fonction confiée à « map », jouée dès le chargement, passe aussi au-dessus", () => {
  const body = essai('import { twice } from "../lib/tool";\nconst ROWS = [1, 2].map((n) => <li key={n}>{twice(n)}</li>);\nexport function Essai() {\n  return <ul>{ROWS}</ul>;\n}', "export const twice = (n: number) => n * 2;");
  assert.ok(body.includes("const twice") && body.indexOf("const twice") < body.indexOf("const ROWS"), body);
});
test("copie : le nom d'une propriété ne retient pas un outil qui s'appelle pareil", () => {
  const body = essai('import { twice } from "../lib/tool";\nexport function Essai({ box }: { box: { area: number } }) {\n  return <p>{twice(box.area)}</p>;\n}', "export const area = (n: number) => n * n;\nexport const twice = (n: number) => n * 2;");
  assert.ok(body.includes("const twice") && !body.includes("const area"), body);
});
test("copie : une variable locale ne retient pas un outil qui s'appelle pareil", () => {
  const body = essai('import { twice } from "../lib/tool";\nexport function Essai() {\n  const link = 2;\n  return <p>{twice(link)}</p>;\n}', "export function link(n: number) {\n  return n * n;\n}\nexport const twice = (n: number) => n * 2;");
  assert.ok(body.includes("const twice") && !body.includes("function link"), body);
});
test("copie : un nom du navigateur, caché par un import ou un type d'un autre fichier, s'écrit en entier", () => {
  const code = wholePage({
    name: "essai",
    path: "packages/saas-sites/essai/page.tsx",
    sheets: [],
    source: 'import type { PointerEvent } from "react";\nimport { follow } from "../kit/play";\ntype Event = string;\nexport function EssaiPage() {\n  const press = (event: PointerEvent) => follow(event.nativeEvent);\n  return <p onPointerDown={press}>{"clic" satisfies Event}</p>;\n}',
    shared: [{ path: "packages/saas-sites/kit/play.ts", content: "export const follow = (event: PointerEvent, last?: Event) => event !== last && event instanceof PointerEvent;" }],
  });
  assert.ok(code.includes("(event: PointerEvent) => follow") && code.includes("satisfies Event}"), code);
  assert.ok(code.includes("(event: globalThis.PointerEvent, last?: globalThis.Event) => event !== last && event instanceof globalThis.PointerEvent"), code);
});
test("exemple : les hooks employés s'ajoutent aux imports, triés, sans doublon", () => {
  const head = headOf(item, { hooks: "const [on, setOn] = useState(false);\nconst r = useRef(null);", jsx: "<Essai />" });
  assert.ok(head.includes('import { useRef, useState } from "react";'));
});
test("exemple : le mode choisi suit dans le fichier", () => {
  assert.ok(exampleOf(item, { jsx: "<Essai />" }, "light").includes("scheme-light"));
});
test("copie : le texte tiré du code coloré est, à la lettre près, celui du dépôt, dans les deux langues", () => {
  const repo = repository("fr");
  const same = (html, text, name) => assert.equal(plainOf(html), text, `${name} : le code copié n'est pas celui du dépôt`);
  for (const c of repo.components) {
    const demo = readFileSync(join(root, c.demo), "utf8");
    const { bodyHtml, english } = sheet("components", c.name);
    same(bodyHtml, standalone(c, demo, "fr").body, c.name);
    same(inEnglish(bodyHtml, english), english.length ? standalone(repo.texts.get(c.name), demo, "fr").body : plainOf(bodyHtml), `${c.name}, textes anglais`);
  }
  for (const p of repo.pages) same(sheet("code", p.name).html, wholePage(p), `page ${p.name}`);
  for (const k of repo.kits) for (const [i, f] of sheet("kits", k.name).files.entries()) same(f.html, k.files[i].content, `kit ${k.name}, ${f.name}`);
  for (const e of repo.engines) for (const [i, r] of sheet("engines", e.name).recipes.entries()) same(r.codeHtml, e.recipes[i].code, `recette ${e.name}, ${r.id}`);
});
test("copie : le fichier commence par l'exemple et finit par le composant, sur une ligne pleine", () => {
  const file = fileOf(item, plainOf("<pre><code>a &amp;&amp; b &lt; <span class=\"n\">3</span></code></pre>"), { jsx: "<Essai />" });
  assert.ok(file.startsWith('"use client";\n// Sillage Research, Essai. Licence MIT.') && file.endsWith("\n}\n\na && b < 3\n"), file);
});
test("marque : dans chaque pièce, chaque valeur choisie est posée une fois, sans toucher au reste", () => {
  const vars = { "--sr-mark": "light-dark(#123456, #abcdef)", "--sr-paper": "light-dark(#fefefe, #010203)", "--sr-radius-control": "13px" };
  let seen = 0;
  for (const file of readdirSync(join(root, "apps/showcase/src/generated/items")).filter((f) => f.startsWith("components."))) {
    const { name, bodyHtml } = sheet("components", file.split(".")[1]);
    const body = plainOf(bodyHtml);
    const own = plainOf(brandedBody(bodyHtml, vars));
    for (const [key, value] of Object.entries(vars)) {
      if (!new RegExp(`\\n\\s+${key}: `).test(body)) continue;
      seen++;
      assert.equal(own.split(`${key}: ${value};`).length - 1, 1, `${name} : ${key} à remplacer une fois`);
    }
    assert.equal(own, brandedBody(body, vars), `${name} : la couleur du code change ce qui est remplacé`);
  }
  assert.ok(seen > 200, `${seen} valeurs remplacées`);
});
test("transition : un réglage remplace la valeur sur :root, et rien d'autre", () => {
  const css = ":root {\n  --x-time: 200ms; /* durée */\n  --x-far: 8px;\n}\n.x { transition: opacity var(--x-time); }";
  const tuned = tunedCss(css, { "--x-time": "480ms" });
  assert.ok(tuned.includes("--x-time: 480ms; /* durée */") && tuned.includes("--x-far: 8px") && tuned.includes("var(--x-time)"));
});
test("transition : aux réglages de départ, aucune variable n'est récrite", () => {
  const demo = { controls: { time: { kind: "range", value: 200 } }, vars: ({ time }) => ({ "--x-time": `${time}ms`, "--x-far": "8px" }) };
  assert.deepEqual(varsOf(demo, { time: 200 }), {});
  assert.deepEqual(varsOf(demo, { time: 480 }), { "--x-time": "480ms" });
});
test("balise : une prop à sa valeur par défaut ne s'écrit pas", () => {
  assert.equal(prop("size", 64, 64), "");
  assert.equal(prop("active", true), "active");
  assert.equal(prop("tone", "ice", "ember"), 'tone="ice"');
  assert.equal(tag("Orb", [prop("size", 64, 64), prop("state", "error")]), '<Orb state="error" />');
});

test("réglages : aucun ne porte le nom d'un paramètre de la page", () => {
  // /preview/components/x?mode=light règle la lumière de la page : un réglage du même nom recevrait « light ».
  const folder = join(root, "apps/showcase/src/demos");
  for (const file of readdirSync(folder, { recursive: true }).filter((f) => f.endsWith(".demo.tsx"))) assert.doesNotMatch(readFileSync(join(folder, file), "utf8"), /^\s+(?:mode|motion|dir): \{ kind/m, file);
});

test("réglages : le prompt n'annonce que ceux qui changent le code", () => {
  const range = { kind: "range", min: 0, max: 10, value: 5 };
  const demo = {
    controls: { size: range, stage: { kind: "toggle", value: true }, glow: { kind: "toggle", value: false }, blur: range },
    usage: ({ size, glow, blur }) => ({ jsx: tag("Orb", [prop("size", size, 5), glow ? prop("blur", blur) : ""]) }),
  };
  const kept = (values) => Object.keys(demo.controls).filter((key) => carries(demo, values, key));
  assert.deepEqual(kept({ size: 5, stage: true, glow: false, blur: 5 }), ["size", "glow"], "la mise en scène se tait, et un réglage sans effet aussi");
  assert.deepEqual(kept({ size: 5, stage: true, glow: true, blur: 5 }), ["size", "glow", "blur"]);
  assert.deepEqual(kept({ size: 0, stage: true, glow: false, blur: 5 }), ["size", "glow"], "au bout de sa course, un réglage compte encore");
});
test("classes : le thème devient du Tailwind standard, variantes et crochets compris", () => {
  assert.equal(convertClasses("bg-surface text-ink-2"), "bg-(--sr-surface) text-(--sr-ink-2)");
  assert.equal(convertClasses("hover:bg-lift md:rounded-panel"), "hover:bg-(--sr-lift) md:rounded-(--sr-radius-panel)");
  assert.equal(convertClasses("peer-checked:[&>i]:bg-on-mark"), "peer-checked:[&>i]:bg-(--sr-on-mark)");
  assert.equal(convertClasses("min-h-10 flex grid-cols-2"), "min-h-10 flex grid-cols-2");
  assert.equal(convertClasses("min-h-8! border-rule!"), "min-h-8! border-(--sr-rule)!");
});
test("variables : une variable construite emporte sa série, une variable composée emporte les siennes", () => {
  assert.equal(usedTokens("var(--sr-depth-${n})").length, 6);
  assert.deepEqual(usedTokens("rien"), []);
  const css = tokenCss("var(--sr-ink) var(--sr-dur-slow)");
  assert.ok(css.includes(":where(:root)") && css.includes("prefers-reduced-motion") && !css.includes("--sr-paper"));
});
test("réglages : un choix entièrement couvert par les boutons prêts n'est pas proposé deux fois", () => {
  const state = { kind: "select", label: "État", options: ["idle", "done"], value: "idle" };
  const size = { kind: "range", label: "Taille", value: 64 };
  const shown = (presets, controls = { state, size }) => Object.keys(remainingControls({ controls, presets }));
  assert.deepEqual(shown([{ set: { state: "idle" } }, { set: { state: "done" } }]), ["size"]);
  assert.deepEqual(shown([{ set: { state: "idle" } }]), ["state", "size"], "une valeur manque aux boutons : le menu reste");
  assert.deepEqual(shown([{ set: { state: "idle", size: 64 } }, { set: { state: "done", size: 90 } }]), ["state", "size"], "les boutons règlent deux choses : tout reste");
  assert.deepEqual(shown(undefined), ["state", "size"]);
  assert.deepEqual(shown([{ set: { on: true } }, { set: { on: false } }], { on: { kind: "toggle", label: "Actif", value: true } }), []);
});
