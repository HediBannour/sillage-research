/** Ouvre un registre depuis une machine : un dossier du disque, ou l'adresse d'un registre publié. */
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { registryFrom } from "./catalog.mjs";

/** Le registre du dépôt, à côté de ce paquet. */
export const HOME = fileURLToPath(new URL("../../registry", import.meta.url));

export function openRegistry(place = HOME) {
  const base = place.replace(/\/$/, "");
  // Sur disque, l'index est relu à chaque appel : une pièce ajoutée se voit sans relancer.
  if (!/^https?:\/\//.test(place)) return registryFrom(async (path) => JSON.parse(await readFile(`${base}/${path}`, "utf8")));
  return registryFrom(async (path) => {
    const answer = await fetch(`${base}/${path}`);
    if (!answer.ok) throw new Error(`${base}/${path} : réponse ${answer.status}`);
    return answer.json();
  }, new Map());
}
