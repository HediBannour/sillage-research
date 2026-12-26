import { TrialCta } from "@/cta/trial-cta";
import { defineDemo, prop, tag } from "~/lib/demo";

export default defineDemo({
  controls: {
    trialDays: { kind: "range", label: "Jours d’essai", min: 0, max: 30, step: 1, value: 14 },
    reminder: { kind: "range", label: "Rappel avant la fin", min: 0, max: 7, step: 1, value: 3, unit: "jours" },
  },
  act: async (hand) => {
    await hand.wait(400);
    for (let i = 0; i < 3; i++) {
      await hand.press("[role=group] button:last-of-type");
      await hand.wait(330);
    }
    await hand.wait(300);
    await hand.press("fieldset label:last-of-type");
    await hand.wait(900);
    await hand.over("div > button.w-full", [0.7, 0.5]);
    await hand.wait(2600);
  },
  render: ({ trialDays, reminder }, mini) => <TrialCta price={{ month: 12, year: 120 }} trialDays={trialDays} reminder={reminder} today={mini ? "2027-01-04" : undefined} onStart={() => {}} className="w-104" />,
  usage: ({ trialDays, reminder }) => ({ jsx: tag("TrialCta", ["price={{ month: 12, year: 120 }}", prop("trialDays", trialDays, 14), prop("reminder", reminder, 3), "onStart={(choice) => console.info(choice)}"]) }),
});
