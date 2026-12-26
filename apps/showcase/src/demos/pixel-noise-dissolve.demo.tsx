import { useState } from "react";
import { PixelNoiseDissolve } from "@/effects/pixel-noise-dissolve";
import { defineDemo, prop, tag } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

// #region exemple
const VERSIONS = {
  draft: { title: "Bonjour, votre commande a un problème.", note: "Brouillon de l’agent, 9 h 12" },
  final: { title: "Votre commande part demain, avec deux jours de retard.", note: "Relu par Inès, 9 h 20" },
};
type Version = keyof typeof VERSIONS;
// #endregion

function Letter(options: { grain: number; duration: number; cluster: number }) {
  const [version, setVersion] = useState<Version>("draft");
  return (
    <div className="grid w-96 max-w-full gap-4">
      <PixelNoiseDissolve state={version} {...options}>
        <article className={`grid min-h-44 content-between gap-6 rounded-panel border border-rule p-5 ${version === "final" ? "bg-ink text-paper" : "bg-card"}`}>
          <p className="text-2xl leading-tight font-medium tracking-tight text-balance">{VERSIONS[version].title}</p>
          <p className="text-sm opacity-70">{VERSIONS[version].note}</p>
        </article>
      </PixelNoiseDissolve>
      <button type="button" onClick={() => setVersion(version === "final" ? "draft" : "final")} className="h-10 justify-self-start rounded-control border border-rule-strong px-4 text-sm font-medium hover:bg-lift">
        {version === "final" ? "Revoir le brouillon" : "Voir la version finale"}
      </button>
    </div>
  );
}

export default defineDemo({
  controls: {
    grain: { kind: "range", label: "Grain", min: 2, max: 20, step: 1, value: 6, unit: "px" },
    duration: { kind: "range", label: "Durée", min: 200, max: 1600, step: 20, value: 620, unit: "ms" },
    cluster: { kind: "range", label: "Regroupement", min: 0, max: 1, step: 0.05, value: 0.5 },
  },
  presets: [
    { label: "Sable", set: { grain: 3, cluster: 0, duration: 700 } },
    { label: "Nuages", set: { grain: 6, cluster: 0.9, duration: 800 } },
    { label: "Gros pixels", set: { grain: 16, cluster: 0.4, duration: 520 } },
  ],
  act: endless(async (hand) => {
    await hand.press("button");
    await hand.wait(2000);
    await hand.press("button");
    await hand.wait(900);
  }),
  render: (v, mini) => <Letter {...v} duration={mini ? 900 : v.duration} />,
  usage: ({ grain, duration, cluster }) => ({
    hooks: 'const [version, setVersion] = useState<Version>("draft");',
    jsx: `<div className="grid w-96 gap-4">\n${tag(
      "PixelNoiseDissolve",
      ["state={version}", prop("grain", grain, 6), prop("duration", duration, 620), prop("cluster", cluster, 0.5)],
      '<article className="min-h-44 rounded-panel border border-rule bg-card p-5">\n  <p className="text-2xl font-medium">{VERSIONS[version].title}</p>\n  <p className="mt-6 text-sm">{VERSIONS[version].note}</p>\n</article>',
    ).replace(/^/gm, "  ")}\n  <button type="button" onClick={() => setVersion(version === "final" ? "draft" : "final")}>\n    Changer de version\n  </button>\n</div>`,
  }),
});
