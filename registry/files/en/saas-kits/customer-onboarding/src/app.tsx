"use client";

import { useEffect, useRef, useState } from "react";
import { SignIn } from "@/components/sillage/interactions/sign-in";
import { Home } from "./home";
import { said, type Host, type Site } from "./host";
import { sampleHost, sampleSite, type Scene } from "./sample";
import { Sentence } from "./sentence";
import { BLANK, outside, slugOf, type Page } from "./slots";
import { Storefront } from "./storefront";
import { Button, FOCUS } from "./ui";

export interface AppProps {
  /** Your server. Without it, a sample server. The screen keeps the first one it receives. */
  host?: Host;
  /** What your route already knows: the time, the draft kept on the device, or the page online. */
  initial?: Site;
  /** The address of your sign-in page, for those who already have a page. */
  signIn?: string;
  /** The situation shown with the sample data. */
  state?: Scene;
}

/** The first day: the page first, the account only when it is of some use. */
export function App({ state = "new", host: given, initial = sampleSite(state), signIn }: AppProps) {
  const [host] = useState(() => given ?? sampleHost());
  const [site, setSite] = useState(initial);
  /** The sentence being written. Once online, it only replaces the page when it is saved. */
  const [page, setPage] = useState(initial.page);
  const [step, setStep] = useState<"write" | "enter" | "home" | "edit">(initial.address ? "home" : "write");
  const [entered, setEntered] = useState(false);
  const [failed, setFailed] = useState("");
  /** The trial: asked for, then done. The line above the page says where to look. */
  const [trial, setTrial] = useState<"asked" | "done" | null>(null);
  const [round, setRound] = useState(0);
  const main = useRef<HTMLDivElement>(null);
  const shop = useRef<HTMLDivElement>(null);
  const before = useRef(step);
  useEffect(() => {
    if (before.current === step) return;
    before.current = step;
    // One step replaces the other: reading resumes at its title, or straight in the field to fill in.
    main.current?.querySelector<HTMLElement>(step === "enter" ? "input" : "[data-start]")?.focus();
  }, [step]);

  const back = !initial.address && Boolean(initial.page.name || initial.page.service);
  /** The draft cleared in one move. It stays within reach. */
  const [aside, setAside] = useState<Page | null>(null);
  const write = (next: Page) => {
    setPage(next);
    setFailed("");
    if (step === "write") host.keepDraft(next);
  };
  const publish = async () => {
    const address = await host.publish(page);
    setSite((now) => ({ ...now, page, address }));
    setStep("home");
  };
  const enter = async (code: string, email: string) => {
    const refusal = await host.enter(email, code);
    if (refusal) return refusal;
    // The code has been used. If putting the page online fails, we go back to the sentence without asking for another one.
    setEntered(true);
    try {
      await publish();
    } catch (error) {
      setFailed(said(error));
      setStep("write");
    }
  };

  const taken = [...site.bookings, ...site.busy];
  const online = step === "home";
  const strays = outside(page, site.bookings).length;
  return (
    <div className="min-h-dvh bg-(--sr-paper) text-(length:--sr-text-base)/[1.55] text-(--sr-ink)">
      <header className="mx-auto flex h-16 max-w-[80rem] items-center justify-between px-5 sm:px-10">
        <p className="text-(length:--sr-text-lg)/[1.4] font-medium tracking-tight">Escale</p>
        {signIn && !site.address && <a href={signIn} className={`rounded-(--sr-radius-inner) py-2 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) underline decoration-(--sr-edge) underline-offset-4 hover:text-(--sr-ink) ${FOCUS}`}>I already have a page</a>}
      </header>
      <main className="mx-auto grid max-w-[80rem] items-start gap-x-20 gap-y-14 px-5 pt-6 pb-24 sm:px-10 lg:grid-cols-[minmax(0,1fr)_26rem] lg:pt-12">
        <div ref={main} className="min-w-0">
          {step === "write" ? (
            <Sentence title={back && !aside ? "Here is your draft, right where you left it." : "Your booking page fits in one sentence."} page={page} onChange={write} taken={taken} now={site.now} go="Put my page online" onGo={entered ? publish : async () => setStep("enter")} failed={failed} other={back && <Button look="quiet" onClick={() => { setAside(aside ? null : page); write(aside ?? BLANK); }}>{aside ? "Bring my draft back" : "Start over"}</Button>}>
              {entered ? "Your account is open: all that is left is to put the page online." : "Next, a single question: your email address, to tell you about each booking."}
            </Sentence>
          ) : step === "enter" ? (
            <>
              <h1 className="sr-only">Put the page online</h1>
              <SignIn title="Where should we tell you about each booking?" onEmail={host.sendCode} onCode={enter} className="max-w-sm" labels={{ sent: (email) => `A code has just been sent to ${email}.`, verify: "Put my page online" }}>
                No password: a code by email, and the page is online.
              </SignIn>
              <Button look="quiet" className="mt-6 -ms-5" onClick={() => setStep("write")}>Back to the sentence</Button>
            </>
          ) : step === "edit" ? (
            <Sentence title="Change what has changed." page={page} onChange={write} taken={taken} now={site.now} go="Save" onGo={async () => { await host.save(page); setSite((now) => ({ ...now, page })); setStep("home"); }} other={<Button look="quiet" onClick={() => { setPage(site.page); setStep("home"); }}>Change nothing</Button>}>
              The address stays the same: links already sent still work. {strays > 0 && ` ${strays > 1 ? `${strays} bookings already made fall` : "One booking already made falls"} outside these hours, without being canceled.`}
            </Sentence>
          ) : (
            <Home
              site={site}
              host={host}
              onSite={setSite}
              onEdit={() => setStep("edit")}
              onTry={() => {
                setTrial("asked");
                shop.current?.querySelector<HTMLElement>("[data-first]")?.focus();
              }}
              onCancel={async ({ id }) => {
                await host.cancel(id);
                setSite((now) => ({ ...now, bookings: now.bookings.filter((one) => one.id !== id) }));
                // The public page no longer mentions a booking that no longer exists.
                setTrial(null);
                setRound((n) => n + 1);
              }}
            />
          )}
        </div>
        <div ref={shop} className="min-w-0 lg:sticky lg:top-8">
          <p role="status" className="mb-3 flex items-center gap-2 text-(length:--sr-text-sm)/[1.45] wrap-anywhere text-(--sr-ink-2)">
            <span aria-hidden="true" className={`size-2 shrink-0 rounded-full transition-colors duration-(--sr-dur-slow) ${online ? "bg-(--sr-good)" : "border border-(--sr-edge)"}`} />
            {trial === "asked" ? "Choose a time, as a customer would." : trial === "done" ? "Your trial booking has reached the list." : online ? "What your customers see" : <span dir="ltr">{site.domain}/{site.address ?? (slugOf(page.name) || "…")}</span>}
          </p>
          {/* A dashed line as long as nothing is published. It becomes solid when the person is asked to try. */}
          <div inert={!online} aria-hidden={!online || undefined} className={`rounded-(--sr-radius-panel) outline-offset-4 ${trial === "asked" ? "outline-2 outline-(--sr-mark)" : online ? "" : "outline outline-dashed outline-(--sr-edge)"}`}>
            <Storefront
              key={round}
              page={online ? site.page : page}
              taken={taken}
              now={site.now}
              onBook={async (start, name) => {
                const booking = await host.book(start, name);
                setTrial("done");
                setSite((now) => ({ ...now, bookings: [...now.bookings, booking], facts: [...now.facts, "tried"] }));
              }}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
