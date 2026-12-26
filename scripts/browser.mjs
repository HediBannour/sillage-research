/** Navigateur local pour les captures et mesures : Chromium déjà présent dans le cache Playwright, sinon Chrome. */
import { existsSync, readdirSync } from "node:fs";
import { availableParallelism, homedir, loadavg } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

export function executable() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM;
  const cache = join(homedir(), ".cache/ms-playwright");
  if (existsSync(cache)) {
    const builds = readdirSync(cache).filter((d) => d.startsWith("chromium_headless_shell-")).sort().reverse();
    for (const build of builds) {
      const path = join(cache, build, "chrome-headless-shell-linux64/chrome-headless-shell");
      if (existsSync(path)) return path;
    }
  }
  for (const path of ["/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]) {
    if (existsSync(path)) return path;
  }
  throw new Error("Aucun Chromium trouvé. Indiquer son chemin dans la variable CHROMIUM.");
}

/** Quatre cœurs et pas de carte graphique, comme les machines de GitHub : une seule scène en volume les prend tous. */
const small = process.env.GPU !== "1" && availableParallelism() <= 4;
/** Combien de fois plus longtemps y attendre une réponse. Ce qui est attendu ne change pas : une pièce qui n'y arrive jamais échoue toujours. À n'écrire que dans une boucle d'attente faite à la main : `launch` allonge déjà les délais de Playwright. */
export const patience = small ? 4 : 1;
/** Pages ouvertes à la fois. Machine déjà occupée : deux suffisent, les délais restent ceux du composant. `timed` : une série qui attend une réponse à l'heure, seule sur une petite machine. */
export const lanes = (most = 5, timed = false) => (small && timed ? 1 : loadavg()[0] > availableParallelism() ? Math.min(2, most) : most);

/** Chrome complet : le seul qui atteigne une vraie carte graphique sans écran. */
function withGpu() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM;
  const cache = join(homedir(), ".cache/ms-playwright");
  const builds = existsSync(cache) ? readdirSync(cache).filter((d) => /^chromium-\d/.test(d)).sort().reverse() : [];
  return builds.map((b) => join(cache, b, "chrome-linux64/chrome")).find((p) => existsSync(p)) ?? null;
}

/**
 * Une fois le dépôt inscrit, le site demande ses étoiles à GitHub. Un essai ne dépend pas de cette réponse : dépôt pas encore en ligne,
 * ou limite atteinte par une machine partagée, elle est un refus. Chaque page trouve donc une réponse déjà rangée, sans nombre.
 */
const answered = () => {
  try {
    localStorage.setItem("sillage-stars", JSON.stringify({ count: null, until: Date.now() + 20 * 60_000 }));
  } catch {
    // Une page sans stockage ne demande rien non plus.
  }
};
/**
 * Une petite machine n'a pas besoin d'autres essais, seulement de temps : chaque délai écrit dans un contrôle est allongé ici, une fois pour tous.
 * Les pauses fixes et la fréquence des mesures ne bougent pas.
 */
const stretched = new WeakSet();
const stretch = (page) => {
  const longer = (one, names, change) => {
    const kind = Object.getPrototypeOf(one);
    if (stretched.has(kind)) return;
    stretched.add(kind);
    for (const name of names) {
      const was = kind[name];
      kind[name] = function (...args) {
        return was.apply(this, change(args));
      };
    }
  };
  const options = (args) => args.map((arg) => (typeof arg?.timeout === "number" ? { ...arg, timeout: arg.timeout * patience } : arg));
  longer(page, ["setDefaultTimeout"], ([ms]) => [ms * patience]);
  longer(page.mainFrame(), ["goto", "waitForFunction", "waitForURL"], options);
  longer(page.locator("html"), ["waitFor", "click", "hover", "fill", "press"], options);
};
const quiet = async (opening) => {
  const browser = await opening;
  const open = browser.newContext.bind(browser);
  browser.newContext = async (options) => {
    const context = await open(options);
    await context.addInitScript(answered);
    if (patience > 1) context.on("page", stretch);
    return context;
  };
  return browser;
};

/** GPU=1 : rendu par la carte graphique, pour juger une scène ou mesurer sa fluidité. Sinon, par le processeur : lent mais identique partout. `more` : d'autres réglages de Chrome. */
export const launch = ({ gpu = process.env.GPU === "1", more = [] } = {}) => {
  const full = gpu ? withGpu() : null;
  return quiet(full
    ? chromium.launch({ executablePath: full, args: ["--headless=new", "--ignore-gpu-blocklist", "--enable-gpu", "--use-angle=gl-egl", ...more] })
    : chromium.launch({ executablePath: executable(), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", ...more] }));
};

/**
 * `firefox`, ou `webkit`, le moteur de Safari, si Playwright les a déjà téléchargés. Rend le navigateur, ou la raison de son absence.
 * Chaque version de Playwright ne parle qu'à ses propres navigateurs : un couple dépareillé échoue sans rien dire du portail.
 * PLAYWRIGHT=/chemin/vers/playwright-core/index.mjs emploie une autre version, déjà installée ailleurs.
 * FIREFOX et WEBKIT=/chemin/vers/un/lanceur : quand le navigateur a besoin d'un réglage de la machine pour démarrer.
 */
export async function engine(name) {
  const type = (await import(process.env.PLAYWRIGHT ? pathToFileURL(process.env.PLAYWRIGHT).href : "playwright-core"))[name];
  const executablePath = process.env[name.toUpperCase()] || type.executablePath();
  if (!existsSync(executablePath)) return "non installé";
  return quiet(type.launch({ executablePath })).catch((e) => `ne démarre pas ici, ${e.message.match(/error while loading[^\n]*|Host system is missing[^\n]*/)?.[0] ?? e.message.split("\n")[0]}`);
}

/**
 * Les pages d'un même navigateur partagent un seul presse-papiers : deux parcours côte à côte y liraient la copie de l'autre.
 * Chaque page retient donc ce qu'elle a écrit avec succès. À passer à `addInitScript`, puis `clip` le relit.
 */
export const keepCopies = () => {
  const board = navigator.clipboard;
  if (!board) return;
  const [line, item] = [board.writeText.bind(board), board.write.bind(board)];
  board.writeText = (text) => line(text).then(() => void (window.__copied = text));
  // Un texte encore en route part dans un ClipboardItem : on le relit une fois écrit.
  board.write = async (items) => {
    await item(items);
    window.__copied = await (await items[0].getType("text/plain")).text();
  };
};
export const clip = (page) => page.evaluate(() => window.__copied ?? "");

/** Attend que le focus soit posé quelque part. Une pièce le rend à l'image suivante, et une machine chargée fait attendre cette image. Perdu pour de bon, il reste sur la page et l'essai le dit. */
export const landed = (page) => page.waitForFunction(() => document.activeElement !== document.body, null, { timeout: 2000 }).catch(() => {});

/** Ce qu'un échec de Playwright dit d'utile : l'erreur, et l'élément attendu. */
export const why = (error) => [error.message.split("\n")[0], error.message.match(/waiting for (.*)/)?.[1]].filter(Boolean).join(" ");
