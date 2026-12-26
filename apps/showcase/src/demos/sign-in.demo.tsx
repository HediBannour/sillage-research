import { useState } from "react";
import { SignIn } from "@/interactions/sign-in";
import { defineDemo, prop, tag } from "~/lib/demo";
import { Button } from "~/ui/button";

// #region exemple
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
/** Remplacez ces attentes par vos appels. Rien de rendu : c'est bon. Une phrase : elle s'affiche sous le champ. */
const sendCode = () => wait(700);
const verify = async (code: string) => {
  await wait(700);
  return code === "482913" ? undefined : "Ce n’est pas le bon code. Prenez celui du dernier message reçu.";
};
const useThisDevice = async () => {
  await wait(700);
  return "Cet appareil n’a pas encore de clé. Entrez une fois avec un code, puis ajoutez-la dans votre compte.";
};
// #endregion

function Door({ passkey, company }: { passkey: boolean; company: boolean }) {
  const [inside, setInside] = useState(false);
  if (inside)
    return (
      <div className="w-88 max-w-full text-sm">
        <h3 className="text-xl font-medium">Vous êtes entré</h3>
        <p className="mt-1.5 text-ink-2">À votre application d’ouvrir la suite.</p>
        <Button className="mt-5" autoFocus onClick={() => setInside(false)}>Revenir à la porte</Button>
      </div>
    );
  return (
    <div className="w-88 max-w-full">
      <SignIn
        title="Entrer chez Caldera"
        onEmail={sendCode}
        onCode={async (code) => {
          const why = await verify(code);
          if (!why) setInside(true);
          return why;
        }}
        onPasskey={passkey ? useThisDevice : undefined}
        providers={company ? [{ id: "sso", label: "Entrer avec votre entreprise" }] : undefined}
        onProvider={() => wait(700).then(() => "Votre entreprise n’a pas encore branché cette entrée. Demandez un code en attendant.")}
      >
        Nouveau ici&nbsp;? C’est la même porte.
      </SignIn>
      <p className="mt-6 border-t border-rule pt-4 text-xs text-ink-2">Dans cette démonstration, rien n’est envoyé. Le bon code est 482&nbsp;913.</p>
    </div>
  );
}

export default defineDemo({
  controls: {
    passkey: { kind: "toggle", label: "Clé d’accès de l’appareil", value: true },
    company: { kind: "toggle", label: "Entrée par l’entreprise", value: false },
  },
  render: ({ passkey, company }) => <Door passkey={passkey} company={company} />,
  act: async (hand) => {
    await hand.type("input[type=email]", "lea@quai.example", 60);
    await hand.wait(200);
    await hand.press("button[type=submit]");
    await hand.wait(1100);
    await hand.type("input", "482913", 150);
    await hand.wait(1900);
  },
  usage: ({ passkey, company }) => ({
    jsx: tag(
      "SignIn",
      [prop("title", "Entrer chez Caldera"), "onEmail={sendCode}", "onCode={verify}", passkey ? "onPasskey={useThisDevice}" : "", company ? 'providers={[{ id: "sso", label: "Entrer avec votre entreprise" }]}' : "", company ? "onProvider={() => undefined}" : "", 'className="w-88 max-w-full"'],
      "Nouveau ici\u00a0? C’est la même porte.",
    ),
  }),
});
