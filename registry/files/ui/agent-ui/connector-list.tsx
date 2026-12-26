"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { keepFocus } from "@/lib/sillage/keep-focus";

/** `read` : l'agent consulte. `write` : il peut aussi créer et modifier. */
export type ConnectorAccess = "read" | "write";

export interface Connector {
  id: string;
  /** Le nom du service. */
  name: string;
  /** Ce que l'agent y fait, en une phrase. */
  purpose: string;
  /** @default "off" */
  state?: "off" | "on" | "expired";
  /** Ce qui lui est permis. @default "read" */
  access?: ConnectorAccess;
  /** Le service ne se modifie pas : le choix ne se montre pas. */
  readOnly?: boolean;
  /** Le compte branché : « support@caldera.example ». */
  account?: string;
  /** Dernier passage de l'agent : « il y a 4 min ». */
  used?: string;
  /** Ce qui s'arrêterait sans lui. Débrancher demande alors confirmation. */
  usedBy?: readonly string[];
  /** Le logo du service. Sans lui, son initiale. */
  icon?: ReactNode;
}

export interface ConnectorListProps extends Omit<ComponentProps<"section">, "aria-labelledby" | "children"> {
  /** Titre, au-dessus. */
  label: string;
  /** Les services, dans l'ordre où vous voulez qu'on les lise. */
  items: readonly Connector[];
  /** Branche, ou rebranche. Toujours en lecture seule : le reste se demande après. Une promesse refusée laisse tout en place. */
  onConnect: (id: string) => unknown;
  /** Change ce qui est permis. Donner le droit d'écrire passe par une confirmation, le retirer non. */
  onAccess: (id: string, access: ConnectorAccess) => unknown;
  /** Débranche. Si quelque chose s'en sert encore, la liste le dit et demande d'abord. */
  onDisconnect: (id: string) => unknown;
  /**
   * Langue des énumérations.
   * @default "fr-FR"
   */
  locale?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  on: (n: number) => (n > 1 ? `${n} branchés` : `${n} branché`),
  expiredCount: (n: number) => `${n} à rebrancher`,
  connect: "Brancher",
  again: "Rebrancher",
  leave: "Débrancher",
  access: "Ce que l’agent peut y faire",
  read: "Lire",
  write: "Lire et écrire",
  used: (when: string) => `utilisé ${when}`,
  expired: "Accès expiré\u00a0: l’agent n’y lit plus rien.",
  widen: (name: string) => `L’agent pourra créer et modifier dans ${name}, sans repasser par vous.`,
  allow: "Autoriser",
  stay: "Rester en lecture",
  stops: (list: string, n: number) => (n > 1 ? `${list} s’arrêteront.` : `${list} s’arrêtera.`),
  keep: "Garder",
  waiting: (name: string) => `${name}\u00a0: en cours…`,
  failed: "Rien n’a changé\u00a0: le service n’a pas répondu.",
};

const FOCUS = "outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";
const BUTTON = `min-h-9 rounded-(--sr-radius-control) px-3 font-medium disabled:opacity-45 pointer-coarse:min-h-11 ${FOCUS}`;
const QUIET = `${BUTTON} text-(--sr-ink-2) hover:bg-(--sr-lift) hover:text-(--sr-ink)`;
const MAIN = `${BUTTON} bg-(--sr-mark) text-(--sr-on-mark) hover:bg-(--sr-mark-hover)`;

