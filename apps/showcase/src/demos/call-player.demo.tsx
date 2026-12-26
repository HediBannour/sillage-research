import { useEffect, useState } from "react";
import { CallPlayer, type CallTurn } from "@/agent-ui/call-player";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const TURNS: CallTurn[] = [
  { by: "agent", start: 0.6, end: 3.4, text: "Atelier du Quai, bonjour. Que puis-je faire pour vous\u00a0?" },
  { by: "caller", start: 4.1, end: 8.6, text: "Bonjour, je voudrais faire relier un mémoire avant vendredi, c’est possible\u00a0?" },
  { by: "agent", start: 11.9, end: 15.8, text: "Oui, il reste une place demain à dix heures, ou jeudi à quinze heures." },
  { by: "caller", start: 16.5, end: 18.9, text: "Demain à dix heures, parfait." },
  { by: "agent", start: 19.6, end: 23.7, text: "C’est noté. Combien de pages fait votre mémoire, à peu près\u00a0?" },
  { by: "caller", start: 24.9, end: 27.6, text: "Cent vingt, avec les annexes." },
  { by: "agent", start: 31.2, end: 36.4, text: "Comptez dix-huit euros, prêt dans l’heure. Je vous envoie l’adresse par message." },
  { by: "caller", start: 36.9, end: 38.2, text: "Merci, à demain\u00a0!" },
];
const EVENTS = [
  { at: 9.4, label: "Agenda consulté" },
  { at: 28.8, label: "Tarif calculé" },
];
const DURATION = 39;

/** Deux voix sans paroles, fabriquées par le navigateur : de quoi essayer le lecteur sans charger de fichier. */
function hum(turns: readonly CallTurn[], seconds: number): Blob {
  const rate = 8000;
  const data = new DataView(new ArrayBuffer(44 + rate * seconds * 2));
  [0x52494646, 36 + rate * seconds * 2, 0x57415645, 0x666d7420].forEach((n, i) => data.setUint32(i * 4, n, i === 1));
  data.setUint32(16, 16, true);
  data.setUint16(20, 1, true);
  data.setUint16(22, 1, true);
  data.setUint32(24, rate, true);
  data.setUint32(28, rate * 2, true);
  data.setUint16(32, 2, true);
  data.setUint16(34, 16, true);
  data.setUint32(36, 0x64617461);
  data.setUint32(40, rate * seconds * 2, true);
  for (const { by, start, end } of turns) {
    for (let i = Math.floor(start * rate); i < end * rate; i++) {
      const t = i / rate;
      const pitch = (by === "agent" ? 196 : 124) * (1 + 0.06 * Math.sin(t * 5.1));
      const syllable = Math.max(0, Math.sin(t * 27 + Math.sin(t * 6) * 2)) * Math.min(1, (t - start) * 8, (end - t) * 8);
      const voice = [1, 0.5, 0.36, 0.2].reduce((sum, level, n) => sum + level * Math.sin(t * pitch * Math.PI * 2 * (n + 1)), 0);
      data.setInt16(44 + i * 2, voice * syllable * 5200, true);
    }
  }
  return new Blob([data], { type: "audio/wav" });
}
/** Une seule adresse pour toute la page : l'effacer en partant la retirerait à un lecteur encore en train de s'ouvrir. */
let address = "";
const tape = () => (address ||= URL.createObjectURL(hum(TURNS, DURATION)));
function useHum() {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    const timer = setTimeout(() => setSrc(tape()));
    return () => clearTimeout(timer);
  }, []);
  return src;
}
// #endregion

function Live({ slow }: { slow: number }) {
  return <CallPlayer label="Appel d’un client" src={useHum()} duration={DURATION} turns={TURNS} events={EVENTS} slow={slow} className="w-[40rem] max-w-full" />;
}

export default defineDemo({
  controls: { slow: { kind: "range", label: "Attente trop longue", min: 0.5, max: 5, step: 0.5, value: 2, unit: "s" } },
  render: ({ slow }) => <Live slow={slow} />,
  act: async (hand) => {
    // Sans le lancer : une carte ne fait pas de bruit.
    await hand.drag("[role=slider]", [[0.34, 0.5], [0.8, 0.5]], { from: [0.03, 0.5], ms: 1900 });
    await hand.wait(500);
    await hand.press(["button", 1]);
    await hand.wait(900);
    await hand.drag("[role=slider]", [0.3, 0.5], { from: [0.7, 0.5], ms: 1300 });
    await hand.wait(900);
  },
  usage: ({ slow }) => ({
    hooks: "const src = useHum();",
    jsx: tag("CallPlayer", [prop("label", "Appel d’un client"), "src={src}", "duration={DURATION}", "turns={TURNS}", "events={EVENTS}", prop("slow", slow, 2), 'className="w-[40rem] max-w-full"']),
  }),
});
