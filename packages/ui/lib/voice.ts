/**
 * voice : du son au mouvement, sans vibration.
 *
 * Le volume d'une voix change cent fois par seconde. Dessiné tel quel, il fait trembler l'écran. Ici :
 *
 * - `openEar` lit le micro et retire le bruit de la pièce : sans voix, rien ne bouge ;
 * - `createCalm` monte doucement, redescend lentement et ne dépasse jamais 1 ;
 * - `breath` remplace le silence par une respiration de cinq secondes.
 *
 * Tout se compte en secondes, jamais en images : le mouvement est le même à 30, 60 ou 120 images par seconde.
 */

export interface Ear {
  /** Remplit `into` de forces entre 0 et 1. Une seule case : le volume. Plusieurs : la voix, du grave à l'aigu. */
  read: (into: Float32Array, delta: number) => void;
  /** Rend le micro à la page. Les pistes du flux restent à celui qui les a ouvertes. */
  stop: () => void;
}

/** Montée et descente, en secondes. Plus court, chaque syllabe se voit comme un tremblement. */
const ATTACK = 0.12;
const RELEASE = 0.3;
/** Second passage, très court : il arrondit le départ du mouvement. */
const ROUND = 0.07;
/** Un silence remonte la mesure du bruit de fond de 4 dB par seconde ; un ventilateur finit donc par se taire. */
const CLIMB = 4;

const clamp = (v: number, low = 0, high = 1) => Math.max(low, Math.min(high, v));
const smooth = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));

/** Rapproche `now` de `goal`. Au bout de `seconds`, les deux tiers du chemin sont faits, à toutes les cadences d'écran. */
export const approach = (now: number, goal: number, delta: number, seconds: number) => now + (goal - now) * (1 - Math.exp(-delta / seconds));

/** Respiration lente, entre 0 et 1. Sa durée varie un peu : une boucle exacte se remarque. */
export const breath = (time: number) => 0.5 + 0.5 * Math.sin(time * 1.24 + 0.7 * Math.sin(time * 0.37));

/** Suit des forces de 0 à 1 sans jamais sauter. Rend toujours le même tableau, à lire tout de suite. */
export function createCalm(zones: number): (goals: ArrayLike<number>, delta: number) => Float32Array {
  const near = new Float32Array(zones);
  const calm = new Float32Array(zones);
  return (goals, delta) => {
    const step = clamp(delta, 0, 0.05);
    for (let i = 0; i < zones; i++) {
      const goal = clamp(goals[i] || 0);
      const was = near[i] ?? 0;
      const now = approach(was, goal, step, goal > was ? ATTACK : RELEASE);
      near[i] = now;
      calm[i] = approach(calm[i] ?? 0, now, step, ROUND);
    }
    return calm;
  };
}

/**
 * Porte de bruit : reçoit un volume en décibels, rend une force de 0 à 1.
 * Le bruit de fond est le point le plus bas entendu récemment. Une voix, coupée de silences, ne le fait pas monter.
 */
export function createGate(): (decibels: number, delta: number) => number {
  let floor = 0;
  let heard = 0;
  return (decibels, delta) => {
    // Des zéros exacts : le micro est ouvert, mais n'a pas encore livré de son.
    if (!(decibels > -110)) return 0;
    floor = Math.min(decibels, floor + CLIMB * delta);
    heard += delta;
    const low = clamp(floor + 9, -58, -31);
    const high = Math.max(-20, low + 14);
    // Un micro claque en s'ouvrant. On l'écoute un instant avant de le croire.
    return clamp((decibels - low) / (high - low)) * smooth((heard - 0.25) / 0.5);
  };
}

/** Écoute un flux. Rien n'est joué, enregistré ni envoyé. */
export function openEar(stream: MediaStream): Ear {
  const context = new AudioContext();
  const source = context.createMediaStreamSource(stream);
  const analyser = context.createAnalyser();
  analyser.fftSize = 2048;
  // Le navigateur lisse par image : à 120 images par seconde, deux fois moins. `createCalm` s'en charge.
  analyser.smoothingTimeConstant = 0;
  source.connect(analyser);
  void context.resume();
  const wave = new Float32Array(analyser.fftSize);
  const bins = new Float32Array(analyser.frequencyBinCount);
  const hertz = context.sampleRate / analyser.fftSize;
  const gate = createGate();
  return {
    read: (into, delta) => {
      analyser.getFloatTimeDomainData(wave);
      let power = 0;
      for (const v of wave) power += v * v;
      const level = gate(10 * Math.log10(power / wave.length), delta);
      if (into.length === 1) {
        into[0] = level;
        return;
      }
      analyser.getFloatFrequencyData(bins);
      const open = smooth(level * 4);
      const edge = (i: number) => (90 * (6000 / 90) ** (i / into.length)) / hertz;
      for (let i = 0; i < into.length; i++) {
        const from = Math.floor(edge(i));
        const to = Math.max(from + 1, Math.ceil(edge(i + 1)));
        let sum = 0;
        for (let k = from; k < to; k++) sum += 10 ** ((bins[k] ?? -120) / 10);
        // De -76 dB, une pièce calme, à -28 dB, une voix proche. Les aigus, plus faibles, sont relevés.
        into[i] = open * clamp((10 * Math.log10(sum / (to - from)) + 76 + (i / into.length) * 14) / 48);
      }
    },
    stop: () => {
      source.disconnect();
      if (context.state !== "closed") void context.close();
    },
  };
}
