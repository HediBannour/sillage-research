import { ExpandingPanels, type ExpandingPanel } from "@/sections/expanding-panels";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
/** Le même paysage à cinq heures du jour : seules les couleurs changent, du plus loin au plus près. */
const Ridge = ({ sky, sun, at, tones }: { sky: [string, string]; sun: string; at: [number, number]; tones: [string, string, string, string] }) => {
  const id = `sky${sky[0].slice(1)}`;
  const line = (base: number, size: number, seed: number) => `M0 400V${Array.from({ length: 41 }, (_, i) => `${(base - size * (0.5 * Math.sin(i * 0.31 + seed) + 0.3 * Math.sin(i * 0.83 + seed * 2.3) + 0.2 * Math.sin(i * 1.9 + seed * 1.3))).toFixed(1)}${i < 40 ? `L${(i + 1) * 15} ` : ""}`).join("")}V400Z`;
  return (
    <svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" className="size-full">
      <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor={sky[0]} /><stop offset="0.8" stopColor={sky[1]} /></linearGradient></defs>
      <path d="M0 0h600v400H0z" fill={`url(#${id})`} />
      <circle cx={at[0]} cy={at[1]} r="24" fill={sun} />
      {([[190, 60, 1], [240, 54, 3.4], [292, 46, 5.2], [344, 38, 7.7]] as const).map(([base, size, seed], i) => <path key={seed} d={line(base, size, seed)} fill={tones[i]} />)}
    </svg>
  );
};
const HOURS: ExpandingPanel[] = [
  { id: "dawn", title: "Avant l’aube", text: "Le froid descend dans la vallée. On marche sans lampe, les yeux s’habituent.", scene: <Ridge sky={["#0b1424", "#3a4a63"]} sun="#c9d6e8" at={[420, 70]} tones={["#33445e", "#24334a", "#172334", "#0c1420"]} /> },
  { id: "morning", title: "Premier soleil", text: "Il touche les sommets d’abord. En bas, il reste une heure d’ombre.", scene: <Ridge sky={["#3b4f78", "#f0b48a"]} sun="#ffe9c9" at={[200, 176]} tones={["#b97b6b", "#7a5464", "#45384f", "#201d30"]} /> },
  { id: "noon", title: "Midi", text: "Plus d’ombre, plus de relief. C’est l’heure où tout paraît plat, et plus proche.", scene: <Ridge sky={["#4d86b8", "#cfe3ee"]} sun="#ffffff" at={[300, 60]} tones={["#9dbccd", "#6f98ab", "#466f7e", "#234650"]} /> },
  { id: "evening", title: "Fin de journée", text: "La lumière rase, et chaque pli se dessine. C’est le moment de regarder la carte.", scene: <Ridge sky={["#2b1f3a", "#f07a3c"]} sun="#ffd9a0" at={[440, 190]} tones={["#b14d3a", "#7a3238", "#45202f", "#1d0f1c"]} /> },
  { id: "night", title: "La nuit", text: "Les crêtes se comptent encore, par ce qu’elles cachent d’étoiles.", scene: <Ridge sky={["#05060c", "#1a2036"]} sun="#e8e4d8" at={[140, 80]} tones={["#1b2236", "#141a2b", "#0d111e", "#07090f"]} /> },
];
// #endregion

export default defineDemo({
  fill: true,
  controls: { weight: { kind: "range", label: "Largeur du panneau ouvert", min: 2, max: 9, step: 0.5, value: 5 } },
  act: async (hand) => {
    for (const rank of [1, 3, 4, 2, 0]) {
      await hand.over(["[role=group] > div > button", rank], [0.5, 0.45]);
      await hand.wait(1250);
    }
  },
  render: ({ weight }, mini) => (
    <div className={`flex w-full ${mini ? "p-3" : "p-6 sm:p-10"}`}>
      <ExpandingPanels label="Cinq heures de la même crête" panels={HOURS} defaultValue="morning" weight={weight} className="h-auto min-h-72 w-full" />
    </div>
  ),
  usage: ({ weight }) => ({ jsx: tag("ExpandingPanels", ['label="Cinq heures de la même crête"', "panels={HOURS}", 'defaultValue="morning"', prop("weight", weight, 5), 'className="w-full"']) }),
});
