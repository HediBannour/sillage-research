/** Charge dans Node un fichier TypeScript du dépôt et ceux qu'il importe, pour tester ses fonctions pures sans navigateur. */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import ts from "typescript";
import { root } from "../lib-catalog.mjs";

// Écrit à côté des dépendances de packages/ui pour que « react » se résolve, avec la même arborescence.
const folder = join(root, "packages/ui/node_modules/.sillage-tests", String(process.pid));
process.on("exit", () => rmSync(folder, { recursive: true, force: true }));
const written = new Map();

function emit(path) {
  const known = written.get(path);
  if (known) return known;
  const file = join(folder, path.replace(/\.tsx?$/, ".mjs"));
  written.set(path, file);
  const { outputText } = ts.transpileModule(readFileSync(join(root, path), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023, jsx: ts.JsxEmit.ReactJSX },
  });
  const code = outputText.replace(/from "(\.[^"]+|[@~]\/[^"]+)"/g, (_, target) => {
    const base = target.startsWith("@/") ? join("packages/ui", target.slice(2)) : target.startsWith("~/") ? join("apps/showcase/src", target.slice(2)) : join(dirname(path), target);
    const found = [base, `${base}.ts`, `${base}.tsx`].find((p) => /\.tsx?$/.test(p) && existsSync(join(root, p)));
    if (!found) throw new Error(`${path} importe ${target}, introuvable`);
    const to = relative(dirname(file), emit(found));
    return `from "${to.startsWith(".") ? to : `./${to}`}"`;
  });
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, code);
  return file;
}

export const load = (path) => import(`file://${emit(path)}`);

/** Le travail demandé au processeur, en millisecondes : le plus léger de trois essais. L'heure, elle, dépend de ce que l'ordinateur fait d'autre au même moment, et le premier essai paie la compilation. */
export function effort(run) {
  const once = () => {
    const before = process.cpuUsage();
    run();
    const { user, system } = process.cpuUsage(before);
    return Math.round((user + system) / 1000);
  };
  return Math.min(once(), once(), once());
}
