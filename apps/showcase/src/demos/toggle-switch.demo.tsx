import { useState } from "react";
import { ToggleSwitch } from "@/interactions/toggle-switch";
import { defineDemo, prop, tag } from "~/lib/demo";

const wait = (ms: number, fail = false) => new Promise<void>((done, no) => setTimeout(() => (fail ? no(new Error("refused")) : done()), ms));

function Settings({ sound, answer }: { sound: boolean; answer: string }) {
  const [on, setOn] = useState([true, false, false]);
  const put = (i: number, next: boolean) => setOn((all) => all.map((v, k) => (k === i ? next : v)));
  const save = (i: number) => (next: boolean) => {
    if (answer === "immédiate") return put(i, next);
    return wait(900, answer === "refusée").then(() => put(i, next));
  };
  return (
    <div className="grid w-[22rem] max-w-full gap-6">
      <ToggleSwitch label="Relances automatiques" hint="Un courriel part 7 jours après l’échéance." checked={on[0] ?? false} onChange={save(0)} sound={sound} />
      <ToggleSwitch label="Copie à la comptabilité" checked={on[1] ?? false} onChange={save(1)} sound={sound} />
      <ToggleSwitch label="Signature électronique" hint="Réservée aux devis de plus de 500 €." checked={on[2] ?? false} onChange={save(2)} sound={sound} disabled />
    </div>
  );
}

export default defineDemo({
  controls: {
    answer: { kind: "select", label: "Réponse du serveur", options: ["immédiate", "lente", "refusée"], value: "lente" },
    sound: { kind: "toggle", label: "Son", value: false },
  },
  render: ({ sound, answer }) => <Settings key={answer} sound={sound} answer={answer} />,
  act: async (hand) => {
    await hand.press(["[role=switch]", 1], [0.94, 0.5]);
    await hand.wait(1500);
    await hand.press(["[role=switch]", 0], [0.94, 0.25]);
    await hand.wait(1500);
    await hand.press(["[role=switch]", 0], [0.94, 0.25]);
    await hand.wait(1400);
  },
  usage: ({ sound }) => ({
    hooks: "const [on, setOn] = useState(true);",
    jsx: tag("ToggleSwitch", ['label="Relances automatiques"', 'hint="Un courriel part 7 jours après l’échéance."', "checked={on}", "onChange={setOn}", prop("sound", sound, false), 'className="w-[22rem] max-w-full"']),
  }),
});
