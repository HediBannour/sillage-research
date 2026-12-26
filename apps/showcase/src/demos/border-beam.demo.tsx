import { BorderBeam } from "@/effects/border-beam";
import { defineDemo, prop, tag } from "~/lib/demo";

const says = (active: boolean, travel: string, value: number) =>
  !active ? "En pause" : travel === "mesure" ? `${Math.round(value * 38)} tables vérifiées sur 38` : "Vérifie les verrous sur la table invoices";

export default defineDemo({
  controls: {
    active: { kind: "toggle", label: "Actif", value: true },
    travel: { kind: "select", label: "Trajet", options: ["tourne", "mesure"], value: "tourne" },
    value: { kind: "range", label: "Avancement", min: 0, max: 1, step: 0.01, value: 0.62 },
    speed: { kind: "range", label: "Vitesse", min: 60, max: 600, step: 10, value: 260, unit: "px/s" },
    length: { kind: "range", label: "Traînée", min: 40, max: 400, step: 10, value: 220, unit: "px" },
    thickness: { kind: "range", label: "Épaisseur", min: 1, max: 4, step: 0.5, value: 1.5, unit: "px" },
    tone: { kind: "select", label: "Couleur", options: ["amber", "ember", "ice", "ink", "good", "warn", "bad"], value: "amber" },
  },
  presets: [
    { label: "Durée inconnue", set: { active: true, travel: "tourne", tone: "amber" } },
    { label: "Avancement connu", set: { active: true, travel: "mesure", tone: "ice" } },
    { label: "Alerte", set: { active: true, travel: "tourne", tone: "bad" } },
    { label: "En pause", set: { active: false } },
  ],
  render: ({ active, travel, value, speed, length, thickness, tone }) => (
    <section className="relative w-full max-w-lg rounded-panel border border-rule bg-surface p-8">
      <p className="text-xl font-medium tracking-tight text-ink">Relecture de la migration 0042</p>
      <p className="mt-2 text-sm text-ink-2">{says(active, travel, value)}</p>
      <BorderBeam active={active} value={travel === "mesure" ? value : undefined} speed={speed} length={length} thickness={thickness} tone={tone} />
    </section>
  ),
  usage: ({ active, travel, value, speed, length, thickness, tone }) => ({
    jsx: tag(
      "section",
      ['className="relative w-full max-w-lg rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-surface) p-8"'],
      [
        '<p className="text-xl font-medium tracking-tight">Relecture de la migration 0042</p>',
        `<p className="mt-2 text-sm text-(--sr-ink-2)">${says(active, travel, value)}</p>`,
        tag("BorderBeam", [
          prop("active", active, true),
          ...(travel === "mesure" ? [prop("value", value)] : [prop("speed", speed, 170), prop("length", length, 150)]),
          prop("thickness", thickness, 1.5),
          prop("tone", tone, "amber"),
        ]),
      ].join("\n"),
    ),
  }),
});
