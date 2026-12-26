import { WaitlistTicket } from "@/cta/waitlist-ticket";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
/** Votre serveur répond ici. La place et la référence viennent de lui : celles-ci sont un exemple. */
const join = async (_email: string) => {
  await new Promise<void>((done) => setTimeout(done, 900));
  return { place: 214, code: "NO-7K2" };
};
// #endregion
const quiet = async (_email: string) => {
  await new Promise<void>((done) => setTimeout(done, 900));
  return null;
};

export default defineDemo({
  fill: true,
  controls: { place: { kind: "toggle", label: "Le serveur donne la place", value: true } },
  act: async (hand) => {
    await hand.wait(500);
    await hand.type("input[type=email]", "lea@quai.example", 60);
    await hand.wait(250);
    await hand.press("button[type=submit]");
    await hand.wait(4200);
  },
  render: ({ place }, mini) => (
    <div className={`grid w-full place-items-center ${mini ? "p-5" : "p-6 sm:p-12"}`}>
      <WaitlistTicket key={String(place)} title="La nuit des observatoires" text="Une nuit par an, les coupoles restent ouvertes. Le programme vous arrive avant tout le monde." stub="Printemps 2027" onJoin={place ? join : quiet} />
    </div>
  ),
  usage: () => ({ jsx: tag("WaitlistTicket", ['title="La nuit des observatoires"', 'text="Une nuit par an, les coupoles restent ouvertes. Le programme vous arrive avant tout le monde."', 'stub="Printemps 2027"', "onJoin={join}"]) }),
});
