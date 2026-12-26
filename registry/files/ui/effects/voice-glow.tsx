"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { mountGlSurface, type Surface } from "@/lib/sillage/canvas-surface";
import { approach, breath, createCalm, openEar, type Ear } from "@/lib/sillage/voice";

export type GlowTone = "ember" | "ice";

export interface VoiceGlowProps extends Omit<ComponentProps<"div">, "children"> {
  /** Flux du micro ou d'une voix de synthèse. Le spectre est lu sur place : rien n'est enregistré ni envoyé. */
  stream?: MediaStream | null;
  /**
   * Fait parler une voix simulée quand aucun flux n'est branché : pour une démonstration, ou un micro refusé.
   * @default false
   */
  simulate?: boolean;
  /**
   * `ember` : le filament rougeoie puis blanchit. `ice` : même physique, lumière froide, pour l'écoute.
   * @default "ember"
   */
  tone?: GlowTone;
  /**
   * Sensibilité au son. À monter pour une voix lointaine.
   * @default 1
   */
  gain?: number;
  /**
   * Cambrure du filament, de 0 (droit) à 1 (en arc).
   * @default 0.35
   */
  bow?: number;
  /** Texte lu par les lecteurs d'écran, à changer avec l'état : « Le micro écoute ». */
  status?: string;
  /** Contenu posé dans la lumière. */
  children?: ReactNode;
  className?: string;
}

const GLOWS: Record<GlowTone, [string, string]> = { ember: ["--sr-ember", "--sr-amber"], ice: ["--sr-depth-4", "--sr-ice"] };
/** Le filament a autant de segments que l'oreille a de zones utiles pour la voix : 24, de 90 Hz à 6 kHz. */
const BANDS = 24;

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr, uTime, uBow, uSway;
uniform float uBand[${BANDS}];
uniform vec4 uLamp[${BANDS}]; // hauteur, chaleur, éclat, 1 / portée²
uniform vec4 uInk, uLow, uHigh, uDay;
out vec4 color;

float heat(float x) {
  float t = clamp(x, 0.0, 1.0) * float(${BANDS} - 1);
  int i = int(floor(t));
  float f = fract(t);
  return mix(uBand[i], uBand[min(i + 1, ${BANDS - 1})], f * f * (3.0 - 2.0 * f));
}
// Couleur d'un corps chauffé : rouge sombre, orange, puis presque blanc.
vec3 glow(float t) {
  vec3 c = mix(uLow.rgb * 0.75, uLow.rgb, smoothstep(0.0, 0.35, t));
  c = mix(c, uHigh.rgb, smoothstep(0.25, 0.75, t));
  return mix(c, uDay.rgb, smoothstep(0.7, 1.15, t));
}
// Bruit d'un demi-niveau : sans lui, un halo lent sur du noir se découpe en marches.
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))) - 0.5; }

// Hauteur du filament. Il ondule comme une corde dans l'eau : deux vagues lentes, tenues par ses attaches.
float wire(float x) {
  float u = x * 2.0 - 1.0;
  float held = 1.0 - pow(abs(u), 6.0);
  float wave = sin(x * 7.4 - uTime * 0.9) * 0.6 + sin(x * 12.6 + uTime * 0.63) * 0.4;
  return 0.26 + uBow * 0.42 * (1.0 - u * u) + wave * uSway * held;
}

