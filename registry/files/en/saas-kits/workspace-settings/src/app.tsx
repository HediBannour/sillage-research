"use client";

import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { CommandPalette } from "@/components/sillage/interactions/command-palette";
import { NoticeBanner } from "@/components/sillage/interactions/notice-banner";
import { AlertsPage } from "./alerts-page";
import { AssistantPage } from "./assistant-page";
import { ClosePage } from "./close-page";
import type { Desk, Keep, PageProps, Space } from "./desk";
import { can } from "./people";
import { PeoplePage } from "./people-page";
import { dayOf } from "./plan";
import { PlanPage } from "./plan-page";
import { SafetyPage } from "./safety-page";
import { sampleDesk, sampleMe, sampleSpace, type Scene } from "./sample";
import { PAGES, placeOf, SETTINGS, type PageId } from "./settings";
import { Logo, SpacePage } from "./space-page";
import { useAct, useHash } from "./ui";

const VIEW: Record<PageId, ComponentType<PageProps>> = { space: SpacePage, people: PeoplePage, assistant: AssistantPage, alerts: AlertsPage, safety: SafetyPage, plan: PlanPage, close: ClosePage };

export interface AppProps {
  /** Your server. Without it, a sample server. The screen keeps the first one it receives. */
  desk?: Desk;
  /** The workspace, as your route loaded it for this person. */
  initial?: Space;
  /** The id of the signed-in person. */
  me?: string;
  /** The situation shown with the sample data. */
  state?: Scene;
}

/** The settings of a shared workspace: what each choice changes, and for whom, can be read before making it. */
export function App({ state = "owner", desk: given, initial = sampleSpace(state), me: own = sampleMe(state) }: AppProps) {
  const [desk] = useState(() => given ?? sampleDesk());
  const [space, setSpace] = useState(initial);
  const [searching, setSearching] = useState(false);
  const reopen = useAct("settings");
  const main = useRef<HTMLElement>(null);
  const tabs = useRef<HTMLUListElement>(null);
  const hash = useHash();
  const { page, setting } = placeOf(hash);
  const keep: Keep = useCallback(async (work, next) => {
    const got = await work;
    setSpace((now) => next(now, got));
  }, []);

  /** Shows the requested setting, or the top of the page. */
  const show = useCallback((id: string | null) => {
    // On a phone the tabs scroll: the tab of the current page must be visible.
    tabs.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" });
    const target = id && document.getElementById(id);
    if (target) {
      target.scrollIntoView({ block: "center" });
      target.focus({ preventScroll: true });
    } else for (const box of [main.current, window]) box?.scrollTo({ top: 0 });
  }, []);
  useEffect(() => show(setting), [show, page, setting]);
  const goTo = (id: string) => {
    // Already the right address: nothing would change. Show it again.
    if (location.hash === `#${id}`) show(id);
    else location.assign(`#${id}`);
  };

  const me = space.people.find((p) => p.id === own);
  if (!me) return null;
  const Page = VIEW[page];
  return (
    <div className="grid min-h-dvh grid-rows-[auto_minmax(0,1fr)] bg-(--sr-paper) text-(length:--sr-text-base)/[1.55] text-(--sr-ink) lg:h-dvh lg:grid-cols-[15rem_minmax(0,1fr)] lg:grid-rows-1">
      <nav aria-label="Settings" className="flex min-w-0 flex-col border-(--sr-rule) bg-(--sr-side) p-3 max-lg:border-b lg:border-e">
        <div className="mb-3 flex items-center justify-between gap-3 lg:grid lg:justify-normal lg:gap-4">
          <div className="flex min-w-0 items-center gap-3 ps-3 lg:pt-1">
            <Logo name={space.name} src={space.logo} className="size-7 text-(length:--sr-text-sm)/[1.45]" />
            <p className="min-w-0 truncate font-medium tracking-tight"><bdi>{space.name}</bdi></p>
          </div>
          <button type="button" onClick={() => setSearching(true)} className="flex min-h-10 shrink-0 items-center justify-between rounded-(--sr-radius-control) border border-(--sr-edge) px-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) transition-colors duration-(--sr-dur-quick) hover:text-(--sr-ink) pointer-coarse:min-h-11">
            Search settings <kbd className="font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-3) max-lg:hidden">Ctrl K</kbd>
          </button>
        </div>
        <ul ref={tabs} className="flex gap-1 overflow-x-auto lg:grid">
          {(Object.keys(PAGES) as PageId[]).map((id) => (
            <li key={id}>
              <a href={`#${id}`} aria-current={page === id ? "page" : undefined} className="flex min-h-10 items-center rounded-(--sr-radius-control) px-3 text-(length:--sr-text-sm)/[1.45] whitespace-nowrap text-(--sr-ink-2) transition-colors duration-(--sr-dur-quick) hover:text-(--sr-ink) aria-[current=page]:bg-(--sr-lift) aria-[current=page]:text-(--sr-ink)">
                {PAGES[id]}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <main ref={main} id="settings" tabIndex={-1} className="min-w-0 outline-none lg:overflow-y-auto">
        <NoticeBanner
          onDismiss={() => undefined}
          notices={space.closing ? [{ id: "closing", tone: "bad", sticky: true, text: reopen.problem || `The workspace closes on ${dayOf(space.closing)}. Until then, everything stays readable and nothing is erased.`, ...(can(me.role, "close") && { action: { label: reopen.busy ? "One moment…" : "Cancel closing", onClick: () => void reopen.act(() => keep(desk.reopen(), (s) => ({ ...s, closing: undefined }))) } }) }] : []}
        />
        <div className="mx-auto max-w-[56rem] p-5 pb-24 sm:p-10">
          <Page key={page} space={space} desk={desk} keep={keep} me={me} may={(right) => can(me.role, right)} />
        </div>
      </main>
      <CommandPalette
        open={searching}
        onOpenChange={setSearching}
        commands={SETTINGS.map(({ id, label, words }) => ({ id, label, keywords: words.split(", "), hint: PAGES[placeOf(id).page], onSelect: () => goTo(id) }))}
      />
    </div>
  );
}

export default App;
