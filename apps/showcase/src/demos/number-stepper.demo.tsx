import { useState } from "react";
import { NumberStepper } from "@/interactions/number-stepper";
import { defineDemo, prop, tag } from "~/lib/demo";

function Order({ step, sound }: { step: number; sound: boolean }) {
  const [copies, setCopies] = useState(120);
  const [guests, setGuests] = useState(2);
  return (
    <div className="grid w-[22rem] max-w-full divide-y divide-rule">
      <NumberStepper label="Exemplaires" value={copies} onChange={setCopies} min={0} max={500} step={step} sound={sound} className="py-4" />
      <NumberStepper label="Voyageurs" value={guests} onChange={setGuests} min={1} max={6} sound={sound} className="py-4" />
    </div>
  );
}

export default defineDemo({
  controls: {
    step: { kind: "range", label: "Pas", min: 1, max: 50, step: 1, value: 10 },
    sound: { kind: "toggle", label: "Son", value: false },
  },
  render: ({ step, sound }) => <Order key={step} step={step} sound={sound} />,
  act: async (hand) => {
    for (let i = 0; i < 4; i++) await hand.press(["button", 1]);
    await hand.wait(300);
    await hand.press(["button", 3]);
    await hand.press(["button", 3]);
    await hand.wait(300);
    await hand.press(["button", 0]);
    await hand.press(["button", 0]);
    await hand.wait(500);
  },
  usage: ({ step, sound }) => ({
    hooks: "const [copies, setCopies] = useState(120);",
    jsx: tag("NumberStepper", ['label="Exemplaires"', "value={copies}", "onChange={setCopies}", "max={500}", prop("step", step, 1), prop("sound", sound, false), 'className="w-[22rem] max-w-full"']),
  }),
});
