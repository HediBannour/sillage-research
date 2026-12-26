import { useState, type FormEvent } from "react";
import type { PageProps } from "./desk";
import { firstName, GIVEN, listOf, type Person } from "./people";
import { dayOf } from "./plan";
import { Ask, Button, Denied, Heading, LINK, Problem, SELECT, Setting, useAct, type Question } from "./ui";

/** « caldera » vaut « Caldera » : on vérifie l'intention, pas l'orthographe. */
const alike = (a: string, b: string) => a.trim().localeCompare(b, "fr", { sensitivity: "base" }) === 0;

/** Partir : avec ses données, en passant la main, ou pour de bon. Aussi facile à trouver que le reste. */
export function ClosePage(props: PageProps) {
  const { space, desk, me, may } = props;
  // Ici et pas plus bas : transmettre l'espace retire ces réglages de l'écran, pas la question en train de se refermer.
  const [question, setQuestion] = useState<Question | null>(null);
  const [heir, setHeir] = useState<Person | null>(null);
  return (
    <>
      <Heading title="Quitter">Vos données sont à vous. Vous pouvez les emporter à tout moment, sans nous le demander.</Heading>
      {may("close") ? (
        <>
          <Taking desk={desk} />
          <Passing {...props} onAsk={setQuestion} onPassed={setHeir} />
          <Ending {...props} onAsk={setQuestion} />
        </>
      ) : heir ? (
        <p className="mt-6 max-w-prose">{firstName(heir.name)} est propriétaire de l’espace. {firstName(me.name)}, vous en avez l’administration.</p>
      ) : (
        <Denied space={space} desk={desk} right="close" title="Seul le propriétaire peut fermer l’espace" />
      )}
      <Ask question={question} onClose={() => setQuestion(null)} />
    </>
  );
}

function Taking({ desk }: Pick<PageProps, "desk">) {
  const [file, setFile] = useState("");
  const { busy, problem, act } = useAct("close/export");
  return (
    <Setting id="close/export" title="Emporter une copie" help="Les pages en Markdown, les fichiers, et la liste des membres dans un tableau.">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button aria-busy={busy} onClick={() => void act(async () => setFile(await desk.exportAll()))}>{busy ? "Préparation…" : "Préparer l’archive"}</Button>
        <p role="status" className="text-(length:--sr-text-sm)/[1.45] empty:sr-only">{file && !busy && <>Archive prête. <a href={file} download className={`font-medium ${LINK}`}>Télécharger</a></>}</p>
      </div>
      <Problem>{problem}</Problem>
    </Setting>
  );
}

type Asking = PageProps & { onAsk: (question: Question) => void };

function Passing({ space, desk, keep, me, onAsk, onPassed }: Asking & { onPassed: (heir: Person) => void }) {
  const [picked, setPicked] = useState("");
  const others = space.people.filter((p) => p.id !== me.id && GIVEN.includes(p.role) && p.role !== "viewer");
  const heir = others.find((p) => p.id === picked) ?? others[0];
  const ask = (to: Person) =>
    onAsk({
      home: "close/transfer",
      title: `Transmettre l’espace à ${firstName(to.name)}\u00a0?`,
      effects: [`${firstName(to.name)} recevra les factures et pourra fermer l’espace.`, "Vous passez en administration. Pour revenir en arrière, il faudra le lui demander."],
      stay: "Garder l’espace",
      go: "Transmettre",
      danger: true,
      act: async () => {
        await keep(desk.setRole(to.id, "owner"), (s) => ({ ...s, people: s.people.map((p) => (p.id === to.id ? { ...p, role: "owner" } : p.id === me.id ? { ...p, role: "admin" } : p)) }));
        onPassed(to);
      },
    });
  return (
    <Setting id="close/transfer" title="Transmettre l’espace" help="Pour partir sans rien arrêter.">
      {heir ? (
        <div className="flex flex-wrap gap-2">
          <select aria-label="Nouveau propriétaire" value={heir.id} onChange={(e) => setPicked(e.target.value)} className={SELECT}>
            {others.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <Button onClick={() => ask(heir)}>Transmettre</Button>
        </div>
      ) : (
        <p className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">Il faut d’abord une autre personne qui écrit dans l’espace.</p>
      )}
    </Setting>
  );
}

function Ending({ space, desk, keep, onAsk }: Asking) {
  const [typed, setTyped] = useState("");
  const [problem, setProblem] = useState("");
  const pages = space.people.reduce((n, p) => n + p.pages, 0);
  const plugged = space.tools.filter((t) => t.state === "on").map((t) => t.name);
  const ask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!alike(typed, space.name)) {
      event.currentTarget.querySelector("input")?.focus();
      return setProblem(`Ce n’est pas le nom de l’espace. Recopiez\u00a0: ${space.name}.`);
    }
    onAsk({
      home: "close/end",
      title: `Fermer ${space.name}\u00a0?`,
      effects: [
        `${space.people.length > 1 ? `${space.people.length} personnes perdront` : "Vous perdrez"} l’accès, et ${pages} pages seront effacées.`,
        ...(plugged.length > 0 ? [`${listOf(plugged)} ne ${plugged.length > 1 ? "recevront" : "recevra"} plus rien.`] : []),
        "Rien n’est effacé avant quatorze jours. D’ici là, un seul bouton annule tout.",
      ],
      stay: "Garder l’espace",
      go: "Fermer l’espace",
      danger: true,
      act: () => keep(desk.close(), (s, closing) => ({ ...s, closing })),
    });
  };
  return (
    <Setting id="close/end" title="Fermer l’espace" help={space.closing ? undefined : `Pour ne pas le faire par erreur, recopiez son nom\u00a0: ${space.name}.`}>
      {space.closing ? (
        <p>La fermeture est prévue le {dayOf(space.closing)}.</p>
      ) : (
        <form onSubmit={ask} className="flex flex-wrap gap-2">
          <input dir={typed ? "auto" : undefined} aria-label="Nom de l’espace à fermer" value={typed} onChange={(e) => { setTyped(e.target.value); setProblem(""); }} autoComplete="off" spellCheck={false} className="h-10 w-0 min-w-40 flex-1 rounded-(--sr-radius-control) border border-(--sr-edge) bg-(--sr-card) px-3 text-(length:--sr-text-sm)/[1.45] outline-(--sr-mark) outline-offset-2 focus-visible:outline-2 pointer-coarse:h-11 pointer-coarse:text-(length:--sr-text-base)/[1.55]" />
          <Button type="submit" look="danger">Fermer l’espace</Button>
        </form>
      )}
      <Problem>{problem}</Problem>
    </Setting>
  );
}
