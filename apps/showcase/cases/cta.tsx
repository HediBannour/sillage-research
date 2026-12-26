import { useRef, useState } from "react";
import { DownloadCta, type DownloadBuild } from "@/cta/download-cta";
import { SplitCta } from "@/cta/split-cta";
import { StickyCta } from "@/cta/sticky-cta";
import { TrialCta } from "@/cta/trial-cta";
import { UnfoldCta } from "@/cta/unfold-cta";
import { WaitlistTicket, type TicketAnswer } from "@/cta/waitlist-ticket";
import { tell, type Scenes } from "./kit";

const BUILDS: [DownloadBuild, ...DownloadBuild[]] = [
  { id: "mac", name: "macOS", detail: "84 Mo", href: "#mac" },
  { id: "windows", name: "Windows", detail: "91 Mo", href: "#windows" },
  { id: "linux", name: "Linux", detail: "88 Mo", href: "#linux" },
];
/** Le premier envoi échoue, le suivant passe. */
function Twice() {
  const tries = useRef(0);
  const send = (email: string) => {
    tell(email);
    tries.current += 1;
    return new Promise((done, fail) => setTimeout(tries.current === 1 ? fail : done, 200));
  };
  return <UnfoldCta action="Recevoir l’accès" note="Un message par numéro." onSubmit={send} />;
}
function Page() {
  const main = useRef<HTMLAnchorElement>(null);
  const end = useRef<HTMLDivElement>(null);
  return (
    <div>
      <a ref={main} id="main" href="#reserver">Réserver</a>
      <div className="h-[1600px]" />
      <a id="low" href="#bas">Un lien plus bas</a>
      <div className="h-[1600px]" />
      <div ref={end} id="prices" className="h-[500px]">Les prix</div>
      <StickyCta watch={main} until={end} action={{ label: "Réserver", href: "#reserver" }} onDismiss={() => tell("fermé")}>
        Une chaise en cinq jours
      </StickyCta>
    </div>
  );
}
const Ticket = ({ answer }: { answer: () => Promise<TicketAnswer | null> }) => <WaitlistTicket title="La nuit des observatoires" text="Le programme avant tout le monde." stub="Printemps 2027" onJoin={answer} />;
function Trial({ days, reminder }: { days: number; reminder?: number }) {
  const [asked, setAsked] = useState("");
  return (
    <>
      <p id="value">{asked}</p>
      <TrialCta price={{ month: 12, year: 120 }} trialDays={days} reminder={reminder} maxSeats={3} today="2026-12-25" onStart={(choice) => setAsked(JSON.stringify(choice))} />
    </>
  );
}

export const cta: Scenes = {
  unfold: () => <Twice />,
  "unfold-throws": () => (
    <UnfoldCta
      action="Recevoir l’accès"
      onSubmit={() => {
        throw new Error("hors ligne");
      }}
    />
  ),
  ticket: () => <Ticket answer={() => Promise.resolve({ place: 1214, code: "NO-7K2" })} />,
  "ticket-bare": () => <Ticket answer={() => Promise.resolve(null)} />,
  "ticket-lost": () => <Ticket answer={() => Promise.reject(new Error("hors ligne"))} />,
  sticky: () => <Page />,
  trial: () => <Trial days={14} />,
  "trial-short": () => <Trial days={2} />,
  "trial-none": () => <Trial days={0} />,
  download: () => <DownloadCta builds={BUILDS} onDownload={tell} />,
  split: () => (
    <SplitCta
      label="Vous êtes ici pour"
      other={{ label: "Juste regarder", href: "#visite" }}
      sides={[
        { id: "a", title: "Je cherche un atelier", text: "Trente à deux cents mètres carrés, avec l’eau, la force et la lumière du nord.", action: "Voir les plans", href: "#plans" },
        { id: "b", title: "Le mien est vide", text: "Une semaine ou une saison. Vous gardez la clé, et le choix de qui entre.", action: "Le proposer", href: "#proposer" },
      ]}
    />
  ),
};
