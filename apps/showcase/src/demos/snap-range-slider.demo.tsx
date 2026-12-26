import { useState } from "react";
import { SnapRangeSlider } from "@/interactions/snap-range-slider";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
/** Répartition des logements par prix : la règle montre où il y a du choix. */
const HOMES = [2, 5, 9, 14, 22, 31, 40, 46, 52, 55, 51, 47, 44, 38, 33, 29, 26, 21, 18, 16, 13, 12, 9, 8, 7, 5, 5, 4, 3, 3, 2, 2, 1, 1, 1, 1].map((n) => n / 55);
const euros = (v: number) => `${v} €`;
// #endregion

function Price({ profile, two }: { profile: boolean; two: boolean }) {
  const [value, setValue] = useState<number[]>(two ? [80, 200] : [160]);
  return (
    <SnapRangeSlider
      label={two ? "Prix par nuit" : "Budget par nuit"}
      min={20}
      max={400}
      step={2}
      value={two ? [value[0] ?? 20, value[1] ?? 400] : [value[0] ?? 160]}
      onChange={setValue}
      snaps={[100, 200, 300]}
      profile={profile ? HOMES : undefined}
      format={euros}
      className="w-96 max-w-full"
    />
  );
}

export default defineDemo({
  controls: {
    two: { kind: "toggle", label: "Deux bornes", value: true },
    profile: { kind: "toggle", label: "Montrer la répartition", value: true },
  },
  presets: [
    { label: "Fourchette", set: { two: true, profile: true } },
    { label: "Règle", set: { two: false, profile: false } },
  ],
  render: (v) => <Price key={String(v.two)} {...v} />,
  act: async (hand) => {
    await hand.slide(["input", 1], 300, 1100);
    await hand.wait(350);
    await hand.slide(["input", 0], 132, 700);
    await hand.wait(350);
    await hand.slide(["input", 1], 196, 1000);
    await hand.wait(500);
  },
  usage: ({ two, profile }) => ({
    hooks: `const [price, setPrice] = useState<${two ? "[number, number]" : "[number]"}>(${two ? "[80, 200]" : "[160]"});`,
    jsx: tag("SnapRangeSlider", [
      `label="${two ? "Prix" : "Budget"} par nuit"`,
      "min={20}",
      "max={400}",
      "step={2}",
      "value={price}",
      `onChange={(next) => setPrice(next as ${two ? "[number, number]" : "[number]"})}`,
      "snaps={[100, 200, 300]}",
      profile ? "profile={HOMES}" : "",
      "format={euros}",
      'className="w-96 max-w-full"',
    ]),
  }),
});
