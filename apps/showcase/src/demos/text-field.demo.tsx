import { useState } from "react";
import { nearMail, TextField, type TextFieldProps } from "@/interactions/text-field";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
/** Dit combien il en manque, plutôt que de répéter la règle. */
const longEnough = (text: string) => {
  const left = 12 - text.length;
  return left > 0 ? `Encore ${left} ${left > 1 ? "caractères" : "caractère"}.` : null;
};
// #endregion

type Case = Pick<TextFieldProps, "label"> & Partial<TextFieldProps> & { start: string };
const CASES = {
  "Adresse mail": { label: "Adresse mail", type: "email", hint: "Pour recevoir votre billet.", suggest: nearMail, autoComplete: "email", start: "lea@gmial.com" },
  "Mot de passe": { label: "Mot de passe", type: "password", hint: "Douze caractères au moins.", check: longEnough, autoComplete: "new-password", start: "soleil12" },
  "Texte trop long": { label: "Mot pour l’accompagnant", lines: 3, max: 120, optional: true, start: "Bonjour, nous serons trois, dont une personne en fauteuil. Pouvez-vous nous garder une place près de l’entrée et nous dire où nous garer\u00a0?" },
  "Adresse de site": { label: "Votre site", type: "text", before: "https://", hint: "Collez l’adresse entière si vous préférez.", inputMode: "url", placeholder: "exemple.fr", start: "" },
  "Refus du serveur": { label: "Nom de l’atelier", error: "Ce nom est déjà pris à Nantes. Ajoutez une rue ou un quartier.", start: "Terre et feu" },
} satisfies Record<string, Case>;

function Try({ name, disabled, blank }: { name: keyof typeof CASES; disabled: boolean; blank: boolean }) {
  const { start, ...props } = CASES[name];
  const [value, setValue] = useState(blank ? "" : start);
  return <TextField {...props} value={value} onChange={setValue} disabled={disabled} className="max-w-96" />;
}

export default defineDemo({
  controls: {
    field: { kind: "select", label: "Champ", options: ["Adresse mail", "Mot de passe", "Texte trop long", "Adresse de site", "Refus du serveur"], value: "Adresse mail" },
    disabled: { kind: "toggle", label: "Désactivé", value: false },
  },
  render: ({ field, disabled }, _, live = false) => <Try key={field} name={field} disabled={disabled} blank={live} />,
  act: async (hand) => {
    await hand.type("input", CASES["Adresse mail"].start);
    await hand.wait(300);
    await hand.tab();
    await hand.wait(900);
    await hand.press("button");
    await hand.wait(1200);
  },
  usage: ({ field, disabled }) => {
    const { start, ...props }: Case = CASES[field];
    return {
      hooks: [`const [value, setValue] = useState(${JSON.stringify(start)});`, props.error ? "// Rendu par votre serveur après l'envoi. La première frappe l'efface à l'écran.\nconst [error] = useState<string | null>(" + JSON.stringify(props.error) + ");" : ""].filter(Boolean).join("\n"),
      jsx: tag("TextField", [
        prop("label", props.label),
        prop("type", props.type ?? "text", "text"),
        props.lines ? `lines={${props.lines}}` : "",
        props.max ? `max={${props.max}}` : "",
        props.before ? prop("before", props.before) : "",
        props.inputMode ? prop("inputMode", props.inputMode) : "",
        props.placeholder ? prop("placeholder", props.placeholder) : "",
        prop("optional", props.optional ?? false, false),
        typeof props.hint === "string" ? prop("hint", props.hint) : "",
        props.check ? "check={longEnough}" : "",
        props.suggest ? "suggest={nearMail}" : "",
        props.error ? "error={error}" : "",
        props.autoComplete ? prop("autoComplete", props.autoComplete) : "",
        "value={value}",
        "onChange={setValue}",
        prop("disabled", disabled, false),
        'className="max-w-96"',
      ]),
    };
  },
});
