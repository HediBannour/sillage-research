import { useState } from "react";
import { RollingNumber } from "@/effects/rolling-number";
import { NumberStepper } from "@/interactions/number-stepper";
import { defineDemo, ms, tag } from "~/lib/demo";

// #region exemple
const PRICE = 38.5;
const EUROS = { style: "currency", currency: "EUR" } as const;
// #endregion

function Basket({ start, duration, mini = false }: { start: number; duration: number; mini?: boolean }) {
  const [seats, setSeats] = useState(start);
  return (
    <div className="grid justify-items-center gap-6">
      <RollingNumber value={seats * PRICE} format={EUROS} duration={duration} className={`font-medium ${mini ? "text-[3.9rem]" : "text-5xl"}`} />
      <NumberStepper label="Places de concert" value={seats} onChange={setSeats} min={1} max={400} />
    </div>
  );
}

export default defineDemo({
  controls: {
    start: { kind: "range", label: "Places au départ", min: 1, max: 60, step: 1, value: 2 },
    duration: ms("Durée du roulement", 560, 1600, 200),
  },
  act: async (hand) => {
    for (let times = 0; times < 3; times++) {
      await hand.press(["button", 1]);
      await hand.wait(420);
    }
    await hand.wait(500);
    // Maintenu, le bouton accélère, et le nombre file.
    await hand.press(["button", 1], undefined, 2300);
    await hand.wait(1100);
    await hand.press(["button", 0], undefined, 900);
    await hand.wait(1000);
  },
  render: ({ start, duration }, mini) => <Basket key={start} start={start} duration={duration} mini={mini} />,
  usage: ({ start, duration }) => ({
    hooks: `const [seats, setSeats] = useState(${start});`,
    jsx: tag("button", ['type="button"', "onClick={() => setSeats((n) => n + 1)}", 'className="text-5xl font-medium"'], tag("RollingNumber", ["value={seats * PRICE}", "format={EUROS}", duration === 560 ? "" : `duration={${duration}}`])),
  }),
});
