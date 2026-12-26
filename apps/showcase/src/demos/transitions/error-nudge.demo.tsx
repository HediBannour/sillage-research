import "@craft/transitions/error-nudge/transition.css";
import { useId, useState } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { Button } from "~/ui/button";

function problem(value: string): string | null {
  const digits = value.replace(/\s/g, "");
  if (digits === "") return "Le numéro SIRET est vide.";
  if (/\D/.test(digits)) return "Un SIRET ne contient que des chiffres.";
  const gap = 14 - digits.length;
  if (gap > 0) return `Il manque ${gap} chiffre${gap > 1 ? "s" : ""}\u00a0: un SIRET en compte 14.`;
  if (gap < 0) return `Il y a ${-gap} chiffre${gap < -1 ? "s" : ""} de trop\u00a0: un SIRET en compte 14.`;
  return null;
}

function Siret({ refused = false }: { refused?: boolean }) {
  const id = useId();
  const [value, setValue] = useState("732 829 320 000");
  const [attempt, setAttempt] = useState<{ count: number; error: string | null }>(refused ? { count: 1, error: problem(value) } : { count: 0, error: null });
  const last = attempt.error;
  return (
    <form
      noValidate
      className="error-nudge w-full max-w-sm"
      data-invalid={last ? "" : undefined}
      onSubmit={(e) => {
        e.preventDefault();
        setAttempt((a) => ({ count: a.count + 1, error: problem(value) }));
      }}
    >
      <label htmlFor={id} className="text-sm font-medium text-ink">Numéro SIRET</label>
      <div className="mt-2 flex gap-2">
        <input
          key={last ? attempt.count : "ok"}
          id={id}
          data-field
          autoFocus={attempt.count > 0}
          inputMode="numeric"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (last) setAttempt((a) => ({ ...a, error: null }));
          }}
          aria-invalid={last !== null}
          aria-describedby={`${id}-message`}
          className="min-h-10 w-full rounded-control border border-edge bg-surface px-3 text-base text-ink"
        />
        <Button type="submit">Vérifier</Button>
      </div>
      <div data-message id={`${id}-message`} role="alert" className="text-sm">
        <p className="pt-2">{last}</p>
      </div>
      {attempt.count > 0 && !last && <p role="status" className="mt-2 text-sm text-good">Format valide.</p>}
    </form>
  );
}

export default defineDemo({
  controls: {
    duration: ms("Durée du refus", 340, 800, 160),
    amplitude: { kind: "range", label: "Amplitude", min: 0, max: 16, step: 1, value: 4, unit: "px" },
  },
  presets: [
    { label: "Discret", set: { duration: 260, amplitude: 2 } },
    { label: "Appuyé", set: { duration: 420, amplitude: 10 } },
  ],
  act: async (hand) => {
    await hand.press("button");
    await hand.wait(1700);
    // Les deux chiffres qui manquaient, et le refus s'en va.
    await hand.type("input", "74", 190);
    await hand.wait(300);
    await hand.press("button");
    await hand.wait(1600);
  },
  // Figée, la carte montre le refus : c'est lui la pièce.
  render: (_, mini, live) => <Siret refused={mini && !live} />,
  vars: (v) => ({ "--error-nudge-duration": `${v.duration}ms`, "--error-nudge-amplitude": `${v.amplitude}px` }),
});
