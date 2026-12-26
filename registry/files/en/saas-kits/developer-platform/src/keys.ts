export interface ApiKey {
  id: string;
  name: string;
  scope: "test" | "live";
  /** The only characters kept in clear text: enough to recognize a key, not enough to use it. */
  start: string;
  end: string;
  /** Ready to read, after “created”: “on March 12”, “today”. */
  created: string;
  /** Ready to read: “4 min ago”. Null if it was never used. */
  lastUsed: string | null;
  /** The service that last used it. */
  usedBy?: string;
}

const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
/** A readable key: no O, 0, l or I, which get mixed up when dictated. Also works on the server, where it must be generated. */
export function makeKey(scope: ApiKey["scope"]): string {
  // Beyond the last multiple of the length, a byte would favor the first letters: it is rejected.
  const limit = 256 - (256 % LETTERS.length);
  let body = "";
  while (body.length < 28) for (const byte of crypto.getRandomValues(new Uint8Array(32))) if (byte < limit && body.length < 28) body += LETTERS[byte % LETTERS.length] ?? "";
  return `relais_${scope}_${body}`;
}
export const partsOf = (secret: string) => ({ start: secret.slice(0, secret.lastIndexOf("_") + 1), end: secret.slice(-4) });
