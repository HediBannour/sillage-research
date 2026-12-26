import "@craft/transitions/digit-roll/transition.css";
import { useState } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { Button } from "~/ui/button";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function Counter() {
  const [value, setValue] = useState(1284);
  const digits = String(value).padStart(4, "0").split("").map(Number);
  return (
    <div className="flex flex-col items-center gap-6">
      <p className="text-3xl font-medium text-ink">
        <span className="digit-roll" aria-hidden="true">
          {digits.map((digit, i) => (
            <span key={digits.length - i}>
              <span style={{ ["--digit" as string]: digit, ["--place" as string]: digits.length - 1 - i }}>
                {DIGITS.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          ))}
        </span>
        <span className="sr-only" aria-live="polite">{value} tests réussis</span>
      </p>
      <div className="flex gap-2">
        <Button onClick={() => setValue((v) => Math.max(0, v - 9))}>Retirer 9</Button>
        <Button onClick={() => setValue((v) => Math.min(9999, v + 1))}>Ajouter 1</Button>
        <Button onClick={() => setValue((v) => Math.min(9999, v + 347))}>Ajouter 347</Button>
      </div>
    </div>
  );
}

export default defineDemo({
  controls: {
    duration: ms("Durée du roulement", 380, 1200, 80),
    lag: ms("Retard entre les rangs", 35, 200),
  },
  presets: [
    { label: "Net", set: { duration: 220, lag: 0 } },
    { label: "Compteur mécanique", set: { duration: 620, lag: 110 } },
  ],
  render: () => <Counter />,
  vars: (v) => ({ "--digit-roll-duration": `${v.duration}ms`, "--digit-roll-lag": `${v.lag}ms` }),
});
