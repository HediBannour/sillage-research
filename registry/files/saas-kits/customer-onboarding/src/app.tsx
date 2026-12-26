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
  /** Votre serveur. Sans lui, un serveur d'exemple. L'écran garde le premier reçu. */
  host?: Host;
  /** Ce que votre route sait déjà : l'heure, le brouillon gardé sur l'appareil, ou la page en ligne. */
  initial?: Site;
  /** L'adresse de votre page de connexion, pour qui a déjà une page. */
  signIn?: string;
  /** La situation montrée avec les données d'exemple. */
  state?: Scene;
}

/** Le premier jour : la page d'abord, le compte seulement quand il sert à quelque chose. */
export function App({ state = "new", host: given, initial = sampleSite(state), signIn }: AppProps) {
  const [host] = useState(() => given ?? sampleHost());
  const [site, setSite] = useState(initial);
  /** La phrase en cours. En ligne, elle ne remplace la page qu'une fois enregistrée. */
  const [page, setPage] = useState(initial.page);
  const [step, setStep] = useState<"write" | "enter" | "home" | "edit">(initial.address ? "home" : "write");
  const [entered, setEntered] = useState(false);
  const [failed, setFailed] = useState("");
  /** L'essai : demandé, puis fait. La ligne au-dessus de la page dit où regarder. */
  const [trial, setTrial] = useState<"asked" | "done" | null>(null);
  const [round, setRound] = useState(0);
  const main = useRef<HTMLDivElement>(null);
  const shop = useRef<HTMLDivElement>(null);
  const before = useRef(step);
  useEffect(() => {
    if (before.current === step) return;
    before.current = step;
    // Une étape remplace l'autre : la lecture reprend à son titre, ou droit dans le champ à remplir.
    main.current?.querySelector<HTMLElement>(step === "enter" ? "input" : "[data-start]")?.focus();
  }, [step]);

  const back = !initial.address && Boolean(initial.page.name || initial.page.service);
  /** Le brouillon effacé d'un geste. Il reste à portée de main. */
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
    // Le code a servi. Si la mise en ligne échoue, on revient à la phrase sans en redemander un.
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
        {signIn && !site.address && <a href={signIn} className={`rounded-(--sr-radius-inner) py-2 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) underline decoration-(--sr-edge) underline-offset-4 hover:text-(--sr-ink) ${FOCUS}`}>J’ai déjà une page</a>}
      </header>
      <main className="mx-auto grid max-w-[80rem] items-start gap-x-20 gap-y-14 px-5 pt-6 pb-24 sm:px-10 lg:grid-cols-[minmax(0,1fr)_26rem] lg:pt-12">
        <div ref={main} className="min-w-0">
          {step === "write" ? (
            <Sentence title={back && !aside ? "Voici votre brouillon, là où vous l’aviez laissé." : "Votre page de réservation tient dans une phrase."} page={page} onChange={write} taken={taken} now={site.now} go="Mettre ma page en ligne" onGo={entered ? publish : async () => setStep("enter")} failed={failed} other={back && <Button look="quiet" onClick={() => { setAside(aside ? null : page); write(aside ?? BLANK); }}>{aside ? "Reprendre mon brouillon" : "Repartir de zéro"}</Button>}>
              {entered ? "Votre compte est ouvert\u00a0: il ne manque que la mise en ligne." : "Ensuite, une seule question\u00a0: votre adresse mail, pour vous prévenir de chaque rendez-vous."}
            </Sentence>
          ) : step === "enter" ? (
            <>
              <h1 className="sr-only">Mettre la page en ligne</h1>
              <SignIn title="Où vous prévenir de chaque rendez-vous&nbsp;?" onEmail={host.sendCode} onCode={enter} className="max-w-sm" labels={{ sent: (email) => `Un code vient de partir pour ${email}.`, verify: "Mettre ma page en ligne" }}>
                Pas de mot de passe&nbsp;: un code par mail, et la page est en ligne.
              </SignIn>
              <Button look="quiet" className="mt-6 -ms-5" onClick={() => setStep("write")}>Revenir à la phrase</Button>
            </>
          ) : step === "edit" ? (
            <Sentence title="Changez ce qui a changé." page={page} onChange={write} taken={taken} now={site.now} go="Enregistrer" onGo={async () => { await host.save(page); setSite((now) => ({ ...now, page })); setStep("home"); }} other={<Button look="quiet" onClick={() => { setPage(site.page); setStep("home"); }}>Ne rien changer</Button>}>
              L’adresse reste la même&nbsp;: les liens déjà envoyés marchent toujours.
              {strays > 0 && ` ${strays > 1 ? `${strays} rendez-vous déjà pris tombent` : "Un rendez-vous déjà pris tombe"} hors de ces horaires, sans être annulé.`}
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
                // La page publique ne parle plus d'un rendez-vous qui n'existe plus.
                setTrial(null);
                setRound((n) => n + 1);
              }}
            />
          )}
        </div>
        <div ref={shop} className="min-w-0 lg:sticky lg:top-8">
          <p role="status" className="mb-3 flex items-center gap-2 text-(length:--sr-text-sm)/[1.45] wrap-anywhere text-(--sr-ink-2)">
            <span aria-hidden="true" className={`size-2 shrink-0 rounded-full transition-colors duration-(--sr-dur-slow) ${online ? "bg-(--sr-good)" : "border border-(--sr-edge)"}`} />
            {trial === "asked" ? "Choisissez une heure, comme le ferait un client." : trial === "done" ? "Votre essai est arrivé dans la liste." : online ? "Ce que voient vos clients" : <span dir="ltr">{site.domain}/{site.address ?? (slugOf(page.name) || "…")}</span>}
          </p>
          {/* Un trait en pointillé tant que rien n'est publié. Il se remplit quand on demande d'essayer. */}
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
