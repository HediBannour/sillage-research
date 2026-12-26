import { useState } from "react";
import { ThemeSwitcher, themeProps, type ThemeChoice, type ThemePreset } from "@/interactions/theme-switcher";
import { defineDemo } from "~/lib/demo";

// #region exemple
const PRESETS: ThemePreset[] = [
  { id: "sillage", label: "Sillage", vars: {} },
  {
    id: "ardoise",
    label: "Ardoise",
    vars: { "--sr-paper": "light-dark(#f4f6f8, #0b0f14)", "--sr-surface": "light-dark(#ebeff3, #10161d)", "--sr-card": "light-dark(#e2e8ee, #161e27)", "--sr-mark": "light-dark(#17435f, #a9d2ee)", "--sr-on-mark": "light-dark(#ffffff, #08131b)" },
  },
  {
    id: "encre",
    label: "Encre rouge",
    vars: { "--sr-paper": "light-dark(#fffdfa, #0c0908)", "--sr-surface": "light-dark(#f7f1ea, #130e0c)", "--sr-card": "light-dark(#efe7dd, #1b1412)", "--sr-mark": "light-dark(#a62a12, #ff9478)", "--sr-on-mark": "light-dark(#ffffff, #1d0803)" },
  },
];
const Preview = () => (
  <div className="grid content-center gap-4 p-7">
    <p className="text-sm text-(--sr-ink-2)">Réservation du 14 mars</p>
    <h3 className="text-xl font-medium tracking-tight">Deux places, le soir</h3>
    <p className="max-w-64 rounded-(--sr-radius-panel) bg-(--sr-card) p-4 text-sm">La salle ouvre une demi-heure avant. Le vestiaire est gratuit.</p>
    <div className="flex gap-2 text-sm font-medium">
      <button type="button" className="h-10 rounded-(--sr-radius-control) bg-(--sr-mark) px-4 text-(--sr-on-mark) hover:bg-(--sr-mark-hover)">Confirmer</button>
      <button type="button" className="h-10 rounded-(--sr-radius-control) border border-(--sr-edge) px-4 hover:bg-(--sr-lift)">Modifier</button>
    </div>
  </div>
);
// #endregion

function Desk({ start }: { start: string }) {
  const [theme, setTheme] = useState<ThemeChoice>({ preset: start, mode: "dark", radius: 8 });
  const { style, ...mode } = themeProps(theme, PRESETS);
  return (
    <div className="grid w-[42rem] max-w-full overflow-hidden rounded-panel border border-rule sm:grid-cols-[18rem_minmax(0,1fr)]">
      <ThemeSwitcher presets={PRESETS} value={theme} onChange={setTheme} className="border-e border-rule bg-surface p-5" />
      <div {...mode} style={style} className="grid bg-paper text-ink transition-colors duration-(--sr-dur-base)">
        <Preview />
      </div>
    </div>
  );
}

export default defineDemo({
  controls: { start: { kind: "select", label: "Thème de départ", options: ["sillage", "ardoise", "encre"], value: "sillage" } },
  render: ({ start }) => <Desk key={start} start={start} />,
  act: async (hand) => {
    const choice = (rank: number) => ["[data-group] label", rank] as const;
    await hand.press(choice(1));
    await hand.wait(800);
    await hand.press(choice(2));
    await hand.wait(700);
    await hand.slide("input[type=range]", 20, 800);
    await hand.wait(400);
    // En clair, puis retour au bleu.
    await hand.press(choice(4));
    await hand.wait(1200);
    await hand.press(choice(1));
    await hand.wait(900);
  },
  usage: ({ start }) => ({
    hooks: `const [theme, setTheme] = useState<ThemeChoice>({ preset: "${start}", mode: "dark", radius: 8 });`,
    jsx: `<div className="grid w-[42rem] max-w-full sm:grid-cols-[18rem_minmax(0,1fr)]">\n  <ThemeSwitcher presets={PRESETS} value={theme} onChange={setTheme} className="p-5" />\n  <div {...themeProps(theme, PRESETS)} className="bg-(--sr-paper) text-(--sr-ink)">\n    <Preview />\n  </div>\n</div>`,
  }),
});
