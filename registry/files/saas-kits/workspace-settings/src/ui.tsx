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
/** La liste du navigateur : elle s'ouvre bien partout, au doigt comme au clavier. */
export const SELECT = "h-10 max-w-full rounded-(--sr-radius-control) border border-(--sr-edge) bg-(--sr-card) px-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) outline-(--sr-mark) outline-offset-2 focus-visible:outline-2 pointer-coarse:h-11 pointer-coarse:text-(length:--sr-text-base)/[1.55]";

export function Heading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-2 sm:mb-6">
      <h1 className="text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight">{title}</h1>
      {children && <p className="mt-2 max-w-prose text-(--sr-ink-2)">{children}</p>}
    </header>
  );
}

/** Ce qui suit le dièse de l'adresse. C'est elle qui dit quelle page est ouverte : le bouton « précédent » et un lien envoyé marchent. */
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
  /** Le réglage prend toute la largeur, sous son titre. */
  wide?: boolean;
  /** La pièce montrée porte déjà un titre : celui-ci ne sert plus qu'à l'écoute. */
  titled?: boolean;
  children: ReactNode;
}
/** Un réglage : ce qu'il change à gauche, de quoi le changer à droite. Celui que l'adresse désigne se voit. */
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

/** Le bouton pressé a pu partir avec ce qu'il a retiré : son réglage reprend le focus, et la lecture continue au même endroit. */
function settle(home: string) {
  // Le réglage aussi a pu partir : la page des réglages, elle, reste.
  keepFocus(() => document.getElementById(home) ?? document.getElementById("settings"));
}

export interface Question {
  /** Le réglage d'où elle vient. */
  home: string;
  title: string;
  /** Ce que la réponse change, avec des noms et des nombres. */
  effects: readonly string[];
  /** Le bouton qui ne change rien, puis celui qui agit. */
  stay: string;
  go: string;
  danger?: boolean;
  /** Ce qu'il faut encore choisir avant de répondre. */
  more?: ReactNode;
  act: () => Promise<void>;
}

/** Pose une question avant un geste qui touche quelqu'un. Elle reste ouverte tant que le serveur n'a pas dit oui. */
export function Ask({ question, onClose }: { question: Question | null; onClose: () => void }) {
  // La fenêtre se referme en fondu : elle garde ses derniers mots jusqu'au bout.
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
          <Button look={last?.danger ? "danger" : "main"} aria-busy={busy} onClick={() => void go()}>{busy ? "Un instant…" : last?.go}</Button>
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

/** Un geste simple, dans le réglage `home` : il attend sa réponse, et dit pourquoi si c'est non. */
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
/** La raison d'un refus, sous ce qui l'a causé. */
export function Problem({ children }: { children: string }) {
  return <p role="alert" className="mt-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-bad) empty:sr-only">{children}</p>;
}

/** Une page que l'on peut lire sans pouvoir la changer : elle dit qui le peut. */
export function ReadOnly({ space, right }: Pick<PageProps, "space"> & { right: Right }) {
  return <p className="mt-4 mb-2 rounded-(--sr-radius-control) bg-(--sr-card) px-4 py-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">Pour changer ces réglages, demandez à {holders(space.people, right)}.</p>;
}
/** Une page fermée à cette personne : pourquoi, et de quoi demander l'accès sans quitter l'écran. */
export function Denied({ space, desk, right, title }: Pick<PageProps, "space" | "desk"> & { right: Right; title: string }) {
  return (
    <EmptyState kind="denied" title={title} className="pt-6" action={{ label: `Demander à ${holders(space.people, right)}`, onClick: () => desk.askFor(right), done: `Demande envoyée à ${holders(space.people, right, "conjunction")}` }}>
      Votre rôle ne le permet pas.
    </EmptyState>
  );
}
