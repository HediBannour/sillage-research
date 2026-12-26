/** À 33 tours un tiers par minute, un tour dure 1,8 seconde : une mesure à 133 battements un tiers. */
export const TURN = 1.8;
const RATE = 44100;
/** Un tour, en échantillons. */
const LOOP = TURN * RATE;
const TAU = Math.PI * 2;
/** Les colonnes de l'image du sillon : assez pour y voir vibrer une grosse caisse. */
export const COLUMNS = 2048;

type Tone = (t: number) => number;
interface Instrument {
  /** Durée d'une note, en secondes. */
  long: number;
  gain: number;
  /** La note 0 de la partition, en hertz. */
  root?: number;
  /** Les répétitions : leur retard en cases, et ce qu'il en reste. */
  echo?: readonly (readonly [number, number])[];
  make: (hz: number, noise: () => number) => Tone;
}

/** Un filtre à deux pôles. `q` haut : il se met à siffler sur sa fréquence. */
function filter(q: number, kind: "low" | "band" | "high" = "low") {
  let [a, b] = [0, 0];
  return (x: number, hz: number) => {
    const g = Math.tan((Math.PI * Math.min(hz, 17000)) / RATE);
    const h = 1 / (1 + g * (g + 1 / q));
    const band = h * (a + g * (x - b));
    const low = b + g * band;
    a = 2 * band - a;
    b = 2 * low - b;
    return kind === "low" ? low : kind === "band" ? band : x - band / q - low;
  };
}
/** Une dent de scie, adoucie à son saut : sans cela, les aigus se replient et sonnent faux. */
function saw(hz: number, phase = 0): () => number {
  const step = hz / RATE;
  let p = phase;
  return () => {
    p = (p + step) % 1;
    const x = p < step ? p / step : p > 1 - step ? (p - 1) / step : 0;
    return 2 * p - 1 - (p < step ? 2 * x - x * x - 1 : p > 1 - step ? x * x + 2 * x + 1 : 0);
  };
}
const fall = (t: number, time: number) => Math.exp(-t / time);
const wave = (hz: number, t: number) => Math.sin(TAU * hz * t);
const up = (hz: number, steps: number) => hz * 2 ** (steps / 12);
const chord = (hz: number, steps: readonly number[]) => steps.flatMap((s, i) => [saw(up(hz, s) * 1.0025, i * 0.17), saw(up(hz, s) * 0.9975, i * 0.29 + 0.4)]);

