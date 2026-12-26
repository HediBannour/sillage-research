/**
 * Ce qu'une pièce demande au-delà des navigateurs de base, et ce que voit la personne quand il manque.
 * Versions relevées dans @mdn/browser-compat-data 8.1.14, du 17/12/2026.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { root } from "./lib-catalog.mjs";

/** Le minimum de tout le catalogue : `light-dark()` et `@property`, qui portent les couleurs et les mouvements. */
export const BASE = "Chrome et Edge 123, Firefox 128, Safari 17.5";

/** `find` lit le code de la pièce. `without` peut dépendre de la pièce : une table, par nom. */
const NEEDS = [
  { find: /useGlScene|mountGlSurface|WebGLRenderer/, what: "WebGL 2", without: { "*": "Une version fixe prend la place.", "model-stage": "L'image donnée par « poster » reste, ou une phrase le dit." } },
  { find: /getUserMedia/, what: "Un micro, et une page en https", without: "La saisie au clavier reste." },
  { find: /createMediaStreamSource\(stream\)/, except: /getUserMedia/, what: "Un flux audio, que vous ouvrez", without: "La forme reste au repos." },
  { find: /field-sizing-content/, what: "Champ qui grandit avec le texte", since: "Chrome et Edge 123, Firefox 152, Safari 26.2", without: "Il garde sa hauteur et défile." },
  { find: /interpolate-size/, what: "Hauteur animée jusqu'à la taille du contenu", since: "Chrome et Edge 129", without: "La ligne s'ouvre d'un coup, à la bonne hauteur." },
  { find: /navigator\.vibrate/, what: "Vibration", since: "Android", without: "Le seuil se voit, sans se sentir." },
  { find: /EyeDropper/, what: "Pipette qui prend une couleur à l'écran", since: "Chrome et Edge 95, sur ordinateur", without: "Son bouton ne s'affiche pas. La couleur se tape, se colle ou se choisit dans le nuancier." },
  { find: /"image\/webp" \| "image\/jpeg"/, what: "Photo écrite en WebP", since: "Chrome et Edge 79, Firefox 96", without: "Safari rend un JPEG, ou un PNG si la photo a du transparent." },
  {
    find: /animation-timeline/,
    what: "Animation menée par le défilement",
    since: "Chrome et Edge 115, Firefox 159, Safari 26",
    without: { "parallax-depth": "L'image reste fixe, entière.", "sticky-reveal": "La barre affiche le titre en permanence.", "scroll-progress": "La barre ne s'affiche pas." },
  },
  { find: /position-area/, what: "Placement par ancre", since: "Chrome et Edge 129, Firefox 147, Safari 26", without: "Le menu s'ouvre à la suite de son bouton, sans se retourner au bord de l'écran." },
  { find: /overlay var\([^;]+allow-discrete/, what: "Sortie jouée au-dessus de la page", since: "Chrome et Edge 117", without: "Elle se joue aussi, mais passe sous un élément posé plus haut." },
  { find: /sibling-index/, what: "Rang compté par le CSS", since: "Chrome et Edge 138, Firefox 154, Safari 26.2", without: "Le rang s'écrit dans « --i », comme dans l'exemple." },
];

/** Ce que demande une pièce, lu dans son code. */
export function needsOf(name, code) {
  return NEEDS.filter(({ find, except }) => find.test(code) && !except?.test(code)).map(({ what, since, without }) => {
    const text = typeof without === "string" ? without : (without[name] ?? without["*"]);
    if (!text) throw new Error(`scripts/lib-needs.mjs : dire ce que montre ${name} sans « ${what} »`);
    return { what, ...(since && { since }), without: text };
  });
}

const weights = JSON.parse(readFileSync(join(root, "packages/ui/weights.json"), "utf8"));
/** Ko compressés : au chargement, puis à l'usage. Une pièce neuve n'est pas encore pesée : scripts/measure-pieces.mjs le dira. */
export const weightOf = (name) => (weights.first[name] ? { first: weights.first[name], ...(weights.later[name] && { later: weights.later[name] }) } : undefined);
