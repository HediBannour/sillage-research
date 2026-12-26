import { useState, useSyncExternalStore, type ButtonHTMLAttributes, type ReactNode } from "react";
import { EmptyState } from "@/components/sillage/interactions/empty-state";
import { ModalDialog } from "@/components/sillage/interactions/modal-dialog";
import { keepFocus } from "@/lib/sillage/keep-focus";
import { said, type PageProps } from "./desk";
import { holders, type Right } from "./people";

const LOOK = {
  main: "bg-(--sr-mark) text-(--sr-on-mark) hover:bg-(--sr-mark-hover)",
  line: "border border-(--sr-rule-strong) hover:border-(--sr-edge) hover:bg-(--sr-lift)",
  quiet: "text-(--sr-ink-2) hover:bg-(--sr-lift) hover:text-(--sr-ink)",
  danger: "bg-(--sr-bad-wash) text-(--sr-bad) hover:brightness-125",
} as const;
export const BUTTON = "inline-flex min-h-10 items-center justify-center rounded-(--sr-radius-control) px-4 text-(length:--sr-text-sm)/[1.45] font-medium whitespace-nowrap outline-(--sr-mark) outline-offset-2 transition-colors duration-(--sr-dur-quick) focus-visible:outline-2 disabled:opacity-50 pointer-coarse:min-h-11";

export function Button({ look = "line", className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { look?: keyof typeof LOOK }) {
  return <button type="button" className={`${BUTTON} ${LOOK[look]} ${className}`} {...rest} />;
}
export const LINK = "rounded-(--sr-radius-inner) underline decoration-(--sr-edge) underline-offset-4 outline-(--sr-mark) outline-offset-2 hover:decoration-current focus-visible:outline-2";
/** The browser’s own list: it opens well everywhere, by touch and by keyboard. */
export const SELECT = "h-10 max-w-full rounded-(--sr-radius-control) border border-(--sr-edge) bg-(--sr-card) px-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) outline-(--sr-mark) outline-offset-2 focus-visible:outline-2 pointer-coarse:h-11 pointer-coarse:text-(length:--sr-text-base)/[1.55]";

export function Heading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-2 sm:mb-6">
      <h1 className="text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight">{title}</h1>
      {children && <p className="mt-2 max-w-prose text-(--sr-ink-2)">{children}</p>}
    </header>
  );
}

/** What follows the hash in the address. It decides which page is open: the back button and a link someone sent both work. */
export const useHash = () =>
  useSyncExternalStore(
    (notify) => {
      addEventListener("hashchange", notify);
      return () => removeEventListener("hashchange", notify);
    },
    () => location.hash.slice(1),
    () => "",
  );

interface SettingProps {
  id: string;
  title: string;
  help?: ReactNode;
  /** The setting takes the full width, under its heading. */
  wide?: boolean;
  /** The piece shown already has a heading: this one is only for screen readers. */
  titled?: boolean;
  children: ReactNode;
}
/** A setting: what it changes on the left, the way to change it on the right. The one named in the address stands out. */
export function Setting({ id, title, help, wide = false, titled = false, children }: SettingProps) {
  const found = useHash() === id;
  return (
    <section id={id} tabIndex={-1} aria-labelledby={`${id}-title`} className={`-mx-4 grid gap-x-12 gap-y-4 border-b border-(--sr-rule) px-4 py-7 outline-none ${wide || titled ? "" : "md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"} ${found ? "rounded-(--sr-radius-control) bg-(--sr-mark-wash)" : ""}`}>
      <div className={titled ? "sr-only" : ""}>
        <h2 id={`${id}-title`} className="font-medium">{title}</h2>
        {help && <p className="mt-1 max-w-prose text-(length:--sr-text-sm)/[1.45] text-pretty text-(--sr-ink-2)">{help}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** The pressed button may be gone with what it removed: its setting takes the focus back, and reading goes on from the same place. */
function settle(home: string) {
  // The setting may be gone too: the settings page itself stays.
  keepFocus(() => document.getElementById(home) ?? document.getElementById("settings"));
}

export interface Question {
  /** The setting it comes from. */
  home: string;
  title: string;
  /** What the answer changes, with names and numbers. */
  effects: readonly string[];
  /** The button that changes nothing, then the one that acts. */
  stay: string;
  go: string;
  danger?: boolean;
  /** What still has to be chosen before answering. */
  more?: ReactNode;
  act: () => Promise<void>;
}

/** Asks a question before an action that affects someone. It stays open until the server has said yes. */
export function Ask({ question, onClose }: { question: Question | null; onClose: () => void }) {
  // The window fades out as it closes: it keeps its last words until the end.
  const [last, setLast] = useState(question);
  if (question && question !== last) setLast(question);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const close = () => {
    setProblem("");
    onClose();
  };
  const go = async () => {
    if (!question || busy) return;
    setBusy(true);
    setProblem("");
    try {
      await question.act();
      close();
      settle(question.home);
    } catch (error) {
      setProblem(said(error));
    }
    setBusy(false);
  };
  return (
    <ModalDialog
      open={question !== null}
      onOpenChange={close}
      title={last?.title ?? ""}
      description={last && <ul className="grid gap-1.5">{last.effects.map((effect) => <li key={effect}>{effect}</li>)}</ul>}
      actions={
        <>
          <Button look="quiet" onClick={close}>{last?.stay}</Button>
          <Button look={last?.danger ? "danger" : "main"} aria-busy={busy} onClick={() => void go()}>{busy ? "One moment…" : last?.go}</Button>
        </>
      }
    >
      {(last?.more || problem) && (
        <>
          {last?.more}
          {problem && <p role="alert" className="mt-4 text-(length:--sr-text-sm)/[1.45] text-(--sr-bad)">{problem}</p>}
        </>
      )}
    </ModalDialog>
  );
}

/** A simple action, in the setting `home`: it waits for its answer, and says why if it is no. */
export function useAct(home: string) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const act = async (work: () => Promise<unknown>) => {
    if (busy) return false;
    setBusy(true);
    setProblem("");
    try {
      await work();
      return true;
    } catch (error) {
      setProblem(said(error));
      return false;
    } finally {
      setBusy(false);
      settle(home);
    }
  };
  return { busy, problem, act };
}
/** The reason for a refusal, under what caused it. */
export function Problem({ children }: { children: string }) {
  return <p role="alert" className="mt-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-bad) empty:sr-only">{children}</p>;
}

/** A page you can read without being able to change it: it says who can. */
export function ReadOnly({ space, right }: Pick<PageProps, "space"> & { right: Right }) {
  return <p className="mt-4 mb-2 rounded-(--sr-radius-control) bg-(--sr-card) px-4 py-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">To change these settings, ask {holders(space.people, right)}.</p>;
}
/** A page closed to this person: why, and a way to ask for access without leaving the screen. */
export function Denied({ space, desk, right, title }: Pick<PageProps, "space" | "desk"> & { right: Right; title: string }) {
  return (
    <EmptyState kind="denied" title={title} className="pt-6" action={{ label: `Ask ${holders(space.people, right)}`, onClick: () => desk.askFor(right), done: `Request sent to ${holders(space.people, right, "conjunction")}` }}>
      Your role does not allow it.
    </EmptyState>
  );
}
