import { useState } from "react";
import { ComboBox, type ComboOption } from "@/interactions/combo-box";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
const CLIENTS: ComboOption[] = [
  { value: "quay", label: "Imprimerie du Quai", hint: "Nantes" },
  { value: "mill", label: "Éditions du Moulin", hint: "Angers" },
  { value: "odile", label: "Atelier Odile", hint: "Rennes" },
  { value: "yard", label: "Le Préau", hint: "Vannes" },
  { value: "glasshouse", label: "La Verrière", hint: "Nantes" },
  { value: "canal", label: "Librairie du Canal", hint: "Redon" },
  { value: "estuary", label: "Musée de l’Estuaire", hint: "Saint-Nazaire" },
];
// #endregion
const NAME = "mou";

function Picker({ create, mini, live }: { create: boolean; mini: boolean; live: boolean }) {
  const [clients, setClients] = useState(CLIENTS);
  const [client, setClient] = useState<string | null>(mini ? null : "quay");
  const open = mini && !live;
  return (
    <div className="h-80 w-[21rem] max-w-full">
      <ComboBox
        label="Client"
        placeholder="Nom ou ville"
        options={clients}
        value={client}
        onChange={setClient}
        defaultOpen={open}
        contained={mini}
        defaultQuery={open ? "an" : ""}
        onCreate={create ? (text) => {
          setClients([...clients, { value: text, label: text, hint: "nouveau" }]);
          setClient(text);
        } : undefined}
      />
    </div>
  );
}

export default defineDemo({
  controls: { create: { kind: "toggle", label: "Ajout permis", value: true } },
  render: ({ create }, mini = false, live = false) => <Picker create={create} mini={mini} live={live} />,
  act: async (hand) => {
    // Par le nom, puis par la ville.
    await hand.type("input", NAME, 170);
    await hand.wait(500);
    await hand.erase("input", NAME.length, 90);
    await hand.type("input", "nantes", 130);
    await hand.wait(300);
    await hand.over(["[role=option]", 0], [0.4, 0.5]);
    await hand.wait(200);
    await hand.press(["[role=option]", 1], [0.4, 0.5]);
    await hand.wait(1100);
  },
  usage: ({ create }) => ({
    hooks: 'const [client, setClient] = useState<string | null>("quay");',
    jsx: tag("ComboBox", ['label="Client"', 'placeholder="Nom ou ville"', "options={CLIENTS}", "value={client}", "onChange={setClient}", create ? "onCreate={(text) => console.log(text)}" : "", 'className="w-[21rem] max-w-full"']),
  }),
});
