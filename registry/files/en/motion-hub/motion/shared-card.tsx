"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { useState } from "react";

const PLACES = [
  { id: "canal", name: "The Canal", fact: "12 tables, north quay", detail: "Open Tuesday to Saturday. The terrace is booked the day before." },
  { id: "glasshouse", name: "The Glasshouse", fact: "40 seats, under glass", detail: "Lunch only. Ask for the table at the back, near the lemon trees." },
  { id: "courtyard", name: "The Courtyard", fact: "Schoolyard, 1932", detail: "Closed during school holidays. Short menu, written in chalk." },
];

/** A card becomes its detail view. The same `layoutId` on both sides: Motion measures and ties the two states. */
export default function SharedCard() {
  const [open, setOpen] = useState<string | null>(null);
  const still = useReducedMotion() ?? false;
  const move = still ? { duration: 0 } : { type: "spring" as const, stiffness: 420, damping: 38 };
  const place = PLACES.find((p) => p.id === open);
  return (
    <LayoutGroup>
      <div className="relative mx-auto grid h-80 w-full max-w-md content-center gap-2" onKeyDown={(e) => e.key === "Escape" && setOpen(null)}>
        {PLACES.map((p) => (
          <motion.button key={p.id} type="button" layoutId={p.id} transition={move} onClick={() => setOpen(p.id)} style={{ borderRadius: 12 }} className="flex items-baseline justify-between border border-(--sr-rule) bg-(--sr-card) px-5 py-4 text-start">
            <motion.span layoutId={`${p.id}-name`} transition={move} className="font-medium">{p.name}</motion.span>
            <span className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{p.fact}</span>
          </motion.button>
        ))}
        <AnimatePresence>
          {place && (
            <motion.div key={place.id} layoutId={place.id} transition={move} style={{ borderRadius: 18 }} className="absolute inset-0 flex flex-col border border-(--sr-rule-strong) bg-(--sr-card) p-6">
              <motion.h3 layoutId={`${place.id}-name`} transition={move} className="text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight">{place.name}</motion.h3>
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: still ? 0 : 0.12 } }} className="mt-3 text-(--sr-ink-2)">{place.fact}. {place.detail}</motion.p>
              <button type="button" autoFocus onClick={() => setOpen(null)} className="mt-auto min-h-10 self-start rounded-(--sr-radius-control) border border-(--sr-rule-strong) px-4 text-(length:--sr-text-sm)/[1.45] font-medium">Back to the list</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </LayoutGroup>
  );
}
