"use client";

import { useState } from "react";
import { OpticalGlassPrism } from "@/components/sillage/effects/optical-glass-prism";
import { FluidAccordion } from "@/components/sillage/interactions/fluid-accordion";
import { PillNav } from "@/components/sillage/interactions/pill-nav";
import { PricingSwitcher, type BillingPeriod } from "@/components/sillage/interactions/pricing-switcher";
import { ScrollStory } from "@/components/sillage/interactions/scroll-story";
import { Bench } from "./bench";
import { OFFERS, PAGE, PLANS, QUESTIONS, STORY, type Reserve } from "./content";
import { Proof } from "./proof";
import { ReserveDialog } from "./reserve-dialog";
import { sampleReserve, type Scene } from "./sample";

const MAIN = "min-h-12 rounded-(--sr-radius-control) bg-(--sr-mark) px-6 font-medium text-(--sr-on-mark) transition-colors duration-(--sr-dur-quick) hover:bg-(--sr-mark-hover)";
const WIDE = "mx-auto w-full max-w-[84rem] px-6 sm:px-10";
const { principle, proof, pricing, questions } = PAGE.sections;

export interface AppProps {
  /** To your sending service. Without it, a sample submission. */
  reserve?: Reserve;
  /** The batch is sold out: nothing is sold any more, people ask to be told. */
  soldout?: boolean;
  /** The situation shown with the sample submission. */
  state?: Scene;
}

/** Launch page of “Trueglass”, a fictional sensor that corrects screens. */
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
    <div className="relative bg-(--sr-paper) text-(length:--sr-text-base)/[1.55] text-(--sr-ink)">
      <header className="absolute inset-x-0 top-0 z-10 flex flex-wrap items-center justify-between gap-4 p-5 sm:px-10">
        <p className="text-(length:--sr-text-lg)/[1.4] font-medium tracking-tight">{PAGE.brand}</p>
        <PillNav label={PAGE.nav} items={Object.entries(PAGE.sections).map(([id, { short }]) => ({ id, label: short, href: `#${id}` }))} />
      </header>
      <main>
        <section className="relative grid min-h-svh overflow-hidden pt-40">
          <div className="absolute inset-0 mask-t-from-60% max-lg:bottom-48 lg:-end-1/4 lg:mask-t-from-100% lg:mask-l-from-55% lg:mask-l-to-95%"><OpticalGlassPrism dispersion={0.6} speed={0.6} className="size-full" /></div>
          <div className={`relative self-end pb-12 sm:pb-16 ${WIDE}`}>
            <h1 className="max-w-[13ch] text-(length:--sr-text-3xl)/[var(--sr-display-leading)] font-medium tracking-[-0.04em] text-balance">{PAGE.title}</h1>
            <p className="mt-5 max-w-md text-(length:--sr-text-lg)/[1.4] text-(--sr-ink-2)">{PAGE.lead}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <button type="button" className={MAIN} onClick={() => ask(null)}>{offer.call}</button>
              <p className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{offer.note}</p>
            </div>
          </div>
        </section>

        <section id="principle" aria-labelledby="title-principle">
          <h2 id="title-principle" className="sr-only">{principle.title}</h2>
          <ScrollStory steps={STORY} scene={(progress) => <Bench progress={progress} />} />
        </section>

        <section id="proof" aria-labelledby="title-proof" className={`pt-32 ${WIDE}`}>
          <h2 id="title-proof" className="max-w-2xl text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight text-balance">{proof.title}</h2>
          <p className="mt-4 mb-10 max-w-prose text-(--sr-ink-2)">{proof.text}</p>
          <Proof />
        </section>

        <section id="pricing" aria-labelledby="title-pricing" className={`pt-32 ${WIDE}`}>
          <h2 id="title-pricing" className="text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight">{pricing.title}</h2>
          <p className="mt-4 mb-10 max-w-prose text-(--sr-ink-2)">{pricing.text}</p>
          <PricingSwitcher plans={PLANS} period={period} onPeriodChange={setPeriod} onChoose={ask} featured="studio" />
        </section>

        <section id="questions" aria-labelledby="title-questions" className={`grid gap-x-16 gap-y-8 pt-32 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] ${WIDE}`}>
          <h2 id="title-questions" className="text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight text-balance">{questions.title}</h2>
          <FluidAccordion items={QUESTIONS} name="questions" defaultOpen="screens" />
        </section>
      </main>

      <footer className={`mt-32 flex flex-wrap items-end justify-between gap-8 border-t border-(--sr-rule) py-12 ${WIDE}`}>
        <p className="max-w-md text-(length:--sr-text-xl)/[1.2] font-medium tracking-tight text-balance">{PAGE.closing}</p>
        <button type="button" className={MAIN} onClick={() => ask(null)}>{offer.call}</button>
        <p className="w-full text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-3)">{PAGE.legal}</p>
      </footer>
      <ReserveDialog key={`${asking}`} open={asking} onClose={() => setAsking(false)} offer={offer} plan={plan} send={(email) => reserve({ email, plan: plan ? { id: plan, period } : null, waiting: soldout })} />
    </div>
  );
}

export default App;
