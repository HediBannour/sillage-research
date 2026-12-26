import { UptimeStrip, type UptimeDay } from "@/charts/uptime-strip";
import { defineDemo } from "~/lib/demo";

// #region exemple
/** Quatre-vingt-dix jours, dont on n'écrit que ceux où il s'est passé quelque chose. */
const quarter = (events: Record<number, Omit<UptimeDay, "date">>): UptimeDay[] =>
  Array.from({ length: 90 }, (_, i) => ({ date: new Date(Date.UTC(2026, 8, 3 + i)).toISOString().slice(0, 10), ...events[i] }));

const SERVICES = [
  { label: "Boutique", state: "up" as const, days: quarter({ 22: { slow: 48, note: "Pages lentes pendant une vague de commandes." }, 61: { down: 4, note: "Redémarrage après une mise à jour." } }) },
  { label: "Paiements", state: "slow" as const, days: quarter({ 0: { unknown: true }, 1: { unknown: true }, 37: { down: 96, note: "La banque ne répondait plus. Les paniers ont été gardés." }, 38: { slow: 210 }, 74: { down: 11 }, 89: { slow: 35, note: "Certains paiements prennent plus d’une minute." } }) },
  { label: "Envoi des mails", state: "up" as const, days: quarter({ 12: { down: 7 }, 55: { slow: 25 } }) },
];
// #endregion

export default defineDemo({
  controls: {
    promise: { kind: "select", label: "Taux promis, en %", options: ["99", "99.9", "99.99"], value: "99.9" },
    span: { kind: "range", label: "Jours affichés", min: 30, max: 90, step: 30, value: 90 },
  },
  presets: [
    { label: "Promesse tenable", set: { promise: "99", span: 90 } },
    { label: "Trois neuf", set: { promise: "99.9", span: 90 } },
    { label: "Quatre neuf", set: { promise: "99.99", span: 90 } },
  ],
  draws: true,
  render: ({ promise, span }, mini) => (
    <div className={`grid w-full max-w-2xl ${mini ? "gap-5" : "gap-9"}`}>
      {SERVICES.slice(0, mini ? 2 : 3).map(({ days, ...service }) => (
        <UptimeStrip key={service.label} {...service} days={days.slice(-span)} target={Number(promise) / 100} />
      ))}
    </div>
  ),
  act: async (hand) => {
    const [shop, bank] = [["[role=slider]", 0], ["[role=slider]", 1]] as const;
    await hand.wait(1000);
    await hand.sweep(shop, [[0.04, 0.6], [0.25, 0.6]], 1100);
    await hand.wait(900);
    await hand.sweep(shop, [[0.25, 0.6], [0.683, 0.6]], 1000);
    await hand.wait(700);
    await hand.sweep(bank, [[0.6, 0.6], [0.417, 0.5]], 900);
    await hand.wait(1400);
  },
  usage: ({ promise, span }) => ({
    jsx: `<div className="grid w-full max-w-2xl gap-9">\n  {SERVICES.map(({ days, ...service }) => (\n    <UptimeStrip key={service.label} {...service} days={days${span === 90 ? "" : `.slice(-${span})`}} target={${Number(promise) / 100}} />\n  ))}\n</div>`,
  }),
});
