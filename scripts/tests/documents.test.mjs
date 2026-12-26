/** Les documents du dépôt : un lien ou une image qui ne mène nulle part se voit ici, avant GitHub. */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { root } from "../lib-catalog.mjs";

const SKIP = new Set(["node_modules", "dist", "registry", ".git", "public"]);
const markdown = (folder) =>
  readdirSync(folder, { withFileTypes: true }).flatMap((e) =>
    SKIP.has(e.name) ? [] : e.isDirectory() ? markdown(join(folder, e.name)) : e.name.endsWith(".md") ? [join(folder, e.name)] : [],
  );
const prose = (text) => text.replace(/^```[\s\S]*?^```/gm, "").replace(/`[^`\n]*`/g, "");
/** L'ancre que GitHub donne à un titre. */
const anchor = (title) => title.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-");
const anchors = (path) => [...readFileSync(path, "utf8").replace(/^```[\s\S]*?^```/gm, "").matchAll(/^#{1,6} (.+)$/gm)].map(([, title]) => anchor(title));

test("chaque lien d'un document mène à un fichier et à un titre qui existent", () => {
  const lost = [];
  for (const path of markdown(root)) {
    for (const [, link, image] of prose(readFileSync(path, "utf8")).matchAll(/\]\(<?([^)\s>]+)>?\)|(?:src|srcset|href)="([^"]+)"/g)) {
      const target = link ?? image;
      if (/^[a-z][\w+.-]*:/i.test(target) || target.startsWith("/")) continue;
      const [file, hash] = target.split("#");
      const at = file ? join(dirname(path), decodeURIComponent(file)) : path;
      if (!existsSync(at)) lost.push(`${relative(root, path)} : ${target}`);
      else if (hash && at.endsWith(".md") && !anchors(at).includes(decodeURIComponent(hash))) lost.push(`${relative(root, path)} : le titre #${hash} n'existe pas`);
    }
  }
  assert.deepEqual(lost, []);
});
