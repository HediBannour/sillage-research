import { useState } from "react";
import { CalendarPicker } from "@/interactions/calendar-picker";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
/** Le gîte ferme le lundi, et trois nuits de mars sont déjà prises. */
const TAKEN = ["2027-03-19", "2027-03-20", "2027-03-21"];
const whyClosed = (day: string) => (TAKEN.includes(day) ? "Déjà réservé" : new Date(`${day}T00:00Z`).getUTCDay() === 1 ? "Fermé le lundi" : null);
/** Le prix d'une nuit : plus cher le vendredi et le samedi. */
const price = (day: string) => ([5, 6].includes(new Date(`${day}T00:00Z`).getUTCDay()) ? "95 €" : "70 €");
// #endregion

function Try({ range, prices, closed, inline, mini }: { range: boolean; prices: boolean; closed: boolean; inline: boolean; mini: boolean }) {
  const [stay, setStay] = useState<{ from: string | null; to: string | null }>({ from: "2027-03-10", to: "2027-03-14" });
  return (
    <div className={inline || mini ? "" : "h-[28rem] w-80 max-w-full"}>
      <CalendarPicker
        label={range ? "Dates du séjour" : "Jour d’arrivée"}
        value={stay.from}
        end={range ? stay.to : undefined}
        onChange={(from, to) => setStay({ from, to })}
        off={closed ? whyClosed : undefined}
        note={prices ? price : undefined}
        inline={inline || mini}
      />
    </div>
  );
}

export default defineDemo({
  controls: {
    range: { kind: "toggle", label: "Une période", value: true },
    closed: { kind: "toggle", label: "Jours fermés", value: true },
    prices: { kind: "toggle", label: "Prix sous les jours", value: false },
    inline: { kind: "toggle", label: "Sans champ", value: true },
  },
  presets: [
    { label: "Séjour", set: { range: true, closed: true, prices: false, inline: true } },
    { label: "Prix par nuit", set: { range: true, closed: true, prices: true, inline: true } },
    { label: "Champ à remplir", set: { range: false, closed: false, prices: false, inline: false } },
  ],
  render: ({ range, prices, closed, inline }, mini) => <Try key={`${range}${inline}`} range={range} prices={prices} closed={closed} inline={inline} mini={mini ?? false} />,
  act: async (hand) => {
    const day = (n: number) => ["button[role=gridcell]", n - 1] as const;
    await hand.press(day(2));
    for (const n of [3, 4, 5]) await hand.over(day(n), undefined, 170);
    await hand.press(day(6));
    await hand.wait(900);
    await hand.press(["button:not([role])", 2]);
    await hand.wait(700);
    await hand.press(["button:not([role])", 1]);
    await hand.wait(500);
  },
  usage: ({ range, prices, closed, inline }) => ({
    hooks: range ? 'const [stay, setStay] = useState<{ from: string | null; to: string | null }>({ from: "2027-03-10", to: "2027-03-14" });' : 'const [day, setDay] = useState<string | null>("2027-03-10");',
    jsx: tag("CalendarPicker", [
      `label="${range ? "Dates du séjour" : "Jour d’arrivée"}"`,
      ...(range ? ["value={stay.from}", "end={stay.to}", "onChange={(from, to) => setStay({ from, to })}"] : ["value={day}", "onChange={setDay}"]),
      closed ? "off={whyClosed}" : "",
      prices ? "note={price}" : "",
      prop("inline", inline, false),
    ]),
  }),
});