void main() {
  vec2 q = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  // Le filament occupe 84 % de la largeur ; au-delà, seule sa lumière porte.
  float x = (q.x - 0.08) / 0.84;
  float inside = smoothstep(-0.002, 0.002, x) * (1.0 - smoothstep(0.998, 1.002, x));
  float cx = clamp(x, 0.0, 1.0);
  float y = wire(cx);
  float rise = (wire(min(cx + 0.004, 1.0)) - wire(max(cx - 0.004, 0.0))) / 0.008 / (0.84 * aspect);
  float gap = abs(q.y - y) * uRes.y / sqrt(1.0 + rise * rise);
  float t = heat(cx);

  // Lumière portée : la somme de ce que chaque segment envoie jusqu'ici, à la teinte de leur chaleur moyenne.
  float power = 0.0, warmth = 0.0;
  for (int i = 0; i < ${BANDS}; i++) {
    vec4 lamp = uLamp[i];
    vec2 to = vec2((q.x - 0.08 - 0.84 * (float(i) + 0.5) / float(${BANDS})) * aspect, q.y - lamp.x);
    float fall = lamp.z / (1.0 + dot(to, to) * lamp.w);
    power += fall;
    warmth += fall * lamp.y;
  }
  vec3 shed = glow(warmth / max(power, 1e-4) * 0.8) * power;
  float far = 0.17 * smoothstep(0.0, 0.18, q.y) * smoothstep(1.0, 0.72, q.y) * smoothstep(0.0, 0.2, q.x) * smoothstep(1.0, 0.8, q.x);
  shed *= far;
  power = clamp(power * far, 0.0, 1.0);

  // Le fil lui-même : gris et mince au repos, plus épais et plus clair là où il chauffe.
  float width = (0.55 + 1.9 * t) * uDpr;
  float core = (1.0 - smoothstep(width - 0.5, width + 0.8, gap)) * inside;
  float halo = exp(-gap / (uDpr * (2.5 + 15.0 * t))) * t * inside;
  vec3 metal = mix(uInk.rgb * 0.75, glow(0.35 + t), smoothstep(0.02, 0.22, t));
  vec3 lit = shed + glow(0.2 + t * 0.7) * halo * 0.7;
  float around = clamp(max(max(lit.r, lit.g), lit.b), 0.0, 1.0);
  // Deux attaches, pour qu'on lise un objet et non un effet.
  vec2 pin = vec2(min(abs(q.x - 0.08), abs(q.x - 0.92)) * uRes.x, abs(q.y - 0.26) * uRes.y) / uDpr;
  float post = 1.0 - smoothstep(2.2, 3.2, length(pin));

  vec3 rgb = mix(lit, metal, core);
  float alpha = mix(around, 1.0, core);
  rgb = mix(rgb, uInk.rgb, post);
  alpha = max(alpha, post);
  color = vec4(clamp(rgb + grain(gl_FragCoord.xy) / 255.0 * step(0.002, alpha), 0.0, 1.0), clamp(alpha, 0.0, 1.0));
}`;

/** Voix simulée : mots, formants et silences, sans aucun son. Une valeur de 0 à 1 par bande. */
export function simulateVoice(time: number, into: Float32Array): Float32Array {
  const phrase = time % 6.4;
  const talking = phrase < 4.6 ? 1 : 0;
  const beat = time * 2.6 + Math.sin(time * 1.3) * 0.7;
  const syllable = (0.35 + 0.65 * Math.pow(Math.max(0, Math.sin(beat * Math.PI)), 0.7)) * (0.7 + 0.3 * Math.sin(Math.floor(beat) * 12.9));
  const vowel = Math.floor(beat);
  const first = 3 + 4 * Math.abs(Math.sin(vowel * 7.13));
  const second = 9 + 7 * Math.abs(Math.sin(vowel * 3.71 + 1));
  const hiss = Math.max(0, Math.sin(vowel * 5.3)) * Math.max(0, Math.cos(beat * Math.PI)) * 0.55;
  for (let i = 0; i < into.length; i++) {
    const at = (i / into.length) * BANDS;
    const body = Math.exp(-((at - first) ** 2) / 7) + 0.72 * Math.exp(-((at - second) ** 2) / 6);
    const air = hiss * Math.exp(-((at - 20) ** 2) / 14);
    into[i] = Math.min(1, talking * (body * syllable + air));
  }
  return into;
}

/** La voix chauffe un filament : chaque zone du spectre éclaire son segment, et la lumière porte sur ce qui l'entoure. */
export function VoiceGlow({ stream, simulate = false, tone = "ember", gain = 1, bow = 0.35, status, children, className = "", ref, style, ...rest }: VoiceGlowProps) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const host = useRef<HTMLDivElement>(null);
  const surface = useRef<Surface | null>(null);
  const input = useRef({ simulate, gain, bow, ear: null as Ear | null });
  const [live, setLive] = useState(false);
  const reduced = useReducedMotion(host);
  const [low, high] = GLOWS[tone];
  const active = simulate || Boolean(stream);

  useEffect(() => {
    Object.assign(input.current, { simulate, gain, bow });
    surface.current?.invalidate();
  }, [simulate, gain, bow]);

  useEffect(() => {
    // Un flux sans piste audio, une vidéo muette par exemple, ne s'écoute pas : le navigateur lèverait une erreur.
    if (!stream?.getAudioTracks().length) return;
    const ear = openEar(stream);
    const now = input.current;
    now.ear = ear;
    surface.current?.invalidate();
    return () => {
      now.ear = null;
      ear.stop();
      surface.current?.invalidate();
    };
  }, [stream]);

  // En veille, le fil respire : seule son opacité change, et aucune image n'est calculée.
  useEffect(() => {
    const el = host.current;
    if (!el || active || reduced) return;
    const rest = el.animate([{ opacity: 1 }, { opacity: 0.62 }], { duration: 2600, easing: "ease-in-out", direction: "alternate", iterations: Infinity });
    return () => {
      // Repartir de l'opacité du moment : l'arrêt net se verrait.
      el.animate({ opacity: 1 }, { duration: 300, easing: "ease-out" }).onfinish = () => rest.cancel();
    };
  }, [active, reduced]);

  useEffect(() => {
    if (reduced || !host.current) return;
    const heard = new Float32Array(BANDS);
    const goal = new Float32Array(BANDS);
    const warm = new Float32Array(BANDS);
    const shed = new Float32Array(BANDS);
    const lamps = new Float32Array(BANDS * 4);
    const calm = createCalm(BANDS);
    let arc = input.current.bow;
    let sway = 0;
    let awake = 0;
    const handle = mountGlSurface(host.current, {
      fragment: FRAGMENT,
      colors: ["--sr-edge", "--glow-low", "--glow-high", "--sr-day"],
      onLive: setLive,
      draw: ({ gl, width, height, dpr, time, delta, colors, uniform }) => {
        const now = input.current;
        const listening = now.ear !== null || now.simulate;
        if (now.ear) now.ear.read(heard, delta);
        else if (now.simulate) simulateVoice(time + 0.4, heard);
        else heard.fill(0);
        // La chaleur gagne les segments voisins : un segment isolé qui s'allume se lirait comme un défaut.
        for (let i = 0; i < BANDS; i++) {
          const own = heard[i] ?? 0;
          goal[i] = ((heard[i - 1] ?? own) + 2 * own + (heard[i + 1] ?? own)) * 0.25 * now.gain;
        }
        const voice = calm(goal, delta);
        const bent = Math.max(0, Math.min(1, now.bow));
        arc = approach(arc, bent, delta, 0.15);
        awake = approach(awake, listening ? 1 : 0, delta, 0.4);
        // Dans le silence, le micro ouvert se voit : le fil tiédit et refroidit, au rythme d'une respiration.
        const rest = awake * (0.05 + 0.06 * breath(time));
        let hottest = 0;
        let mean = 0;
        for (let i = 0; i < BANDS; i++) {
          const u = ((i + 0.5) / BANDS) * 2 - 1;
          const next = Math.max(voice[i] ?? 0, rest * (1 - u * u));
          warm[i] = next;
          mean += next / BANDS;
          hottest = Math.max(hottest, next);
          // La lumière portée couvre une grande surface : elle change encore plus lentement que le fil, sinon la pièce clignote.
          const was = shed[i] ?? 0;
          const far = approach(was, next, delta, next > was ? 0.18 : 0.5);
          shed[i] = far;
          // Ce qui ne dépend pas du pixel se calcule ici, une fois par image.
          lamps.set([0.26 + arc * 0.42 * (1 - u * u), far, far * far, 1 / (0.055 + 0.22 * far) ** 2], i * 4);
        }
        // L'ondulation suit la phrase, pas la syllabe.
        sway = approach(sway, awake * (0.006 + 0.034 * mean), delta, 0.5);
        const none = [0, 0, 0, 1];
        gl.uniform2f(uniform("uRes"), width, height);
        gl.uniform1f(uniform("uDpr"), dpr);
        // Les deux vagues reviennent ensemble à leur départ après ce délai : l'horloge repart de zéro sans saut.
        gl.uniform1f(uniform("uTime"), time % ((2 * Math.PI) / 0.09));
        gl.uniform1f(uniform("uBow"), arc);
        gl.uniform1f(uniform("uSway"), sway);
        gl.uniform1fv(uniform("uBand"), warm);
        gl.uniform4fv(uniform("uLamp"), lamps);
        gl.uniform4fv(uniform("uInk"), colors[0] ?? none);
        gl.uniform4fv(uniform("uLow"), colors[1] ?? none);
        gl.uniform4fv(uniform("uHigh"), colors[2] ?? none);
        gl.uniform4fv(uniform("uDay"), colors[3] ?? none);
        return listening || hottest > 0.004 || sway > 0.0004 || Math.max(...shed) > 0.01 || Math.abs(bent - arc) > 0.002;
      },
    });
    surface.current = handle;
    return () => {
      handle?.destroy();
      surface.current = null;
      setLive(false);
    };
  }, [reduced]);

  return (
    <div {...rest} ref={root} className={`[:where(&)]:relative flex overflow-hidden ${className}`} style={{ ["--glow-low" as string]: `var(${low})`, ["--glow-high" as string]: `var(${high})`, ...style }}>
      <div ref={host} aria-hidden="true" className="pointer-events-none absolute inset-0">{!live && <StillWire bow={bow} active={active} />}</div>
      {children && <div className="relative z-10 min-w-0 flex-1">{children}</div>}
      {status && <span role="status" className="sr-only">{status}</span>}
    </div>
  );
}

/** Repli sans WebGL ou en mouvement réduit : un filament froid ou chaud, sans halo ni vibration. */
function StillWire({ bow, active }: { bow: number; active: boolean }) {
  const top = 74 - Math.max(0, Math.min(1, bow)) * 84;
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" fill="none" aria-hidden="true">
      <path d={`M8 74Q50 ${top} 92 74`} stroke={active ? "var(--glow-high)" : "var(--sr-edge)"} strokeWidth={active ? 3 : 1.5} vectorEffect="non-scaling-stroke" strokeLinecap="round" />
    </svg>
  );
}
