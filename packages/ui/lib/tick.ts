/**
 * tick : un retour sonore d'une vingtaine de millisecondes, fabriqué par le navigateur. Aucun fichier à charger.
 * Rien ne l'appelle sans un accord explicite : dans tous les composants, le son est coupé par défaut.
 */
export type TickKind = "on" | "off" | "step" | "end";

/** Hauteur au départ et à l'arrivée, en hertz, puis durée en secondes. */
const VOICES: Record<TickKind, [number, number, number]> = {
  on: [520, 780, 0.028],
  off: [440, 300, 0.028],
  step: [900, 700, 0.012],
  end: [180, 120, 0.05],
};
let context: AudioContext | undefined;

export function tick(kind: TickKind, volume = 0.05) {
  if (typeof AudioContext === "undefined") return;
  context ??= new AudioContext();
  void context.resume();
  const [from, to, length] = VOICES[kind];
  const now = context.currentTime;
  const voice = context.createOscillator();
  const level = context.createGain();
  voice.type = "triangle";
  voice.frequency.setValueAtTime(from, now);
  voice.frequency.exponentialRampToValueAtTime(to, now + length);
  // Une attaque douce : sans elle, on entend un claquement, pas une touche.
  level.gain.setValueAtTime(0, now);
  level.gain.linearRampToValueAtTime(volume, now + 0.003);
  level.gain.exponentialRampToValueAtTime(0.0001, now + length);
  voice.connect(level).connect(context.destination);
  voice.start(now);
  voice.stop(now + length + 0.02);
}
