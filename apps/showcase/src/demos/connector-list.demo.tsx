import { useState } from "react";
import { ConnectorList, type Connector } from "@/agent-ui/connector-list";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
const SERVICES: Connector[] = [
  { id: "mail", name: "Messagerie", purpose: "Lit les demandes reçues, prépare les réponses.", state: "on", access: "write", account: "support@caldera.example", used: "il y a 4 min", usedBy: ["Tri du courrier", "Relances du lundi"] },
  { id: "books", name: "Comptabilité", purpose: "Retrouve une facture, un paiement, un avoir.", state: "expired", account: "compta@caldera.example", usedBy: ["Relances du lundi"] },
  { id: "files", name: "Dossiers partagés", purpose: "Cherche dans les contrats et les notices.", state: "on", readOnly: true, account: "Dossier Clients", used: "hier" },
  { id: "calendar", name: "Agenda", purpose: "Propose un créneau, pose le rendez-vous." },
];
/** Remplacez cette attente par votre appel. Une promesse rejetée laisse le service comme il était. */
const answer = (fails: boolean) => new Promise<void>((done, fail) => setTimeout(() => (fails ? fail(new Error("réseau")) : done()), 700));
// #endregion

function Tools({ fails }: { fails: boolean }) {
  const [services, setServices] = useState(SERVICES);
  const change = async (id: string, next: Partial<Connector>) => {
    await answer(fails);
    setServices((all) => all.map((one) => (one.id === id ? { ...one, ...next } : one)));
  };
  return (
    <ConnectorList
      label="Ce que l’agent peut ouvrir"
      items={services}
      onConnect={(id) => change(id, { state: "on", access: "read" })}
      onAccess={(id, access) => change(id, { access })}
      onDisconnect={(id) => change(id, { state: "off", used: undefined })}
      className="max-w-2xl"
    />
  );
}

export default defineDemo({
  controls: { fails: { kind: "toggle", label: "Le service ne répond pas", value: false } },
  presets: [
    { label: "Tout répond", set: { fails: false } },
    { label: "Rien ne répond", set: { fails: true } },
  ],
  render: ({ fails }) => <Tools key={String(fails)} fails={fails} />,
  act: async (hand) => {
    await hand.press(["label", 0]);
    await hand.wait(1200);
    await hand.press(["button", 1]);
    await hand.wait(1300);
    await hand.press(["button", -1]);
    await hand.wait(1300);
    await hand.over(["label", -1]);
    await hand.wait(1000);
  },
  usage: ({ fails }) => ({
    hooks: `const [services, setServices] = useState(SERVICES);\nconst change = async (id: string, next: Partial<Connector>) => {\n  await answer(${fails});\n  setServices((all) => all.map((one) => (one.id === id ? { ...one, ...next } : one)));\n};`,
    jsx: tag("ConnectorList", ['label="Ce que l’agent peut ouvrir"', "items={services}", 'onConnect={(id) => change(id, { state: "on", access: "read" })}', "onAccess={(id, access) => change(id, { access })}", 'onDisconnect={(id) => change(id, { state: "off" })}', 'className="max-w-2xl"']),
  }),
});
