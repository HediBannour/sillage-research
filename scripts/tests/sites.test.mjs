/** Les cent sites SaaS : le compte y est, aucun ne ressemble à son voisin, chacun se lit, et la copie n'a besoin de rien d'autre. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { config, filesIn, packageOf, root } from "../lib-catalog.mjs";
import { PARTS, readSites } from "../lib-sites.mjs";
import { convertClasses, wholePage } from "../lib-standalone.mjs";

const sites = readSites();
const text = (path) => readFileSync(join(root, path), "utf8");
const groups = Object.keys(config.groups.saas);
/** Cent sites : on veut la liste entière de ce qui cloche, pas le premier. `look` rend ses défauts, un par ligne. */
const faultless = (list, look) => assert.deepEqual(list.flatMap((one) => look(one).filter(Boolean).map((fault) => `${one.name ?? one} : ${fault}`)), []);

/** Le contraste de deux couleurs, d'après la norme WCAG. */
const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);

test("compte : cent sites, dix par famille, un seul à chaque rang", () => {
  assert.equal(sites.length, 100);
  assert.equal(groups.length, 10);
  for (const group of groups) assert.deepEqual(sites.filter((s) => s.group === group).map((s) => s.rank), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], group);
});
test("variété : deux sites voisins n'ouvrent pas de la même façon, et aucun ne reprend l'habit d'un autre", () => {
  const seen = new Map();
  faultless(sites, (site) => {
    const before = sites[sites.indexOf(site) - 1];
    const look = `${site.look.paper} et ${site.look.tint}, ${site.fonts.map((f) => f.family).join(" + ")}`;
    // La suite des sections est l'autre moitié d'un visage.
    const order = `${site.group}, ${site.source.match(/<(?:Nav|Proof|Plan|Faq|End|Foot)\w+/g)?.join(" ")}`;
    const twin = seen.get(look) ?? seen.get(order);
    seen.set(look, site.name).set(order, site.name);
    return [before?.hero === site.hero && `même hero que ${before.name}`, twin && `mêmes couleurs et polices, ou mêmes sections, que ${twin}`];
  });
});
test("fiches : le métier, la référence, trois principes et l'endroit où chacun se voit", () => {
  faultless(sites, (s) => {
    const parts = s.outline.map((o) => o.part);
    return [
      ...["title", "line", "summary", "niche", "mood", "motion"].map((key) => !(s[key]?.length > 2) && `${key} absent`),
      s.line.endsWith(".") && "la ligne finit par un point",
      !(s.moods.length > 0 && s.uses.length >= 2) && "ambiances ou usages",
      !(s.inspired.name && s.inspired.href.startsWith("https://")) && "référence",
      s.principles.length !== 3 && "il faut trois principes",
      ...s.principles.map(({ title, text: why, part }) => !(title && why.length > 60 && parts.includes(part)) && `« ${title} » renvoie à ${part}`),
    ];
  });
});
test("sections : chaque site a les neuf qu'un visiteur cherche", () => {
  faultless(sites, (s) => PARTS.filter((part) => !s.outline.some((o) => o.part === part)));
});
test("lecture : le texte, le texte second et celui de l'accent se détachent de leur fond", () => {
  faultless(sites, ({ look }) =>
    [["ink", "paper", 6], ["ink", "card", 6], ["soft", "paper", 4.5], ["soft", "card", 4.5], ["onTint", "tint", 4.5]].map(([ink, paper, least]) => {
      const found = contrast(look[ink], look[paper]);
      return found < least && `${ink} sur ${paper}, ${found.toFixed(2)} pour ${least}`;
    }),
  );
});
test("marques : la référence n'est citée que sur la fiche, jamais dans le site", () => {
  faultless(sites, (s) => {
    // Le nom d'une référence est parfois un mot de tous les jours : seul un nom écrit comme un nom compte.
    const name = new RegExp(`(?<![\\p{L}])${s.inspired.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "u");
    return [
      name.test(s.source) && `cite ${s.inspired.name}`,
      /lorem ipsum/i.test(s.source) && "texte de remplissage",
      ...[...s.source.matchAll(/https?:\/\/[^\s"'`)<]+/g)].map(([url]) => !/\/\/(www\.w3\.org\/|\$\{|([\w-]+\.)*[\w-]+\.example\b)/.test(url) && url),
      ...[...s.source.matchAll(/[\w.]+@([\w.-]+\.\w+)/g)].map(([, host]) => !/(^|\.)(example|exemple)(\.\w+)?$/.test(host) && `adresse chez ${host}`),
    ];
  });
});
test("copie : un seul fichier, qui n'importe que React et les paquets annoncés, et garde le repli en mouvement réduit", () => {
  faultless(sites, (s) => {
    const code = wholePage(s);
    return [
      !code.startsWith('"use client";\n') && "ne commence pas par « use client »",
      ...[...code.matchAll(/^import (?:[^"]*? from )?"([^"]+)";$/gm)].map(([, from]) => !["react", "react-dom"].includes(from) && !s.dependencies.includes(packageOf(from)) && `importe ${from}`),
      !/prefers-reduced-motion|motion-reduce:/.test(code) && "ignore le mouvement réduit",
    ];
  });
});
test("copie : aucune classe ni variable du site : ailleurs, elles ne voudraient rien dire", () => {
  faultless(filesIn("packages/saas-sites", ".tsx"), (path) => {
    const source = text(path);
    return [
      convertClasses(source) !== source && "classe du thème",
      source.includes("--sr-") && "variable du site",
      // Il éteint aussi le contour du clavier posé derrière lui.
      /outline-none focus-visible:outline/.test(source) && "contour du clavier éteint",
    ];
  });
});
