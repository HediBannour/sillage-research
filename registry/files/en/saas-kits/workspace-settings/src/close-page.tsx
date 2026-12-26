import { useState, type FormEvent } from "react";
import type { PageProps } from "./desk";
import { firstName, GIVEN, listOf, type Person } from "./people";
import { dayOf } from "./plan";
import { Ask, Button, Denied, Heading, LINK, Problem, SELECT, Setting, useAct, type Question } from "./ui";

/** “caldera” counts as “Caldera”: the intention is checked, not the spelling. */
const alike = (a: string, b: string) => a.trim().localeCompare(b, "fr", { sensitivity: "base" }) === 0;

/** Leaving: with your data, by handing over, or for good. As easy to find as the rest. */
export function ClosePage(props: PageProps) {
  const { space, desk, me, may } = props;
  // Here and no lower: handing over the workspace removes these settings from the screen, not the question that is closing.
  const [question, setQuestion] = useState<Question | null>(null);
  const [heir, setHeir] = useState<Person | null>(null);
  return (
    <>
      <Heading title="Leave">Your data is yours. You can take it with you at any time, without asking us.</Heading>
      {may("close") ? (
        <>
          <Taking desk={desk} />
          <Passing {...props} onAsk={setQuestion} onPassed={setHeir} />
          <Ending {...props} onAsk={setQuestion} />
        </>
      ) : heir ? (
        <p className="mt-6 max-w-prose">{firstName(heir.name)} now owns the workspace. {firstName(me.name)}, you are an admin.</p>
      ) : (
        <Denied space={space} desk={desk} right="close" title="Only the owner can close the workspace" />
      )}
      <Ask question={question} onClose={() => setQuestion(null)} />
    </>
  );
}

function Taking({ desk }: Pick<PageProps, "desk">) {
  const [file, setFile] = useState("");
  const { busy, problem, act } = useAct("close/export");
  return (
    <Setting id="close/export" title="Take a copy with you" help="The pages in Markdown, the files, and the list of members in a table.">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button aria-busy={busy} onClick={() => void act(async () => setFile(await desk.exportAll()))}>{busy ? "Preparing…" : "Prepare the archive"}</Button>
        <p role="status" className="text-(length:--sr-text-sm)/[1.45] empty:sr-only">{file && !busy && <>Archive ready. <a href={file} download className={`font-medium ${LINK}`}>Download</a></>}</p>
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
      title: `Hand over the workspace to ${firstName(to.name)}?`,
      effects: [`${firstName(to.name)} will receive the invoices and will be able to close the workspace.`, "You become an admin. To go back, you would have to ask them."],
      stay: "Keep the workspace",
      go: "Hand over",
      danger: true,
      act: async () => {
        await keep(desk.setRole(to.id, "owner"), (s) => ({ ...s, people: s.people.map((p) => (p.id === to.id ? { ...p, role: "owner" } : p.id === me.id ? { ...p, role: "admin" } : p)) }));
        onPassed(to);
      },
    });
  return (
    <Setting id="close/transfer" title="Hand over the workspace" help="To leave without stopping anything.">
      {heir ? (
        <div className="flex flex-wrap gap-2">
          <select aria-label="New owner" value={heir.id} onChange={(e) => setPicked(e.target.value)} className={SELECT}>
            {others.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <Button onClick={() => ask(heir)}>Hand over</Button>
        </div>
      ) : (
        <p className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">First, someone else needs to be able to write in the workspace.</p>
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
      return setProblem(`That is not the name of the workspace. Type: ${space.name}.`);
    }
    onAsk({
      home: "close/end",
      title: `Close ${space.name}?`,
      effects: [
        `${space.people.length > 1 ? `${space.people.length} people` : "You"} will lose access, and ${pages} pages will be erased.`,
        ...(plugged.length > 0 ? [`${listOf(plugged)} will stop receiving anything.`] : []),
        "Nothing is erased for fourteen days. Until then, a single button cancels everything.",
      ],
      stay: "Keep the workspace",
      go: "Close the workspace",
      danger: true,
      act: () => keep(desk.close(), (s, closing) => ({ ...s, closing })),
    });
  };
  return (
    <Setting id="close/end" title="Close the workspace" help={space.closing ? undefined : `So that it never happens by mistake, type its name: ${space.name}.`}>
      {space.closing ? (
        <p>Closing is scheduled for {dayOf(space.closing)}.</p>
      ) : (
        <form onSubmit={ask} className="flex flex-wrap gap-2">
          <input dir={typed ? "auto" : undefined} aria-label="Name of the workspace to close" value={typed} onChange={(e) => { setTyped(e.target.value); setProblem(""); }} autoComplete="off" spellCheck={false} className="h-10 w-0 min-w-40 flex-1 rounded-(--sr-radius-control) border border-(--sr-edge) bg-(--sr-card) px-3 text-(length:--sr-text-sm)/[1.45] outline-(--sr-mark) outline-offset-2 focus-visible:outline-2 pointer-coarse:h-11 pointer-coarse:text-(length:--sr-text-base)/[1.55]" />
          <Button type="submit" look="danger">Close the workspace</Button>
        </form>
      )}
      <Problem>{problem}</Problem>
    </Setting>
  );
}
