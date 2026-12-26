import { ScreenShowcase } from "@/sections/screen-showcase";
import { defineDemo, prop, tag } from "~/lib/demo";
import { Port, scrolling } from "~/ui/port";

// #region exemple
/** Le site montré : les marées d'un port. La même page sert à l'ordinateur et au téléphone. */
const Tides = () => {
  const curve = Array.from({ length: 49 }, (_, i) => `${i ? "L" : "M"}${i * 16.7} ${(92 - Math.cos((i / 48) * Math.PI * 4 + 0.6) * 62).toFixed(1)}`).join("");
  return (
    <div className="bg-[#0b2a33] text-[#eef4ec] [container-type:inline-size]">
      <div className="px-[6cqw] pt-[7cqw] pb-[5cqw]">
        <p className="text-[clamp(0.8rem,2cqw,1.1rem)] text-[#9fc9c4]">Port-Mouette, aujourd’hui</p>
        <p className="mt-[1.5cqw] text-[clamp(2rem,11cqw,7rem)] leading-[0.92] font-medium tracking-tighter">Pleine mer à 17 h 42</p>
      </div>
      <svg viewBox="0 0 800 200" className="block w-full" fill="none"><path d={`${curve}V200H0z`} fill="#1d6470" /><path d={curve} stroke="#ffd58a" strokeWidth="3" /><circle cx="560" cy="36" r="8" fill="#ffd58a" /></svg>
      <div className="grid gap-[4cqw] bg-[#1d6470] px-[6cqw] pt-[2cqw] pb-[7cqw] @2xl:grid-cols-3">
        {[["05:18", "Pleine mer, 4,60 m"], ["11:31", "Basse mer, 1,20 m"], ["17:42", "Pleine mer, 4,75 m"]].map(([hour, text]) => <p key={hour} className="border-t border-white/30 pt-3"><b className="block text-2xl font-medium">{hour}</b><span className="text-sm text-[#cfe6df]">{text}</span></p>)}
      </div>
      <div className="grid gap-[5cqw] bg-[#f1ead9] px-[6cqw] py-[8cqw] text-[#0b2a33] @2xl:grid-cols-2">
        <p className="text-[clamp(1.5rem,5cqw,3.2rem)] leading-none font-medium tracking-tight">Deux heures avant, le chenal est encore vide.</p>
        <svg viewBox="0 0 320 180" className="w-full" fill="none"><path d="M0 130h320v50H0z" fill="#1d6470" /><path d="m70 112 24 28h130l34-28z" fill="#d9482b" /><path d="M160 108V20l66 76h-66M150 108V44l-46 52h46" fill="#fff" stroke="#0b2a33" strokeWidth="3" strokeLinejoin="round" /></svg>
      </div>
      <p className="bg-[#0b2a33] px-[6cqw] py-[5cqw] text-sm text-[#9fc9c4]">Horaires d’exemple. Ne pas s’en servir pour naviguer.</p>
    </div>
  );
};
// #endregion

export default defineDemo({
  fill: true,
  controls: {
    recline: { kind: "range", label: "Couchage", min: 0, max: 75, step: 1, value: 48, unit: "°" },
    length: { kind: "range", label: "Longueur", min: 1, max: 4, step: 0.25, value: 2 },
  },
  act: scrolling([[0.34, 1900, 300], [1, 3400, 1100]]),
  render: ({ recline, length }, mini, live) => (
    <Port label="Section à faire défiler" mini={mini} live={live} at={0.42}>
      <div className="grid h-[55cqh] min-h-40 place-items-end justify-center p-8 text-center text-2xl font-medium tracking-tight"><p>L’heure de la marée, avant tout le reste.</p></div>
      <ScreenShowcase alt="Le site des marées&nbsp;: l’heure de la pleine mer en grand, puis la courbe du jour" address="marees.example" page={<Tides />} phone={<Tides />} recline={recline} length={length} />
    </Port>
  ),
  usage: ({ recline, length }) => ({ jsx: tag("ScreenShowcase", ['alt="Le site des marées : l’heure de la pleine mer en grand, puis la courbe du jour"', 'address="marees.example"', "page={<Tides />}", "phone={<Tides />}", prop("recline", recline, 48), prop("length", length, 2)]) }),
});
