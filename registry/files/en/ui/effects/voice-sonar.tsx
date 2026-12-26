"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { mountGlSurface, type Surface } from "@/lib/sillage/canvas-surface";
import { approach, breath, createCalm, openEar, type Ear } from "@/lib/sillage/voice";

export type VoiceState = "idle" | "listening" | "thinking" | "speaking";

export interface VoiceSonarProps extends Omit<ComponentProps<"span">, "children"> {
  /**
   * Who has the floor. The waves come toward the center in `listening`, leave it in `speaking`,
   * and a sweep turns in `thinking`.
   * @default "idle"
   */
  state?: VoiceState;
  /** Volume, from 0 to 1: a value, or a function read at every frame. */
  level?: number | (() => number);
  /** Stream from the microphone or the synthetic voice. The volume is measured in it; nothing is recorded. */
  stream?: MediaStream | null;
  /**
   * Diameter in pixels.
   * @default 200
   */
  size?: number;
  /** State texts. */
  labels?: Partial<typeof LABELS>;
  /**
   * Shows the state under the waves. Otherwise, it is still read by screen readers.
   * @default false
   */
  showLabel?: boolean;
  className?: string;
}

const LABELS: Record<VoiceState, string> = { idle: "Microphone off", listening: "Listening", thinking: "Thinking", speaking: "Speaking" };
const COLOR: Record<VoiceState, string> = { idle: "--sr-ink-3", listening: "--sr-ice", thinking: "--sr-ink-2", speaking: "--sr-amber" };

/** The radius is a time axis: 32 measures, one every 70 ms, that is, the last two seconds of voice. */
const PAST = 32;
const EVERY = 0.07;

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr, uTime, uShift, uInward, uSweep, uAwake, uRings, uLoud;
uniform float uPast[${PAST}];
uniform vec4 uInk, uTone;
out vec4 color;

float heard(float r) {
  float t = clamp(uInward > 0.5 ? 1.0 - r : r, 0.0, 1.0) * float(${PAST} - 2) + 1.0 - uShift;
  int i = int(floor(t));
  float a = uPast[clamp(i, 0, ${PAST - 1})], b = uPast[clamp(i + 1, 0, ${PAST - 1})];
  float f = fract(t);
  return mix(a, b, f * f * (3.0 - 2.0 * f));
}

// Rank of the circle at point p. The sound distorts the wave where it still is: a word can be seen crossing the circles.
float rank(vec2 p) {
  float r = length(p), a = atan(p.y, p.x);
  float bend = sin(a * 2.0 - uTime * 0.4) * 0.45 + sin(a * 3.0 + uTime * 0.5) * 0.4 + sin(a * 5.0 - uTime * 0.7 + 1.3) * 0.15;
  return (r + bend * heard(r) * uAwake * 0.065 * smoothstep(0.1, 0.5, r) * (1.0 - smoothstep(0.86, 1.0, r))) * uRings;
}

