/** Fausse voix, pour les démonstrations : des syllabes, des mots, des silences. Aucun micro ouvert. */
export function fakeVoice(now = performance.now()): number {
  const t = now / 1000;
  const phrase = Math.min(1, Math.max(0, Math.sin(t * 1.4) + 0.95));
  const word = Math.max(0, Math.sin(t * 3.1 + Math.sin(t * 1.3)) + 0.5);
  const syllable = 0.55 + 0.45 * Math.sin(t * 17 + Math.sin(t * 5) * 2);
  return Math.min(1, phrase * word * syllable * 0.95);
}
