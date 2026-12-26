import { UnfoldCta } from "@/cta/unfold-cta";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
/** Remplacez cette attente par votre appel. Une promesse rejetée affiche l'échec, sans perdre l'adresse. */
const join = (_email: string) => new Promise<void>((done) => setTimeout(done, 900));
// #endregion
const fail = (_email: string) => new Promise<void>((_, stop) => setTimeout(() => stop(new Error("démo")), 900));

export default defineDemo({
  fill: true,
  controls: {
    refused: { kind: "toggle", label: "Le serveur refuse", value: false },
    note: { kind: "toggle", label: "Phrase qui rassure", value: true },
  },
  act: async (hand) => {
    await hand.wait(700);
    await hand.press("button[type=submit]", [0.5, 0.5]);
    await hand.wait(650);
    await hand.type("input[type=email]", "lea@quai.example", 62);
    await hand.wait(300);
    await hand.press("button[type=submit]", [0.5, 0.5]);
    await hand.wait(3400);
  },
  render: ({ refused, note }, mini) => (
    <div className={`grid w-full content-center ${mini ? "p-6" : "min-h-[30rem] p-6 sm:p-14"}`}>
      <p className={`max-w-2xl leading-[0.98] font-medium tracking-tighter text-balance ${mini ? "text-4xl" : "text-[clamp(2.4rem,7vw,4.5rem)]"}`}>La revue paraît quand elle est prête.</p>
      <UnfoldCta key={String(refused)} action="Me prévenir ce jour-là" onSubmit={refused ? fail : join} note={note ? "Un message par numéro. Quatre numéros par an, au plus." : undefined} className="mt-8" />
    </div>
  ),
  usage: ({ note }) => ({ jsx: tag("UnfoldCta", ['action="Me prévenir ce jour-là"', "onSubmit={join}", note ? 'note="Un message par numéro. Quatre numéros par an, au plus."' : ""]) }),
});