void main() {
  float radius = 0.5 * min(uRes.x, uRes.y);
  float px = 1.0 / radius;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) * px;
  float r = length(p), a = atan(p.y, p.x);
  if (r > 1.0) { color = vec4(0.0); return; }

  // Slope measured per pixel: dFdx works in 2 x 2 blocks and makes the curves jagged.
  float voice = heard(r) * uAwake;
  float v = rank(p);
  float slope = max(length(vec2(rank(p + vec2(px, 0.0)) - v, rank(p + vec2(0.0, px)) - v)), 1e-4);
  float dist = abs(fract(v - 0.5) - 0.5) / slope;
  float width = (0.5 + 2.3 * voice) * uDpr;
  float line = 1.0 - smoothstep(width - 0.5, width + 0.7, dist);
  line *= step(0.5, v) * (1.0 - smoothstep(uRings - 0.45, uRings - 0.2, v));

  // Thinking: a sector sweeps, its trail fades.
  float turn = fract((a / 6.2831853) + uTime * 0.42);
  float sweep = pow(turn, 3.0);
  float strength = mix(mix(0.42, 0.34 + 0.75 * voice, uAwake), 0.16 + 0.84 * sweep, uSweep);
  // The heart follows the voice continuously: the first measure in the array changes in steps.
  float heart = 0.16 + 0.09 * uLoud * uAwake;
  float core = 1.0 - smoothstep(heart - px, heart + px, r);
  float alpha = max(line * strength * mix(1.0, 0.62, r), core);
  float tone = clamp(max(core, max(uAwake * (0.35 + 1.4 * voice), uSweep * sweep)), 0.0, 1.0);
  color = vec4(mix(uInk.rgb, uTone.rgb, tone) * alpha, alpha);
}`;

/** Who is speaking, and how strongly: waves that come, turn or leave. */
export function VoiceSonar({ state = "idle", level = 0, stream, size = 200, labels, showLabel = false, className = "", ...rest }: VoiceSonarProps) {
  const host = useRef<HTMLSpanElement>(null);
  const surface = useRef<Surface | null>(null);
  const input = useRef({ state, level, ear: null as Ear | null });
  const [live, setLive] = useState(false);
  const reduced = useReducedMotion(host);
  const label = labels?.[state] ?? LABELS[state];

  useEffect(() => {
    input.current.state = state;
    input.current.level = level;
    surface.current?.invalidate();
  }, [state, level]);

  useEffect(() => {
    // A stream without an audio track, a silent video for example, cannot be listened to: the browser would throw an error.
    if (!stream?.getAudioTracks().length) return;
    const ear = openEar(stream);
    const now = input.current;
    now.ear = ear;
    surface.current?.invalidate();
    return () => {
      now.ear = null;
      ear.stop();
    };
  }, [stream]);

  useEffect(() => {
    if (reduced || !host.current) return;
    const past = new Float32Array(PAST);
    const heard = new Float32Array(1);
    const calm = createCalm(1);
    const shade = [0, 0, 0, 0];
    let clock = 0;
    let awake = 0;
    let sweep = 0;
    let inward = input.current.state === "listening" ? 1 : 0;
    const handle = mountGlSurface(host.current, {
      fragment: FRAGMENT,
      colors: ["--sr-ink-3", "--sonar-tone"],
      onLive: setLive,
      draw: ({ gl, width, height, dpr, time, delta, colors, uniform }) => {
        const { state: now, level: given, ear } = input.current;
        const talking = now === "listening" || now === "speaking";
        if (!talking) heard[0] = 0;
        else if (ear) ear.read(heard, delta);
        else heard[0] = typeof given === "function" ? given() : given;
        const voice = calm(heard, delta)[0] ?? 0;
        // Someone has the floor but says nothing: the waves breathe, they do not freeze.
        const loud = Math.max(voice, talking ? 0.05 + 0.07 * breath(time) : 0);
        // The direction only changes once the circles have gone quiet: turn them off, turn around, turn them on again.
        const wants = now === "listening" ? 1 : now === "speaking" ? 0 : inward;
        const turning = wants !== inward;
        awake = approach(awake, talking && !turning ? 1 : 0, delta, turning ? 0.08 : 0.15);
        sweep = approach(sweep, now === "thinking" ? 1 : 0, delta, 0.15);
        if (turning && awake < 0.03) {
          inward = wants;
          past.fill(0);
        }
        clock += delta;
        while (clock >= EVERY) {
          past.copyWithin(1, 0);
          past[0] = loud;
          clock -= EVERY;
        }
        const [ink, tone = [0, 0, 0, 1]] = colors;
        // From one state to the next, the color cross-fades. On the first frame, it is already the right one.
        for (let i = 0; i < 4; i++) shade[i] = shade[3] ? approach(shade[i] ?? 0, tone[i] ?? 0, delta, 0.12) : (tone[i] ?? 0);
        gl.uniform2f(uniform("uRes"), width, height);
        gl.uniform1f(uniform("uDpr"), dpr);
        gl.uniform1f(uniform("uTime"), time);
        gl.uniform1f(uniform("uLoud"), loud);
        gl.uniform1f(uniform("uShift"), clock / EVERY);
        gl.uniform1f(uniform("uInward"), inward);
        gl.uniform1f(uniform("uSweep"), sweep);
        gl.uniform1f(uniform("uAwake"), awake);
        gl.uniform1f(uniform("uRings"), Math.min(9, Math.max(3, Math.round(width / dpr / 24))));
        gl.uniform1fv(uniform("uPast"), past);
        gl.uniform4fv(uniform("uInk"), ink ?? [0, 0, 0, 1]);
        gl.uniform4fv(uniform("uTone"), shade);
        return now !== "idle" || awake > 0.01 || sweep > 0.01;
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
    <span {...rest} className={`inline-flex flex-col items-center gap-3 ${className}`} data-state={state}>
      <span ref={host} className="relative inline-block" style={{ width: size, height: size, ["--sonar-tone" as string]: `var(${COLOR[state]})` }}>
        {!live && <Still state={state} />}
      </span>
      <span role="status" className={showLabel ? "text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)" : "sr-only"}>
        {label}
      </span>
    </span>
  );
}

/** Fallback without WebGL or in reduced motion. The direction of the waves can be read from their thickness: toward the center, or toward the edge. */
function Still({ state }: { state: VoiceState }) {
  const rings = [18, 27, 36, 45];
  return (
    <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" fill="none" aria-hidden="true">
      <circle cx="50" cy="50" r="8" fill="var(--sonar-tone)" />
      {rings.map((r, i) => (
        <circle
          key={r}
          cx="50"
          cy="50"
          r={r}
          stroke={state === "idle" ? "var(--sr-ink-3)" : "var(--sonar-tone)"}
          strokeWidth={state === "listening" ? 0.8 + i * 0.7 : state === "speaking" ? 2.9 - i * 0.7 : 1}
          strokeDasharray={state === "thinking" ? `${r * 1.6} ${r * 5}` : undefined}
        />
      ))}
    </svg>
  );
}
