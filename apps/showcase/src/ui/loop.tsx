import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { Button } from "~/ui/button";

interface LoopProps {
  /** Dans le catalogue, la scène se rejoue seule, tant qu'on la voit. Sur sa page, un bouton la rejoue. */
  mini?: boolean;
  /** Temps entre deux passages, en millisecondes. */
  every?: number;
  /** Texte du bouton. `null` quand la scène a déjà ses propres commandes. */
  label?: string | null;
  className?: string;
  children: (turn: number) => ReactNode;
}

/** Une scène qui se rejoue. `turn` change à chaque passage : il sert de clé, ou d'état à parcourir. */
export function Loop({ mini = false, every = 2600, label = "Rejouer", className = "", children }: LoopProps) {
  const box = useRef<HTMLDivElement>(null);
  const [turn, setTurn] = useState(0);
  const reduced = useReducedMotion(box);
  useEffect(() => {
    if (!mini || reduced || !box.current) return;
    let timer = 0;
    const seen = new IntersectionObserver(
      ([entry]) => {
        clearInterval(timer);
        if (entry?.isIntersecting) timer = window.setInterval(() => document.hidden || setTurn((t) => t + 1), every);
      },
      { threshold: 0.3 },
    );
    seen.observe(box.current);
    return () => {
      seen.disconnect();
      clearInterval(timer);
    };
  }, [mini, reduced, every]);
  return (
    <div ref={box} className={`flex max-w-full flex-col items-center gap-8 ${className}`}>
      {children(turn)}
      {!mini && label && <Button onClick={() => setTurn((t) => t + 1)}>{label}</Button>}
    </div>
  );
}
