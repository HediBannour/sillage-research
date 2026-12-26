import { useEffect, useState } from "react";
import { VoiceGlow, type GlowTone } from "@/effects/voice-glow";
import { defineDemo, prop, tag } from "~/lib/demo";
import { Button } from "~/ui/button";

interface Settings {
  simulate: boolean;
  tone: GlowTone;
  gain: number;
  bow: number;
}

function Dictation({ simulate, tone, gain, bow }: Settings) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [refused, setRefused] = useState(false);
  useEffect(() => () => stream?.getTracks().forEach((t) => t.stop()), [stream]);
  const toggle = async () => {
    if (stream) return setStream(null);
    setRefused(false);
    try {
      setStream(await navigator.mediaDevices.getUserMedia({ audio: true }));
    } catch {
      setRefused(true);
    }
  };
  const says = refused ? "Micro refusé par le navigateur." : stream ? "Lu ici, jamais enregistré ni envoyé." : simulate ? "Voix simulée." : "Le filament est froid.";
  return (
    <VoiceGlow stream={stream} simulate={simulate} tone={tone} gain={gain} bow={bow} className="min-h-80 w-full flex-1">
      <div className="absolute inset-x-0 bottom-14 flex flex-col items-center gap-2 text-center">
        <Button onClick={() => void toggle()}>{stream ? "Couper le micro" : "Parler avec mon micro"}</Button>
        <p role="status" className="text-xs text-ink-2">{says}</p>
      </div>
    </VoiceGlow>
  );
}

export default defineDemo({
  fill: true,
  controls: {
    simulate: { kind: "toggle", label: "Voix simulée", value: true },
    tone: { kind: "select", label: "Lumière", options: ["ember", "ice"], value: "ember" },
    gain: { kind: "range", label: "Sensibilité", min: 0.2, max: 2.5, step: 0.1, value: 1 },
    bow: { kind: "range", label: "Cambrure", min: 0, max: 1, step: 0.05, value: 0.35 },
  },
  presets: [
    { label: "Braise", set: { simulate: true, tone: "ember", gain: 1, bow: 0.35 } },
    { label: "Écoute", set: { simulate: true, tone: "ice", gain: 0.8, bow: 0 } },
    { label: "Arche", set: { simulate: true, tone: "ember", gain: 1.6, bow: 1 } },
    { label: "Silence", set: { simulate: false } },
  ],
  render: (values, mini) => (mini ? <VoiceGlow {...values} className="size-full" /> : <Dictation {...values} />),
  usage: ({ simulate, tone, gain, bow }) => ({
    hooks: [
      "const [stream, setStream] = useState<MediaStream | null>(null);",
      "const speak = async () => setStream(await navigator.mediaDevices.getUserMedia({ audio: true }));",
    ].join("\n"),
    jsx: `<div className="grid w-full max-w-3xl justify-items-center gap-4">\n${[
      tag("VoiceGlow", [
        "stream={stream}",
        prop("simulate", simulate, false),
        prop("tone", tone, "ember"),
        prop("gain", gain, 1),
        prop("bow", bow, 0.35),
        'status={stream ? "Le micro écoute" : "Micro coupé"}',
        'className="h-80 w-full"',
      ]),
      '<button type="button" onClick={() => void speak()} className="min-h-10 rounded-(--sr-radius-control) border border-(--sr-edge) px-4 text-sm font-medium">\n  Parler\n</button>',
    ]
      .join("\n")
      .replace(/^(?=.)/gm, "  ")}\n</div>`,
  }),
});
