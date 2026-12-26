import { useState } from "react";
import { TagTokenInput } from "@/interactions/tag-token-input";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
const PEOPLE = ["ines@quai.example", "marius@quai.example", "nadia@moulin.example", "odile@moulin.example", "samir@quai.example"];
const checkMail = (mail: string) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) ? undefined : `«\u00a0${mail}\u00a0» n’est pas une adresse complète`);
// #endregion

function Mail() {
  const [to, setTo] = useState<string[]>(["ines@quai.example", "marius@quai.example"]);
  return (
    <div className="w-[30rem] max-w-full">
      <TagTokenInput label="Destinataires" placeholder="Nom ou adresse" value={to} onChange={setTo} suggestions={PEOPLE} validate={checkMail} limit={8} />
      <p className="mt-4 text-sm text-ink-3">Essayez de coller&nbsp;: <span className="text-ink-2 select-all">nadia@moulin.example; odile@moulin.example, samir</span></p>
    </div>
  );
}

/** Des prénoms : une carte n'a pas la place de quatre adresses. */
const NAMES = ["Inès", "Marius", "Marguerite", "Nadia", "Odile", "Samir"];
function Names({ live }: { live: boolean }) {
  const [to, setTo] = useState(live ? NAMES.slice(0, 1) : ["Inès", "Marius", "Nadia"]);
  return <div className="h-52 w-80"><TagTokenInput contained label="Destinataires" value={to} onChange={setTo} suggestions={NAMES} /></div>;
}

export default defineDemo({
  controls: {},
  render: (_, mini, live = false) => (mini ? <Names live={live} /> : <Mail />),
  act: async (hand) => {
    await hand.type("input", "mar", 130);
    await hand.wait(350);
    await hand.press(["[role=option]", 0], [0.3, 0.5]);
    await hand.wait(400);
    // Une liste collée d'un bloc se découpe toute seule.
    await hand.paste("input", "Nadia; Odile, Samir");
    await hand.wait(1300);
    await hand.press(["button", 2]);
    await hand.wait(900);
  },
  usage: () => ({
    hooks: 'const [to, setTo] = useState<string[]>(["ines@quai.example"]);',
    jsx: tag("TagTokenInput", ['label="Destinataires"', 'placeholder="Nom ou adresse"', "value={to}", "onChange={setTo}", "suggestions={PEOPLE}", "validate={checkMail}", "limit={8}", 'className="w-[30rem] max-w-full"']),
  }),
});
