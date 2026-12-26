import { useState } from "react";
import { ReliefGlobe, type GlobePoint } from "@/effects/relief-globe";
import { BorderBeam } from "@/effects/border-beam";
import { BotAvatars, type BotMood } from "@/effects/bot-avatars";
import { BrushedMetal } from "@/effects/brushed-metal";
import { LiquidGooey } from "@/effects/liquid-gooey";
import { MosaicReveal } from "@/effects/mosaic-reveal";
import { SignalGrid } from "@/effects/signal-grid";
import { ThinkingOrb, type OrbState } from "@/effects/thinking-orb";
import { WaveTransition } from "@/effects/wave-transition";
import { VoiceGlow } from "@/effects/voice-glow";
import { VoiceSonar, type VoiceState } from "@/effects/voice-sonar";
import { fakeVoice } from "~/lib/speech";
import { endless, useBeat } from "~/vignettes/beat";
import { Acted } from "~/vignettes/hand";

interface Vignette {
  play: boolean;
}

const STATES: OrbState[] = ["listening", "thinking", "responding", "done"];
const SAYS = { listening: "Vous écoute", thinking: "Lit 14 fichiers", responding: "Rédige la réponse", done: "3 corrections proposées" };
export function Orb({ play }: Vignette) {
  const step = useBeat(play, [2400, 3600, 3000, 2000], 1);
  return <ThinkingOrb state={STATES[step] ?? "thinking"} size={208} showLabel labels={SAYS} className="flex-col" />;
}

const TURNS: VoiceState[] = ["listening", "thinking", "speaking"];
const read = () => fakeVoice();
export function Sonar({ play }: Vignette) {
  const step = useBeat(play, [3800, 1900, 4200], 2);
  return <VoiceSonar state={TURNS[step] ?? "speaking"} size={210} level={read} showLabel labels={{ listening: "Vous écoute", thinking: "Cherche la commande", speaking: "Répond" }} />;
}

function Transfer() {
  const [sent, setSent] = useState(false);
  return (
    <WaveTransition view={sent ? "receipt" : "transfer"} duration={1700} className="size-full">
      {sent ? (
        <div className="flex h-full flex-col justify-between bg-good-wash p-8 text-ink">
          <div>
            <p className="text-sm">Virement envoyé</p>
            <p className="mt-1 text-3xl font-medium">1 240,00 €</p>
          </div>
          <button type="button" onClick={() => setSent(false)} className="press min-h-10 self-start rounded-control border border-edge px-4 text-sm font-medium">Faire un autre virement</button>
        </div>
      ) : (
        <div className="flex h-full flex-col justify-between bg-surface p-8 text-ink">
          <div>
            <p className="text-sm text-ink-2">À l’Atelier du Quai, facture 2026-118</p>
            <p className="mt-1 text-3xl font-medium">1 240,00 €</p>
          </div>
          <button type="button" onClick={() => setSent(true)} className="press min-h-10 self-end rounded-control bg-mark px-4 text-sm font-medium text-on-mark">Envoyer le virement</button>
        </div>
      )}
    </WaveTransition>
  );
}
const SEND = endless(async (hand) => {
  await hand.press("button");
  await hand.wait(2500);
  // Pendant le passage, les deux vues sont là : la nouvelle est la dernière.
  await hand.press(["button", -1]);
  await hand.wait(1500);
}, 700);
export const Wave = ({ play }: Vignette) => <Acted play={play} act={SEND}><Transfer /></Acted>;

const PLATES = ["caldeira", "massif", "banquise"] as const;
const ORDERS = ["luma", "center", "sweep"] as const;
export function Mosaic({ play }: Vignette) {
  const step = useBeat(play, [3000, 3000, 3000]);
  return <MosaicReveal src={`/plates/${PLATES[step] ?? "caldeira"}.webp`} alt="" order={ORDERS[step] ?? "luma"} duration={1600} className="size-full" />;
}

const CALM = [212, 208, 219, 214, 221, 209, 216, 240, 391, 522, 610, 588, 432, 301, 244, 226, 218, 213, 207, 215];
const LATER = [214, 221, 380, 545, 498, 330, 236, 218, 213, 207, 215, 210, 260, 420, 505, 340, 236, 214, 211, 206];
const RANGE: readonly [number, number] = [200, 620];
const READ = endless((hand) => hand.trace("> *", [[0.08, 0.7], [0.3, 0.4], [0.52, 0.6], [0.76, 0.34], [0.92, 0.66], [0.5, 0.5]], 5200));
export function Signal({ play }: Vignette) {
  const step = useBeat(play, [4200, 4200]);
  return (
    <Acted play={play} act={READ}>
      <div className="relative size-full">
        <SignalGrid values={step === 0 ? CALM : LATER} domain={RANGE} cell={17} reach={120} />
      </div>
    </Acted>
  );
}