const INSTRUMENTS = {
  kick: {
    long: 0.46,
    gain: 0.95,
    make: (_, noise) => {
      let p = 0;
      return (t) => {
        p += (47 + 150 * fall(t, 0.013) + 44 * fall(t, 0.065)) / RATE;
        return Math.tanh(1.8 * (Math.sin(TAU * p) * fall(t, 0.17) + noise() * 0.3 * fall(t, 0.0018)));
      };
    },
  },
  hat: { long: 0.12, gain: 0.34, make: (_, noise) => { const air = filter(0.8, "high"); return (t) => air(noise(), 8200) * fall(t, 0.024); } },
  open: { long: 0.42, gain: 0.3, make: (_, noise) => { const air = filter(1, "high"); return (t) => air(noise(), 7000) * fall(t, 0.1); } },
  clap: {
    long: 0.34,
    gain: 0.85,
    make: (_, noise) => {
      const palms = filter(1.5, "band");
      return (t) => palms(noise(), 1500) * (t < 0.024 ? fall(t % 0.0105, 0.0045) : fall(t - 0.024, 0.062));
    },
  },
  wood: { long: 0.2, gain: 0.42, root: 640, make: (hz) => (t) => wave(hz, t) * fall(t, 0.032) + 0.45 * wave(hz * 2.71, t) * fall(t, 0.011) },
  skin: {
    long: 0.4,
    gain: 0.62,
    root: 164.8,
    make: (hz, noise) => {
      let p = 0;
      return (t) => {
        p += (hz * (1 + 0.45 * fall(t, 0.016))) / RATE;
        return Math.sin(TAU * p) * fall(t, 0.115) + noise() * 0.22 * fall(t, 0.004);
      };
    },
  },
  sub: { long: 0.42, gain: 0.72, root: 55, make: (hz) => (t) => Math.tanh(1.5 * wave(hz, t) + 0.3 * wave(hz * 2, t)) * fall(t, 0.21) * Math.min(1, t / 0.006) },
  acid: {
    long: 0.2,
    gain: 0.52,
    root: 55,
    make: (hz) => {
      const [string, throat] = [saw(hz), filter(7)];
      return (t) => Math.tanh(1.9 * throat(string(), 170 + 2100 * fall(t, 0.055))) * fall(t, 0.13) * Math.min(1, t / 0.002);
    },
  },
  robot: {
    long: 0.24,
    gain: 0.46,
    root: 55,
    make: (hz) => {
      const [one, two, body] = [saw(hz), saw(hz, 0.5), filter(1.6)];
      return (t) => body(one() - two(), 260 + 1500 * fall(t, 0.05)) * fall(t, 0.14) * Math.min(1, t / 0.002);
    },
  },
  stab: {
    long: 0.5,
    gain: 0.3,
    root: 220,
    echo: [[3, 0.5], [6, 0.27], [9, 0.15], [12, 0.08]],
    make: (hz) => {
      const [strings, body] = [chord(hz, [0, 3, 7, 10]), filter(1.3)];
      return (t) => body(strings.reduce((sum, one) => sum + one(), 0) * 0.3, 420 + 1700 * fall(t, 0.07)) * fall(t, 0.12) * Math.min(1, t / 0.003);
    },
  },
  bell: {
    long: 1.1,
    gain: 0.26,
    root: 440,
    echo: [[3, 0.34], [6, 0.14]],
    make: (hz) => (t) => Math.sin(TAU * hz * t + 1.9 * fall(t, 0.16) * wave(hz * 3.5, t)) * fall(t, 0.3),
  },
  pad: {
    long: TURN,
    gain: 0.34,
    root: 110,
    // Muette au passage du bord : elle gonfle et retombe une fois par tour.
    make: (hz) => {
      const [strings, body] = [chord(hz, [0, 7, 12, 15, 22]), filter(0.9)];
      return (t) => {
        const breath = Math.sin((Math.PI * t) / TURN) ** 2;
        return body(strings.reduce((sum, one) => sum + one(), 0) * 0.24, 240 + 1100 * breath) * breath;
      };
    },
  },
} satisfies Record<string, Instrument>;
export type Sound = keyof typeof INSTRUMENTS;

/** Joue seize cases dans un tour : un point se tait, un autre signe frappe à tant de demi-tons, de 0 à f. Ce qui dépasse la fin du tour revient au début : la boucle n'a pas de couture. */
export function play(sound: Sound, steps: string): Float32Array {
  const { long, gain, root = 440, echo = [], make }: Instrument = INSTRUMENTS[sound];
  const out = new Float32Array(LOOP);
  const size = Math.round(long * RATE);
  let seed = 9301 + steps.length * 7 + sound.length;
  const noise = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    return seed / 2147483648 - 1;
  };
  // Une note ne se calcule qu'une fois : ses retours et ses échos sont des copies.
  const notes = new Map<string, Float32Array>();
  const note = (sign: string) => {
    const known = notes.get(sign);
    if (known) return known;
    const tone = make(up(root, Number.parseInt(sign, 16) || 0), noise);
    const fresh = Float32Array.from({ length: size }, (_, i) => tone(i / RATE) * gain * Math.min(1, (size - i) / 400));
    notes.set(sign, fresh);
    return fresh;
  };
  [...steps].forEach((sign, step) => {
    if (sign === ".") return;
    const hit = note(sign);
    for (const [late, keep] of [[0, 1] as const, ...echo]) {
      let at = Math.round(((step + late) * LOOP) / 16) % LOOP;
      for (let i = 0; i < size; i++) {
        // `as` plutôt qu'une valeur de secours : ces tableaux sont lus des millions de fois.
        out[at] = (out[at] as number) + (hit[i] as number) * keep;
        if (++at === LOOP) at = 0;
      }
    }
  });
  return out;
}
/** Mêle des sons en une seule boucle, sans jamais saturer. */
export function blend(layers: readonly Float32Array[]): Float32Array {
  const out = new Float32Array(LOOP);
  for (const layer of layers) for (let i = 0; i < LOOP; i++) out[i] = (out[i] as number) + (layer[i] as number);
  for (let i = 0; i < LOOP; i++) out[i] = Math.tanh((out[i] as number) * 0.8);
  return out;
}
/** Ce que la lumière voit d'une boucle, une ligne de texture : la force des aigus, l'onde des graves, sa pente, la force du tout. */
export function etch(loop: Float32Array, image: Uint8Array, row: number) {
  let low = 0;
  let before = 0;
  for (let c = 0; c < COLUMNS; c++) {
    const [from, to] = [Math.floor((c * LOOP) / COLUMNS), Math.floor(((c + 1) * LOOP) / COLUMNS)];
    let [fine, all, mean] = [0, 0, 0];
    for (let i = from; i < to; i++) {
      const x = loop[i] as number;
      low += (x - low) * 0.06;
      fine += (x - low) ** 2;
      all += x * x;
      mean += low;
    }
    const count = to - from;
    mean /= count;
    image.set([Math.min(1, Math.sqrt(fine / count) * 3.2), mean * 0.5 + 0.5, (mean - before) * 2 + 0.5, Math.min(1, Math.sqrt(all / count) * 1.6)].map((v) => Math.max(0, Math.min(255, Math.round(v * 255)))), (row * COLUMNS + c) * 4);
    before = mean;
  }
}

