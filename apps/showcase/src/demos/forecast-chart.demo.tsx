import { ForecastChart } from "@/charts/forecast-chart";
import { defineDemo } from "~/lib/demo";

// #region exemple
// Données d'exemple. Les bornes s'écartent comme la racine du temps qui passe.
const MEASURED = [31, 29, 33, 36, 34, 39, 42, 41, 45, 47].map((v, i) => ({ label: ["mars", "avril", "mai", "juin", "juillet", "août", "sept.", "oct.", "nov.", "déc."][i] ?? "", value: v * 1000 }));
const forecast = (doubt: number) => [
  ...MEASURED,
  ...["janv.", "févr.", "mars", "avril", "mai", "juin"].map((label, i) => {
    const value = 47000 + (i + 1) * 2300;
    const spread = Math.sqrt(i + 1) * doubt * 1000;
    return { label, value, low: value - spread, high: value + spread };
  }),
];
// #endregion

export default defineDemo({
  controls: {
    doubt: { kind: "range", label: "Incertitude", min: 1, max: 8, step: 0.5, value: 3 },
    target: { kind: "toggle", label: "Seuil", value: true },
  },
  draws: true,
  render: ({ doubt, target }, mini) => <ForecastChart title="Trésorerie en fin de mois" data={forecast(doubt)} target={target ? { value: 55000, label: "Presse neuve" } : undefined} format={(v) => `${Math.round(v / 1000)} k€`} height={mini ? 170 : undefined} note={mini ? undefined : "Données d’exemple, bornes à 80 %."} className="w-[46rem] max-w-full" />,
  act: async (hand) => {
    await hand.wait(1000);
    await hand.sweep("[role=slider]", [[0.06, 0.7], [0.6, 0.5], [0.99, 0.35]], 1900);
    await hand.wait(1100);
  },
  usage: ({ doubt, target }) => ({ jsx: `<ForecastChart\n  title="Trésorerie en fin de mois"\n  data={forecast(${doubt})}${target ? '\n  target={{ value: 55000, label: "Presse neuve" }}' : ""}\n  format={(v) => \`\${Math.round(v / 1000)} k€\`}\n  className="w-[46rem] max-w-full"\n/>` }),
});
