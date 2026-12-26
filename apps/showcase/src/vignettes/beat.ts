import { useEffect, useState } from "react";
import type { Act } from "~/vignettes/hand";

/** Un effet n'a rien à remettre à zéro : la main y revient sans fin, et la scène n'est pas remontée entre deux passages. */
export const endless = (round: Act, rest = 1200): Act => async (hand) => {
  for (;;) {
    await round(hand);
    await hand.leave();
    await hand.wait(rest);
  }
};

/** Une main dessinée ne survole pas pour le navigateur : la pièce s'allume par l'attribut que son CSS prévoit déjà. */
export function useHover() {
  const [on, setOn] = useState(false);
  return { "data-on": on ? "" : undefined, onPointerEnter: () => setOn(true), onPointerLeave: () => setOn(false) };
}

/** Fait avancer une vignette d'un pas à l'autre. À l'arrêt, elle reste sur le pas le plus parlant. */
export function useBeat(play: boolean, durations: readonly number[], rest = 0): number {
  const [step, setStep] = useState(rest);
  const at = step % durations.length;
  const wait = durations[at] ?? 1000;
  useEffect(() => {
    if (!play) return;
    const timer = setTimeout(() => setStep((s) => (s + 1) % durations.length), wait);
    return () => clearTimeout(timer);
  }, [play, at, wait, durations.length]);
  return play ? at : rest;
}

/** Monte d'un cran à la fois jusqu'à `last`, puis s'y arrête : ce que la scène fait seule, avant que la main ne s'en serve. Repart de zéro quand la scène est remontée. */
export function useRise(play: boolean, every: number, last: number, from = 0): number {
  const [n, setN] = useState(from);
  useEffect(() => {
    if (!play || n >= last) return;
    const timer = setTimeout(() => setN(n + 1), every);
    return () => clearTimeout(timer);
  }, [play, n, every, last]);
  return n;
}

/** Compteur régulier, pour un texte qui s'écrit ou une trace qui se rejoue. */
export function useTicks(play: boolean, every: number, count: number, rest = count - 1): number {
  const [n, setN] = useState(rest);
  useEffect(() => {
    if (!play) return;
    const timer = setInterval(() => setN((v) => (v + 1) % count), every);
    return () => clearInterval(timer);
  }, [play, every, count]);
  return play ? n : rest;
}
