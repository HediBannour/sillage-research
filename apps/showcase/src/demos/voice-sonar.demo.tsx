import { useEffect, useState } from "react";
import { VoiceSonar, type VoiceState } from "@/effects/voice-sonar";
import { defineDemo, prop, tag } from "~/lib/demo";
import { fakeVoice } from "~/lib/speech";
import { Button } from "~/ui/button";

const SAYS: Record<VoiceState, string> = {
  idle: "Micro coupé",
  listening: "Vous écoute",
  thinking: "Cherche la commande 20418",
  speaking: "Répond",
};
const read = () => fakeVoice();

function Call({ state, size }: { state: VoiceState; size: number }) {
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
  return (
    <div className="flex flex-col items-center gap-5">
      <VoiceSonar state={stream ? "listening" : state} size={size} level={read} stream={stream} showLabel labels={SAYS} />
      <Button onClick={() => void toggle()}>{stream ? "Couper le micro" : "Essayer avec mon micro"}</Button>
      <p role="status" className="text-xs text-ink-3">{refused ? "Micro refusé par le navigateur. La voix simulée continue." : stream ? "Le son est mesuré ici, jamais enregistré ni envoyé." : "Voix simulée."}</p>
    </div>
  );
}

export default defineDemo({
  controls: {
    state: { kind: "select", label: "État", options: ["idle", "listening", "thinking", "speaking"], value: "speaking" },
    size: { kind: "range", label: "Taille", min: 72, max: 320, step: 8, value: 240, unit: "px" },
  },
  presets: [
    { label: "Au repos", set: { state: "idle" } },
    { label: "Écoute", set: { state: "listening" } },
    { label: "Réfléchit", set: { state: "thinking" } },
    { label: "Parle", set: { state: "speaking" } },
  ],
  render: ({ state, size }, mini) => (mini ? <VoiceSonar state={state} size={240} level={read} /> : <Call state={state} size={size} />),
  usage: ({ state, size }) => ({
    hooks: "// Voix simulée. Pour un vrai micro : stream={await navigator.mediaDevices.getUserMedia({ audio: true })}\nconst level = () => Math.max(0, Math.sin(performance.now() / 900)) * (0.6 + 0.3 * Math.sin(performance.now() / 210));",
    jsx: tag("VoiceSonar", [prop("state", state, "idle"), prop("size", size, 200), "level={level}", "showLabel"]),
  }),
});