/** L'aiguille : elle lit la boucle à la vitesse du plateau, dans les deux sens. Ce code tourne dans le fil du son, à part de la page. */
const NEEDLE = `registerProcessor("needle", class extends AudioWorkletProcessor {
  constructor() {
    super();
    Object.assign(this, { at: 0, speed: 0, goal: 0, pull: 1, now: null, old: null, mix: 1, down: 0, level: 0, wait: 0 });
    this.port.onmessage = ({ data }) => {
      if (data.now) Object.assign(this, { old: this.now, mix: 0 });
      Object.assign(this, data);
    };
  }
  read(loop) {
    if (!loop) return 0;
    const n = loop.length, x = this.at * n, i = Math.floor(x), f = x - i;
    const a = loop[(i + n - 1) % n], b = loop[i % n], c = loop[(i + 1) % n], d = loop[(i + 2) % n];
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  }
  process(_, [[out]]) {
    for (let i = 0; i < out.length; i++) {
      this.speed += (this.goal - this.speed) * this.pull;
      this.at += this.speed / sampleRate;
      this.at -= Math.floor(this.at);
      this.mix = Math.min(1, this.mix + 0.002);
      this.level += (this.down - this.level) * 0.003;
      const sound = this.read(this.now) * this.mix + (this.mix < 1 ? this.read(this.old) * (1 - this.mix) : 0);
      out[i] = sound * this.level * Math.min(1, Math.abs(this.speed) * ${TURN});
    }
    if ((this.wait = (this.wait + 1) % 8) === 0) this.port.postMessage([this.at, currentTime]);
    return true;
  }
});`;

export interface Deck {
  /** Vitesse voulue, en tours par seconde, et temps pour y venir ; endroit du disque ; aiguille posée ou levée ; boucle à lire. */
  tell: (order: { goal?: number; slack?: number; at?: number; speed?: number; down?: number; now?: Float32Array }) => void;
  /** Le point du disque sous l'aiguille, en tours, entendu à cet instant. */
  heard: () => number | null;
  close: () => void;
}
/** Allume l'ampli. À appeler dans un clic : un navigateur refuse le son qu'on n'a pas demandé. */
export async function openDeck(): Promise<Deck> {
  const context = new AudioContext();
  void context.resume();
  const url = URL.createObjectURL(new Blob([NEEDLE], { type: "text/javascript" }));
  await context.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url));
  const needle = new AudioWorkletNode(context, "needle", { numberOfInputs: 0, outputChannelCount: [1] });
  const volume = context.createGain();
  volume.gain.value = 0.6;
  needle.connect(volume).connect(context.destination);
  let last: readonly [number, number] | null = null;
  let speed = 0;
  needle.port.onmessage = ({ data }: MessageEvent<[number, number]>) => {
    last = data;
  };
  return {
    tell: ({ slack, ...order }) => {
      speed = order.goal ?? speed;
      needle.port.postMessage(slack === undefined ? order : { ...order, pull: 1 / (slack * context.sampleRate) });
    },
    heard: () => (last ? last[0] + (context.currentTime - last[1]) * speed : null),
    close: () => void context.close(),
  };
}
