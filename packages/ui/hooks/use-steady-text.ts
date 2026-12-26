import { useEffect, useRef, useState } from "react";

/** Millisecondes entre deux rendus. Mettre en forme une réponse longue à chaque image occuperait la page pour rien : l'œil ne suit pas. */
const EVERY = 32;
/** Millisecondes pour rattraper les deux tiers du retard. */
const CATCH = 300;

/**
 * Un modèle envoie ses mots par paquets ; à l'écran, ils s'écrivent d'un trait. Le retard se rattrape en moins d'une demi-seconde.
 * Texte entier tout de suite quand rien n'arrive, quand `steady` est faux, ou quand l'onglet est caché.
 */
export function useSteadyText(text: string, streaming: boolean, steady = true): string {
  const [shown, setShown] = useState(streaming && steady ? 0 : text.length);
  const at = useRef(shown);
  const goal = useRef(text);
  useEffect(() => {
    goal.current = text;
  });
  const running = steady && (streaming || shown < text.length);
  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let last = 0;
    const step = (now: number) => {
      const passed = now - last;
      const left = goal.current.length - at.current;
      // Une image arrive parfois un peu tôt : l'attendre ferait sauter un tour.
      if (left > 0 && passed > EVERY - 4) {
        last = now;
        at.current += Math.max(1, Math.ceil(left * (1 - Math.exp(-passed / CATCH))));
        setShown(at.current);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame((now) => {
      last = now;
      step(now);
    });
    return () => cancelAnimationFrame(frame);
  }, [running]);
  // Un autre texte à la place du premier, plus court : on ne garde pas le compte de l'ancien.
  if (shown > text.length) setShown(text.length);
  useEffect(() => {
    at.current = Math.min(at.current, text.length);
  }, [text]);
  if (!steady) return text;
  // Une paire de codes, comme un émoji, ne se coupe pas en deux.
  const cut = /[\uD800-\uDBFF]$/.test(text.slice(0, shown)) ? shown - 1 : shown;
  return text.slice(0, cut);
}