/** Les outils branchés sur un agent, et ce qu'il a le droit d'y faire. On branche en lecture seule ; écrire se demande à part. */
export function ConnectorList({ label, items, onConnect, onAccess, onDisconnect, locale = "fr-FR", labels, className = "", ...rest }: ConnectorListProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const count = (state: Connector["state"]) => items.filter((one) => one.state === state).length;
  const [on, expired] = [count("on"), count("expired")];
  return (
    <section {...rest} aria-labelledby={`${id}-label`} className={`[:where(&)]:w-full text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 id={`${id}-label`} className="text-(length:--sr-text-base)/[1.55] font-medium">{label}</h3>
        <p className="text-(--sr-ink-2)">
          <bdi>{words.on(on)}</bdi>
          {expired > 0 && <>, <bdi className="text-(--sr-warn)">{words.expiredCount(expired)}</bdi></>}
        </p>
      </div>
      <ul className="divide-y divide-(--sr-rule) border-y border-(--sr-rule)">
        {items.map((item) => (
          <Row key={item.id} item={item} words={words} locale={locale} onConnect={() => onConnect(item.id)} onAccess={(access) => onAccess(item.id, access)} onDisconnect={() => onDisconnect(item.id)} />
        ))}
      </ul>
    </section>
  );
}

interface RowProps {
  item: Connector;
  words: typeof LABELS;
  locale: string;
  onConnect: () => unknown;
  onAccess: (access: ConnectorAccess) => unknown;
  onDisconnect: () => unknown;
}
function Row({ item, words, locale, onConnect, onAccess, onDisconnect }: RowProps) {
  const { name, purpose, state = "off", access = "read", readOnly = false, account, used, usedBy = [], icon } = item;
  const id = useId();
  const box = useRef<HTMLLIElement>(null);
  const alive = useRef(true);
  /** Une question ouverte sous la ligne. */
  const [asking, setAsking] = useState<"widen" | "leave" | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);
  // Le focus va à la réponse sans conséquence : une touche Entrée restée enfoncée ne débranche rien.
  useEffect(() => {
    if (asking) box.current?.querySelector<HTMLElement>("[data-safe]")?.focus();
  }, [asking]);

  /** Le bouton pressé a pu disparaître : le focus reste sur le service, sauf si la personne est partie ailleurs. */
  const back = () => keepFocus(() => box.current?.querySelector<HTMLElement>("input:checked, button"));
  const run = async (work: () => unknown) => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    let ok = true;
    try {
      await work();
    } catch {
      ok = false;
    }
    if (!alive.current) return;
    setBusy(false);
    setFailed(!ok);
    setAsking(null);
    back();
  };
  const cancel = () => {
    setAsking(null);
    back();
  };
  const escape = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    cancel();
  };
  const list = new Intl.ListFormat(locale, { type: "conjunction" }).format([...usedBy]);

  return (
    <li ref={box} aria-busy={busy || undefined} className="py-3">
      <div className="flex items-start gap-4">
        <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-(--sr-radius-control) border border-(--sr-rule-strong) font-medium ${state === "off" ? "text-(--sr-ink-2)" : ""}`}>{icon ?? [...name][0]?.toLocaleUpperCase(locale)}</span>
        {/* À l'étroit, les réglages passent sous le texte, pas sous le logo. */}
        <div className="flex min-w-0 flex-1 flex-wrap items-start gap-x-4 gap-y-3">
          <div className="min-w-0 flex-1 basis-56">
            <h4 id={`${id}-name`} className="font-medium">{name}</h4>
            <p className="text-(--sr-ink-2)">{purpose}</p>
            {state === "expired" ? (
              <p className="mt-1 flex items-start gap-2 text-(--sr-warn)">
                <svg viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M8 2.2 14.5 13.5H1.5ZM8 6.5v3.2M8 11.7v.1" />
                </svg>
                {words.expired}
              </p>
            ) : (
              state === "on" && (account || used) && <p className="mt-1 text-(length:--sr-text-xs)/[1.4] wrap-anywhere text-(--sr-ink-2)">{[account, used && words.used(used)].filter(Boolean).join(", ")}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {state === "on" && !readOnly && (
              <fieldset disabled={busy} className="flex rounded-(--sr-radius-control) border border-(--sr-edge) p-0.5">
                <legend className="sr-only">{`${name}\u00a0: ${words.access}`}</legend>
                {(["read", "write"] as const).map((one) => (
                  <label key={one} className="grid min-h-8 cursor-pointer place-items-center rounded-[calc(var(--sr-radius-control)-3px)] px-2.5 text-(--sr-ink-2) transition-colors duration-(--sr-dur-quick) hover:text-(--sr-ink) has-checked:bg-(--sr-mark) has-checked:text-(--sr-on-mark) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--sr-mark) pointer-coarse:min-h-10">
                    <input type="radio" name={`${id}-access`} checked={access === one} onChange={() => (one === "write" ? setAsking("widen") : void run(() => onAccess("read")))} className="sr-only" />
                    {words[one]}
                  </label>
                ))}
              </fieldset>
            )}
            {state === "on" ? (
              <button type="button" disabled={busy} aria-describedby={`${id}-name`} onClick={() => (usedBy.length ? setAsking("leave") : void run(onDisconnect))} className={QUIET}>{words.leave}</button>
            ) : (
              <button type="button" disabled={busy} aria-describedby={`${id}-name`} onClick={() => void run(onConnect)} className={state === "expired" ? MAIN : `${BUTTON} border border-(--sr-edge) hover:bg-(--sr-lift)`}>
                {state === "expired" ? words.again : words.connect}
              </button>
            )}
          </div>
        </div>
      </div>
      {asking && (
        <div role="group" aria-labelledby={`${id}-ask`} onKeyDown={escape} className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-(--sr-radius-panel) bg-(--sr-card) p-4 [transition:opacity_var(--sr-dur-base),translate_var(--sr-dur-base)_var(--sr-ease-enter)] starting:-translate-y-(--sr-shift-2) starting:opacity-0">
          <p id={`${id}-ask`} className="min-w-48 flex-1">{asking === "widen" ? words.widen(name) : words.stops(list, usedBy.length)}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" data-safe="" disabled={busy} onClick={cancel} className={QUIET}>{asking === "widen" ? words.stay : words.keep}</button>
            <button type="button" disabled={busy} onClick={() => void run(() => (asking === "widen" ? onAccess("write") : onDisconnect()))} className={asking === "widen" ? MAIN : `${BUTTON} bg-(--sr-bad-wash) text-(--sr-bad)`}>
              {asking === "widen" ? words.allow : words.leave}
            </button>
          </div>
        </div>
      )}
      <p role="status" className={failed ? "mt-2 text-(--sr-bad)" : "sr-only"}>{failed ? words.failed : busy ? words.waiting(name) : ""}</p>
    </li>
  );
}
