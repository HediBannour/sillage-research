"use client";

import { useState } from "react";
import { OpticalGlassPrism } from "@/effects/optical-glass-prism";
import { FluidAccordion } from "@/interactions/fluid-accordion";
import { PillNav } from "@/interactions/pill-nav";
import { PricingSwitcher, type BillingPeriod } from "@/interactions/pricing-switcher";
import { ScrollStory } from "@/interactions/scroll-story";
import { Bench } from "./bench";
import { OFFERS, PAGE, PLANS, QUESTIONS, STORY, type Reserve } from "./content";
import { Proof } from "./proof";
import { ReserveDialog } from "./reserve-dialog";
import { sampleReserve, type Scene } from "./sample";

const MAIN = "min-h-12 rounded-control bg-mark px-6 font-medium text-on-mark transition-colors duration-(--sr-dur-quick) hover:bg-mark-hover";
const WIDE = "mx-auto w-full max-w-[84rem] px-6 sm:px-10";
const { principle, proof, pricing, questions } = PAGE.sections;

export interface AppProps {
  /** Vers votre service d'envoi. Sans lui, un envoi d'exemple. */
  reserve?: Reserve;
  /** Le lot est épuisé : on ne vend plus, on prévient. */
  soldout?: boolean;
  /** La situation montrée avec l'envoi d'exemple. */
  state?: Scene;
}

/** Page de lancement d'« Étalon », un capteur fictif qui corrige les écrans. */
export function App({ state = "live", soldout = state === "soldout", reserve: given }: AppProps) {
  const [reserve] = useState(() => given ?? sampleReserve(state));
  const [asking, setAsking] = useState(false);
  const [plan, setPlan] = useState<string | null>(null);
  const [period, setPeriod] = useState<BillingPeriod>("year");
  const offer = soldout ? OFFERS.soldout : OFFERS.open;
  const ask = (id: string | null) => {
    setPlan(id);
    setAsking(true);
  };
  return (
    <div className="relative bg-paper text-base text-ink">
      <header className="absolute inset-x-0 top-0 z-10 flex flex-wrap items-center justify-between gap-4 p-5 sm:px-10">
        <p className="text-lg font-medium tracking-tight">{PAGE.brand}</p>
        <PillNav label={PAGE.nav} items={Object.entries(PAGE.sections).map(([id, { short }]) => ({ id, label: short, href: `#${id}` }))} />
      </header>
      <main>
        <section className="relative grid min-h-svh overflow-hidden pt-40">
          <div className="absolute inset-0 mask-t-from-60% max-lg:bottom-48 lg:-end-1/4 lg:mask-t-from-100% lg:mask-l-from-55% lg:mask-l-to-95%"><OpticalGlassPrism dispersion={0.6} speed={0.6} className="size-full" /></div>
          <div className={`relative self-end pb-12 sm:pb-16 ${WIDE}`}>
            <h1 className="max-w-[13ch] text-3xl font-medium tracking-[-0.04em] text-balance">{PAGE.title}</h1>
            <p className="mt-5 max-w-md text-lg text-ink-2">{PAGE.lead}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <button type="button" className={MAIN} onClick={() => ask(null)}>{offer.call}</button>
              <p className="text-sm text-ink-2">{offer.note}</p>
            </div>
          </div>
        </section>

        <section id="principle" aria-labelledby="title-principle">
          <h2 id="title-principle" className="sr-only">{principle.title}</h2>
          <ScrollStory steps={STORY} scene={(progress) => <Bench progress={progress} />} />
        </section>

        <section id="proof" aria-labelledby="title-proof" className={`pt-32 ${WIDE}`}>
          <h2 id="title-proof" className="max-w-2xl text-2xl font-medium tracking-tight text-balance">{proof.title}</h2>
          <p className="mt-4 mb-10 max-w-prose text-ink-2">{proof.text}</p>
          <Proof />
        </section>

        <section id="pricing" aria-labelledby="title-pricing" className={`pt-32 ${WIDE}`}>
          <h2 id="title-pricing" className="text-2xl font-medium tracking-tight">{pricing.title}</h2>
          <p className="mt-4 mb-10 max-w-prose text-ink-2">{pricing.text}</p>
          <PricingSwitcher plans={PLANS} period={period} onPeriodChange={setPeriod} onChoose={ask} featured="studio" />
        </section>

        <section id="questions" aria-labelledby="title-questions" className={`grid gap-x-16 gap-y-8 pt-32 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] ${WIDE}`}>
          <h2 id="title-questions" className="text-2xl font-medium tracking-tight text-balance">{questions.title}</h2>
          <FluidAccordion items={QUESTIONS} name="questions" defaultOpen="screens" />
        </section>
      </main>

      <footer className={`mt-32 flex flex-wrap items-end justify-between gap-8 border-t border-rule py-12 ${WIDE}`}>
        <p className="max-w-md text-xl font-medium tracking-tight text-balance">{PAGE.closing}</p>
        <button type="button" className={MAIN} onClick={() => ask(null)}>{offer.call}</button>
        <p className="w-full text-sm text-ink-3">{PAGE.legal}</p>
      </footer>
      <ReserveDialog key={`${asking}`} open={asking} onClose={() => setAsking(false)} offer={offer} plan={plan} send={(email) => reserve({ email, plan: plan ? { id: plan, period } : null, waiting: soldout })} />
    </div>
  );
}

export default App;
