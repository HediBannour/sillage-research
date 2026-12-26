import { useState } from "react";
import { VoiceComposer } from "@/agent-ui/voice-composer";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const PHRASE = "Prépare le devis pour la reliure de douze volumes, avec la livraison le quatorze mars, et mets l’atelier en copie.";
// #endregion

function Desk({ simulated, auto, said = [] }: { simulated: boolean; auto: boolean; said?: string[] }) {
  const [sent, setSent] = useState(said);
  return (
    <div className="grid w-[38rem] max-w-full gap-3">
      <ul className="grid justify-items-end gap-2 empty:hidden">
        {sent.map((text, i) => (
          <li key={i} className="max-w-md rounded-panel bg-lift px-4 py-2.5 transition-[opacity,translate] duration-(--sr-dur-base) ease-enter starting:translate-y-(--sr-shift-2) starting:opacity-0">{text}</li>
        ))}
      </ul>
      <VoiceComposer simulate={simulated ? PHRASE : undefined} autoSimulate={auto} onSend={({ text, audio }) => setSent([...sent.slice(-2), text || `Message vocal, ${Math.max(1, Math.round((audio?.size ?? 0) / 1024))} ko`])} />
      {!simulated && <p className="text-sm text-ink-2">Le son reste dans cette page. Aucune transcription n’est branchée ici, l’enregistrement est donc joint tel quel.</p>}
    </div>
  );
}

export default defineDemo({
  controls: { voice: { kind: "select", label: "Voix", options: ["simulée", "mon micro"], value: "simulée" } },
  presets: [
    { label: "Voix simulée", set: { voice: "simulée" } },
    { label: "Mon micro", set: { voice: "mon micro" } },
  ],
  // Dans une carte immobile, ce qui a été dicté est déjà parti.
  render: ({ voice }, mini, live) => <Desk key={voice} simulated={voice === "simulée"} auto={!mini && voice === "simulée"} said={mini && !live ? [PHRASE] : undefined} />,
  act: async (hand) => {
    await hand.wait(500);
    await hand.press(["button", 0]);
    await hand.wait(6300);
    await hand.press(["button", 1]);
    await hand.wait(1100);
    await hand.press("button[type=submit]");
    await hand.wait(2000);
  },
  usage: ({ voice }) => {
    const simulated = voice === "simulée";
    return { jsx: tag("VoiceComposer", [simulated ? "simulate={PHRASE}" : "", prop("autoSimulate", simulated, false), "onSend={(message) => console.log(message)}", 'className="w-[38rem] max-w-full"']) };
  },
});
