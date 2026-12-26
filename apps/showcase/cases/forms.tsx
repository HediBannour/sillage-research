import { useState, type ReactNode } from "react";
import { CalendarPicker, type CalendarPickerProps } from "@/interactions/calendar-picker";
import { ChoiceCards } from "@/interactions/choice-cards";
import { ChoiceList, type Choice } from "@/interactions/choice-list";
import { nearMail, TextField, type TextFieldProps } from "@/interactions/text-field";
import { tell, Value, type Scenes } from "./kit";

function Field({ start = "", ...props }: Omit<TextFieldProps, "value" | "onChange"> & { start?: string }) {
  const [value, setValue] = useState(start);
  return (
    <>
      <TextField {...props} value={value} onChange={setValue} className="max-w-96" />
      <Value>{value}</Value>
    </>
  );
}
/** Un formulaire qui dit ce qu'il envoie. */
const Form = ({ children }: { children: ReactNode }) => (
  <form
    className="grid gap-4"
    onSubmit={(e) => {
      e.preventDefault();
      tell(new URLSearchParams([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v)])).toString());
    }}
  >
    {children}
    <button id="send">Envoyer</button>
  </form>
);
const twelve = (text: string) => (text.length < 12 ? `Encore ${12 - text.length}.` : null);

const ROWS: Choice[] = ["Un", "Deux", "Trois", "Quatre", "Cinq", "Six"].map((label, i) => ({ value: String(i + 1), label, disabled: i === 2 }));
function List({ max }: { max?: number }) {
  const [value, setValue] = useState<string[]>([]);
  return (
    <Form>
      <ChoiceList label="Lignes" name="lignes" options={ROWS} value={value} onChange={setValue} max={max} className="max-w-96" />
      <Value>{value.join(" ")}</Value>
    </Form>
  );
}
function Cards() {
  const [value, setValue] = useState<string | null>(null);
  return (
    <Form>
      <ChoiceCards
        label="Livraison"
        name="mode"
        value={value}
        onChange={setValue}
        options={[
          { value: "velo", label: "Coursier", more: <input name="adresse" aria-label="Adresse" className="border" /> },
          { value: "poste", label: "Poste" },
        ]}
        className="max-w-96"
      />
    </Form>
  );
}

const monday = (day: string) => (new Date(`${day}T00:00Z`).getUTCDay() === 1 ? "Fermé" : null);
function Calendar({ range = false, start = null, ...props }: { range?: boolean; start?: string | null } & Partial<CalendarPickerProps>) {
  const [value, setValue] = useState<{ from: string | null; to: string | null }>({ from: start, to: null });
  return (
    <Form>
      <CalendarPicker label="Jour" name="jour" {...props} value={value.from} end={range ? value.to : undefined} onChange={(from, to) => setValue({ from, to })} className="max-w-80" />
      <Value>{`${value.from ?? "rien"} ${value.to ?? ""}`.trim()}</Value>
    </Form>
  );
}

export const forms: Scenes = {
  "field-check": () => <Field label="Mot de passe" type="password" check={twelve} hint="Douze au moins." />,
  "field-form": () => (
    <Form>
      <Field label="Nom" name="nom" required />
      <Field label="Mot de passe" name="passe" type="password" required check={twelve} />
    </Form>
  ),
  "field-before": () => <Field label="Site" before="https://" />,
  "field-mail": () => <Field label="Adresse" type="email" suggest={nearMail} />,
  "field-server": () => <Field label="Nom" start="Terre et feu" error="Déjà pris." />,
  "field-long": () => <Field label="Mot" lines={2} max={10} />,
  "list-several": () => <List />,
  "list-max": () => <List max={2} />,
  "cards-more": () => <Cards />,
  "day-field": () => <Calendar />,
  "day-range": () => <Calendar range inline off={monday} start="2027-03-09" />,
  "day-bounds": () => <Calendar min="2027-03-05" max="2027-03-20" start="2027-03-10" />,
};
