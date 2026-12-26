import { useState } from "react";
import { FluidSegmentedControl } from "@/interactions/fluid-segmented-control";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const OPTIONS = [
  { value: "all", label: "Toutes" },
  { value: "review", label: "À relire" },
  { value: "waiting", label: "En attente du client" },
  { value: "done", label: "Closes" },
] as const;
// #endregion
const COUNT = { all: "148 demandes", review: "12 demandes à relire", waiting: "31 demandes en attente", done: "105 demandes closes" };

function Filter({ size, disabled }: { size: "md" | "sm"; disabled: boolean }) {
  const [value, setValue] = useState<(typeof OPTIONS)[number]["value"]>("review");
  const options = OPTIONS.map((o) => ({ ...o, disabled: disabled && o.value === "waiting" }));
  return (
    <div className="flex max-w-full flex-col items-center gap-4">
      <FluidSegmentedControl label="Filtrer les demandes" options={options} value={value} onChange={setValue} size={size} />
      <p aria-live="polite" className="text-sm text-ink-2"><bdi>{COUNT[value]}</bdi></p>
    </div>
  );
}

export default defineDemo({
  controls: {
    size: { kind: "select", label: "Hauteur", options: ["md", "sm"], value: "md" },
    disabled: { kind: "toggle", label: "Une option désactivée", value: false },
  },
  presets: [
    { label: "Normale", set: { size: "md", disabled: false } },
    { label: "Compacte", set: { size: "sm", disabled: false } },
    { label: "Une option fermée", set: { size: "md", disabled: true } },
  ],
  render: ({ size, disabled }) => <Filter size={size} disabled={disabled} />,
  usage: ({ size, disabled }) => ({
    hooks: 'const [value, setValue] = useState<(typeof OPTIONS)[number]["value"]>("review");',
    jsx: tag("FluidSegmentedControl", [
      'label="Filtrer les demandes"',
      disabled ? 'options={OPTIONS.map((o) => ({ ...o, disabled: o.value === "waiting" }))}' : "options={OPTIONS}",
      "value={value}",
      "onChange={setValue}",
      prop("size", size, "md"),
    ]),
  }),
});
