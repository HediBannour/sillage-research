/**
 * voice: from sound to movement, without shaking.
 *
 * The volume of a voice changes a hundred times a second. Drawn as it is, it makes the screen tremble. Here:
 *
 * - `openEar` reads the microphone and removes the noise of the room: without a voice, nothing moves;
 * - `createCalm` rises gently, falls slowly and never goes above 1;
 * - `breath` replaces silence with a five-second breath.
 *
 * Everything is counted in seconds, never in frames: the movement is the same at 30, 60 or 120 frames per second.
 */

export interface Ear {
  /** Fills `into` with strengths between 0 and 1. A single slot: the volume. Several: the voice, from low to high. */
  read: (into: Float32Array, delta: number) => void;
  /** Gives the microphone back to the page. The tracks of the stream stay with whoever opened them. */
  stop: () => void;
}

/** Rise and fall, in seconds. Any shorter, and each syllable shows as a tremor. */
const ATTACK = 0.12;
const RELEASE = 0.3;
/** Second pass, very short: it rounds off the start of the movement. */
const ROUND = 0.07;
/** Silence raises the measure of background noise by 4 dB per second, so a fan ends up going quiet. */
const CLIMB = 4;

const clamp = (v: number, low = 0, high = 1) => Math.max(low, Math.min(high, v));
const smooth = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));

/** Brings `now` closer to `goal`. After `seconds`, two thirds of the way is done, at any screen refresh rate. */
export const approach = (now: number, goal: number, delta: number, seconds: number) => now + (goal - now) * (1 - Math.exp(-delta / seconds));

/** Slow breathing, between 0 and 1. Its length varies a little: an exact loop gets noticed. */
export const breath = (time: number) => 0.5 + 0.5 * Math.sin(time * 1.24 + 0.7 * Math.sin(time * 0.37));

/** Follows strengths from 0 to 1 without ever jumping. Always returns the same array, to be read right away. */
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
 * Noise gate: takes a volume in decibels, returns a strength from 0 to 1.
 * Background noise is the lowest point heard recently. A voice, broken by silences, does not raise it.
 */
export function createGate(): (decibels: number, delta: number) => number {
  let floor = 0;
  let heard = 0;
  return (decibels, delta) => {
    // Exact zeros: the microphone is open, but has not delivered any sound yet.
    if (!(decibels > -110)) return 0;
    floor = Math.min(decibels, floor + CLIMB * delta);
    heard += delta;
    const low = clamp(floor + 9, -58, -31);
    const high = Math.max(-20, low + 14);
    // A microphone clicks when it opens. Listen to it for a moment before believing it.
    return clamp((decibels - low) / (high - low)) * smooth((heard - 0.25) / 0.5);
  };
}

/** Listens to a stream. Nothing is played, recorded or sent. */
export function openEar(stream: MediaStream): Ear {
  const context = new AudioContext();
  const source = context.createMediaStreamSource(stream);
  const analyser = context.createAnalyser();
  analyser.fftSize = 2048;
  // The browser smooths per frame: at 120 frames per second, half as much. `createCalm` takes care of it.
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
        // From -76 dB, a quiet room, to -28 dB, a voice close by. High sounds, which are weaker, are raised.
        into[i] = open * clamp((10 * Math.log10(sum / (to - from)) + 76 + (i / into.length) * 14) / 48);
      }
    },
    stop: () => {
      source.disconnect();
      if (context.state !== "closed") void context.close();
    },
  };
}