const TABLES = 38;
/** D'abord il tourne : on ne sait pas combien de temps. Puis il mesure, table après table. Puis c'est fini. */
const WORK = [3200, ...Array.from({ length: TABLES }, () => 90), 2200];
export function Beam({ play }: Vignette) {
  const step = useBeat(play, WORK);
  const finished = step >= TABLES;
  return (
    <section className="relative w-[20rem] shrink-0 rounded-panel border border-rule bg-surface p-7">
      <p className="text-xl font-medium">Migration 0042</p>
      <p className="mt-14 text-sm text-ink-2 tabular-nums">{step === 0 ? "Vérifie les verrous sur invoices" : finished ? `${TABLES} tables vérifiées, aucun verrou` : `${step} tables vérifiées sur ${TABLES}`}</p>
      <BorderBeam speed={340} length={260} thickness={2.5} tone={step === 0 ? "amber" : finished ? "good" : "ice"} value={step === 0 ? undefined : step / TABLES} />
    </section>
  );
}

const CITIES: GlobePoint[] = [
  { id: "lyon", label: "Lyon", lat: 38, lon: 12 },
  { id: "workshop", label: "Atelier", lat: 4, lon: 48 },
  { id: "warehouse", label: "Entrepôt", lat: -24, lon: 8 },
  { id: "port", label: "Port", lat: 22, lon: 104 },
  { id: "north", label: "Agence nord", lat: 44, lon: -92 },
  { id: "south", label: "Agence sud", lat: -18, lon: -140 },
];
// On le lance d'un geste, il continue sur son élan.
const SPIN = endless(async (hand) => {
  await hand.drag("[role=group]", [0.7, 0.24], { from: [0.34, 0.2], ms: 620 });
  await hand.wait(2200);
  await hand.drag("[role=group]", [0.32, 0.16], { from: [0.68, 0.26], ms: 620 });
  await hand.wait(1600);
});
export function Globe({ play }: Vignette) {
  return <Acted play={play} act={SPIN}><ReliefGlobe points={CITIES} label="Sites" spin={play ? 9 : 0} seed={23} className="mt-8 size-[46rem] shrink-0" /></Acted>;
}

const STIR = endless(async (hand) => {
  await hand.trace("> *", [[0.2, 0.3], [0.44, 0.52], [0.78, 0.3], [0.7, 0.74], [0.3, 0.72], [0.5, 0.42]], 5200);
  await hand.press("> *", [0.5, 0.5], 200);
  await hand.wait(1100);
});
export function Lava({ play }: Vignette) {
  return <Acted play={play} act={STIR}><LiquidGooey flow={play ? 1.2 : 0} className="size-full" /></Acted>;
}

export function Glow({ play }: Vignette) {
  return <VoiceGlow simulate={play} className="size-full" />;
}

const METALS = ["steel", "brass", "blued"] as const;
// La main tient la lampe : elle fait le tour de la pièce.
const TURN = endless((hand) => hand.trace("> *", [[0.5, 0.1], [0.86, 0.32], [0.84, 0.72], [0.5, 0.9], [0.14, 0.7], [0.16, 0.3], [0.5, 0.12], [0.84, 0.36], [0.5, 0.5]], 6600), 600);
export function Metal({ play }: Vignette) {
  const tone = METALS[useBeat(play, [3600, 3600, 3600])] ?? "steel";
  return <Acted play={play} act={TURN}><BrushedMetal tone={tone} polish={0.6} className="size-64 shrink-0 rounded-full" /></Acted>;
}

const CREW: readonly { name: string; moods: readonly BotMood[] }[] = [
  { name: "Facturation", moods: ["thinking", "speaking", "glad"] },
  { name: "Relances", moods: ["calm", "listening", "calm"] },
  { name: "Migration", moods: ["speaking", "puzzled", "thinking"] },
];
// Ils suivent la main du regard. L'un d'eux, touché, sourit.
const GREET = endless(async (hand) => {
  await hand.trace("ul", [[0.06, 0.2], [0.5, 0.06], [0.94, 0.3], [0.8, 0.94], [0.3, 0.9], [0.1, 0.6]], 4600);
  await hand.press(["li", 1]);
  await hand.wait(1300);
});
export function Bots({ play }: Vignette) {
  const step = useBeat(play, [2200, 2200, 2200]);
  return (
    <Acted play={play} act={GREET}>
      <BotAvatars bots={CREW.map(({ name, moods }) => ({ id: name, name, mood: moods[step] }))} size={92} showNames className="flex-nowrap" />
    </Acted>
  );
}
