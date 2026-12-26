export interface ApiKey {
  id: string;
  name: string;
  scope: "test" | "live";
  /** Les seuls caractères que l'on garde en clair : de quoi reconnaître une clé, pas de quoi s'en servir. */
  start: string;
  end: string;
  /** Prêt à lire, après « créée » : « le 12 mars », « aujourd'hui ». */
  created: string;
  /** Prêt à lire : « il y a 4 min ». Nul si elle n'a jamais servi. */
  lastUsed: string | null;
  /** Service qui s'en est servi en dernier. */
  usedBy?: string;
}

const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
/** Une clé lisible : pas de O, de 0, de l ni de I, que l'on confond en la dictant. Marche aussi côté serveur, où elle doit être tirée. */
export function makeKey(scope: ApiKey["scope"]): string {
  // Au-delà du dernier multiple de la longueur, un octet favoriserait les premières lettres : on le rejette.
  const limit = 256 - (256 % LETTERS.length);
  let body = "";
  while (body.length < 28) for (const byte of crypto.getRandomValues(new Uint8Array(32))) if (byte < limit && body.length < 28) body += LETTERS[byte % LETTERS.length] ?? "";
  return `relais_${scope}_${body}`;
}
export const partsOf = (secret: string) => ({ start: secret.slice(0, secret.lastIndexOf("_") + 1), end: secret.slice(-4) });
