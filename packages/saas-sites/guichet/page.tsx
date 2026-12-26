"use client";

import { useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { EndBand, FootGiant } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Tabs } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavCorner } from "../kit/nav";
import { Dial, Flip, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanVersus } from "../kit/plans";
import { useTour } from "../kit/play";
import { ProofBand } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#fdeee9",
  ink: "#2b0f0a",
  soft: "#75463b",
  line: "#f0cfc5",
  tint: "#c9341d",
  onTint: "#ffffff",
  display: "'Public Sans Variable', 'Public Sans', sans-serif",
  text: "'Public Sans Variable', 'Public Sans', sans-serif",
  round: 14,
  press: 10,
  weight: 780,
  track: -0.045,
  lead: 1.02,
  size: 3.5,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";

const PAINTS = [["Tomate", "#c9341d"], ["Bleu de Prusse", "#1b4f8f"], ["Sapin", "#1d6b47"], ["Encre", "#2b0f0a"]] as const;
const DOORS = [["courriel", "Un lien par courriel"], ["cle", "Une clé d’accès"], ["maison", "Le compte de l’entreprise"]] as const;
type Door = (typeof DOORS)[number][0];

/** La carte de connexion, telle que vos utilisateurs la verront. */
function Card({ round, paint, doors, onEnter }: { round: number; paint: string; doors: Door[]; onEnter: (name: string) => void }) {
  const enter = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const typed = String(new FormData(event.currentTarget).get("mail") ?? "");
    onEnter(typed.split("@")[0]?.replace(/[._-]+/g, " ").trim() || "Vous");
  };
  return (
    <form onSubmit={enter} className="grid gap-3 border border-[#e6e1df] bg-[#fff] p-5 text-[#2b0f0a] shadow-[0_18px_40px_-22px_rgb(43_15_10/0.7)] transition-[border-radius] duration-200" style={{ borderRadius: round * 1.4, "--tint": paint } as CSSProperties}>
      <p className="text-[1.25rem] font-bold">Entrer chez Botte &amp; Fils</p>
      {doors.includes("courriel") && (
        <>
          <label className="text-[0.9375rem] font-semibold">Votre courriel<input name="mail" type="email" required placeholder="camille@exemple.fr" autoComplete="off" className={join(RING, "mt-1.5 block h-11 w-full border border-[#cfc6c3] px-3 text-[1rem] font-normal placeholder:text-[#7a6a65]")} style={{ borderRadius: round }} /></label>
          <button type="submit" className={join(RING, "min-h-11 cursor-pointer bg-(--tint) px-4 text-[0.9375rem] font-bold text-[#fff] transition-[background-color,border-radius] duration-200")} style={{ borderRadius: round }}>Recevoir mon lien</button>
        </>
      )}
      {doors.filter((door) => door !== "courriel").map((door) => (
        <button key={door} type="submit" formNoValidate className={join(RING, "flex min-h-11 cursor-pointer items-center justify-center gap-2 border border-[#cfc6c3] px-4 text-[0.9375rem] font-semibold transition-[border-radius] duration-200")} style={{ borderRadius: round }}>{door === "cle" ? "Toucher ma clé d’accès" : "Continuer avec l’entreprise"}</button>
      ))}
      {doors.length === 0 && <p className="text-[0.9375rem]">Aucune porte ouverte&nbsp;: personne n’entre. Rallumez-en une.</p>}
    </form>
  );
}

/** Le guichet : une vitre percée, un comptoir, et la fente d'où sort le ticket. */
function Counter({ ticket, children }: { ticket: { n: number; who: string; at: string } | null; children: ReactNode }) {
  return (
    <div className="relative mx-auto w-full max-w-[27rem]">
      <style href="guichet" precedence="low">{"@keyframes guichet-ticket{from{translate:0 -102%}60%{translate:0 -30%}72%{translate:0 -34%}to{translate:0 0}}"}</style>
      <div className="relative rounded-t-[13.5rem] bg-(--tint) px-5 pt-5 sm:px-6 sm:pt-6">
        <div className="relative overflow-hidden rounded-t-[12rem] bg-[#ffd9cd] px-4 pt-24 pb-8 sm:px-8">
          <span aria-hidden className="absolute inset-x-0 top-9 mx-auto size-11 bg-[radial-gradient(circle,#c9341d_0_2.6px,transparent_3px)] bg-size-[11px_11px] [clip-path:circle(50%)]" />
          <span aria-hidden className="pointer-events-none absolute -inset-y-10 start-[12%] w-16 rotate-[18deg] bg-[#fff] opacity-45" />
          <span aria-hidden className="pointer-events-none absolute -inset-y-10 start-[36%] w-5 rotate-[18deg] bg-[#fff] opacity-45" />
          <div className="relative">{children}</div>
        </div>
      </div>
      <div className="relative -mx-3 h-12 rounded-[8px] bg-(--ink) sm:-mx-5"><span aria-hidden className="absolute inset-x-[16%] top-1/2 h-2 -translate-y-1/2 rounded-full bg-[#000]" /></div>
      <div aria-live="polite" className="mx-auto -mt-6 h-40 w-[62%] overflow-hidden">
        {ticket && (
          <div key={ticket.n} className="animate-[guichet-ticket_1.1s_cubic-bezier(0.3,0.7,0.2,1)_both] bg-[#fff8f0] px-5 pt-8 pb-7 text-center shadow-[0_14px_24px_-16px_rgb(43_15_10/0.8)] [mask:conic-gradient(from_135deg_at_top,#000_90deg,#0000_0)_bottom/14px_51%_repeat-x,linear-gradient(#000_0_0)_top/100%_calc(100%-7px)_no-repeat] motion-reduce:animate-none">
            <p className="text-[2rem] leading-none font-black tabular-nums">{ticket.n}</p>
            <p className="mt-2 truncate font-semibold capitalize">{ticket.who}</p>
            <p className="text-[0.9375rem] text-(--soft)">Entrée à {ticket.at}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function Desk() {
  const host = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(10);
  const [paint, setPaint] = useState<string>(PAINTS[0][1]);
  const [doors, setDoors] = useState<Door[]>(["courriel", "cle"]);
  const [ticket, setTicket] = useState<{ n: number; who: string; at: string } | null>(null);
  const enter = (who: string) => setTicket((last) => ({ n: (last?.n ?? 480) + 1, who, at: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) }));
  const toggle = (door: Door) => (on: boolean) => setDoors((all) => DOORS.map(([key]) => key).filter((key) => (key === door ? on : all.includes(key))));
  useTour(host, [
    [1200, () => setRound(22)],
    [900, () => setPaint(PAINTS[1][1])],
    [900, () => toggle("maison")(true)],
    [1000, () => enter("Camille")],
  ], 0.2);
  const code = `<Guichet\n  coins={${round}}\n  couleur="${paint}"\n  portes={[${doors.map((door) => `"${door}"`).join(doors.length > 2 ? ",\n    " : ", ")}]}\n/>`;
  return (
    <div ref={host} data-part="demo" id="demo" className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
      <Counter ticket={ticket}><Card round={round} paint={paint} doors={doors} onEnter={enter} /></Counter>
      <div className="grid content-start gap-5">
        <Dial label="Coins" shown={`${round}\u00a0px`} value={round} min={0} max={22} onChange={setRound} />
        <fieldset>
          <legend className="text-[0.9375rem]">Couleur</legend>
          <div className="mt-2 flex gap-3">
            {PAINTS.map(([name, value]) => (
              <label key={value} className={join("relative size-11 cursor-pointer rounded-full border-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-(--ink)", paint === value ? "border-(--card) ring-2 ring-(--ink)" : "border-(--paper)")} style={{ background: value }}>
                <input type="radio" name="guichet-couleur" checked={paint === value} onChange={() => setPaint(value)} aria-label={name} className="absolute inset-0 cursor-pointer appearance-none rounded-full outline-none" />
              </label>
            ))}
          </div>
        </fieldset>
        <div>{DOORS.map(([door, label]) => <Flip key={door} label={label} on={doors.includes(door)} onChange={toggle(door)} className="border-b border-(--line)" />)}</div>
        <pre tabIndex={0} role="region" aria-label="Le code qui donne cette carte" className={join(RING, CODE, "overflow-x-auto rounded-(--press) bg-(--ink) p-4 text-[0.875rem] leading-relaxed text-[#ffe9e2] [scrollbar-width:thin]")}>{code}</pre>
      </div>
    </div>
  );
}

const People = () => (
  <ul className="grid gap-px overflow-hidden rounded-(--round) border border-(--line) bg-(--line)">
    {[["Camille Roux", "Paris, il y a 2\u00a0min", true], ["Idriss Benali", "Lille, hier", true], ["Compte inconnu", "Trois essais ratés, bloqué", false]].map(([who, what, fine]) => (
      <li key={String(who)} className="flex items-center gap-4 bg-(--paper) px-5 py-4"><span className={join("flex size-9 items-center justify-center rounded-full", fine ? "bg-(--card)" : "bg-(--tint) text-(--on-tint)")}><Glyph name={fine ? "check" : "cross"} /></span><span><b className="font-semibold">{who}</b><br /><span className="text-(--soft)">{what}</span></span></li>
    ))}
  </ul>
);
function Roles() {
  const [role, setRole] = useState(1);
  const rights = [["Lire une facture", 0], ["Corriger une facture", 1], ["Inviter quelqu’un", 2], ["Fermer le compte", 2]] as const;
  const roles = ["Lecture", "Comptable", "Direction"];
  return (
    <div className="rounded-(--round) border border-(--line) bg-(--paper) p-6">
      <Dial label="Camille est" shown={roles[role] ?? ""} value={role} min={0} max={2} onChange={setRole} />
      <ul className="mt-4 grid gap-2">{rights.map(([right, from]) => <li key={right} className={join("relative flex items-center gap-3 rounded-(--press) px-4 py-3 transition-colors duration-200", role >= from ? "bg-(--card) font-semibold" : "text-(--soft)")}><Glyph name={role >= from ? "check" : "minus"} className={role >= from ? "text-(--tint)" : ""} />{right}<span className="sr-only">{role >= from ? ", permis" : ", refusé"}</span></li>)}</ul>
    </div>
  );
}
const Devices = () => (
  <div className="grid gap-3 sm:grid-cols-2">
    {[["Ordinateur du bureau", "Ouverte depuis lundi"], ["Téléphone", "Ouverte ce matin"], ["Tablette prêtée", "Fermée à distance"], ["Navigateur du train", "Fermée après 30\u00a0min"]].map(([what, state], i) => (
      <div key={what} className={join("rounded-(--round) border p-5", i < 2 ? "border-(--tint) bg-(--card)" : "border-dashed border-(--line)")}><p className="font-semibold">{what}</p><p className="mt-1 text-(--soft)">{state}</p></div>
    ))}
  </div>
);

export function GuichetPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-(--tint)"><path d="M3 21V12a9 9 0 0118 0v9zM7 17h10v-5a5 5 0 00-10 0z" fillRule="evenodd" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavCorner name="Guichet" mark={mark} links={[["Le comptoir", "#demo"], ["Derrière la vitre", "#fonctions"], ["Faire ou prendre", "#tarifs"], ["Questions", "#questions"]]} act={["Ouvrir un guichet", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-26 pb-(--air) sm:px-8 lg:px-12">
          <div className="mx-auto grid max-w-(--wide) gap-12 xl:grid-cols-[1fr_1.45fr] xl:gap-14">
            <div className="self-center">
              <h1 className="text-[clamp(3rem,6.6vw,5.25rem)] leading-[0.95] font-(--title-weight) tracking-[-0.055em]">Bonjour, c’est pour entrer</h1>
              <Lead className="mt-6">Guichet accueille vos utilisateurs, vérifie qui ils sont et leur donne le bon badge. Vous collez une balise, il tient le comptoir.</Lead>
              <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Ouvrir un guichet</Go><Go kind="bare" href="#tarifs">Le faire soi-même&nbsp;?</Go></p>
            </div>
            <Desk />
          </div>
        </section>
        <ProofBand names={["Botte & Fils", "Musée des Phares", "Cantine Mobile", "Notaires Réunis", "École du Soir", "Fournil Ramon"]} note="Clients d’exemple&nbsp;: ces maisons n’existent pas." />
        <Tabs
          tone="card"
          title="Derrière la vitre"
          items={[
            { title: "Qui est là, qui insiste", text: "Un mot de passe essayé trois fois ferme la porte dix minutes. La personne reçoit un courriel, vous aussi si vous le voulez.", figure: <People /> },
            { title: "Chacun son badge", text: "Des rôles que vous nommez, vérifiés par le serveur à chaque demande, jamais seulement par l’écran.", figure: <Roles /> },
            { title: "Une session se ferme de loin", text: "Un appareil perdu se déconnecte depuis un autre, en un geste, et la clé qu’il gardait ne vaut plus rien.", figure: <Devices /> },
          ]}
        />
        <PlanVersus
          title="Le faire soi-même, ou le prendre"
          lead="Un formulaire de connexion se code en une après-midi. Le reste, moins."
          sides={["À la main", "Avec Guichet"]}
          rows={[
            ["Mots de passe", "Les hacher, les saler, suivre les recommandations quand elles changent", "Fait, et relu chaque année par un cabinet extérieur"],
            ["Clés d’accès", "Lire la norme, essayer sur chaque téléphone", "Une ligne à ajouter"],
            ["Oubli du mot de passe", "Un courriel, un lien qui expire, un écran, ses cas d’erreur", "Compris, à vos couleurs"],
            ["Prix", "Votre temps, puis celui de la personne qui reprendra le code", "0\u00a0€ jusqu’à 5\u00a0000 personnes par mois, 25\u00a0€ au-delà, puis 2 centimes chacune"],
          ]}
          foot={<Go href="#debut" className="mt-8">Ouvrir un guichet</Go>}
        />
        <Part name="extra" tone="ink" inner="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
          <Title className="text-[clamp(2.25rem,5.4vw,4.5rem)]!">Une clé d’accès ne se devine pas, ne se recopie pas, ne se donne pas au téléphone</Title>
          <div className="grid gap-5 text-[1.125rem] leading-relaxed text-(--soft)">
            <p>Votre appareil garde un secret et signe la demande. Le site ne reçoit que la signature&nbsp;: il n’a rien à perdre, et un faux site n’a rien à voler.</p>
            <p>Guichet la propose à la deuxième visite, quand la personne sait pourquoi elle revient. Elle garde toujours une autre porte.</p>
          </div>
        </Part>
        <FaqSplit
          title="Au suivant"
          items={[
            ["Où sont gardées les adresses de mes utilisateurs\u00a0?", "Dans l’Union européenne, chiffrées. Vous pouvez les exporter à tout moment, empreintes de mots de passe comprises, pour partir sans que personne ait à se réinscrire."],
            ["Et si Guichet tombe en panne\u00a0?", "Les personnes déjà entrées le restent\u00a0: leur badge se vérifie chez vous, sans nous appeler. Seules les nouvelles entrées attendent."],
            ["Puis-je changer les mots de l’écran\u00a0?", "Tous. Et vous pouvez n’utiliser que les fonctions, avec vos propres écrans."],
            ["Combien de temps pour l’installer\u00a0?", "Une balise et deux clés à copier. La plupart des équipes y passent une matinée, surtout à choisir la couleur."],
          ]}
        />
        <EndBand title="Le guichet est ouvert" lead="Cinq mille personnes par mois passent sans payer, et vous non plus." act={["Ouvrir un guichet", "#haut"]} second={["Revoir le comptoir", "#demo"]} />
      </main>
      <FootGiant name="Guichet" links={[["Le comptoir", "#demo"], ["Derrière la vitre", "#fonctions"], ["Faire ou prendre", "#tarifs"]]} note="Page de démonstration. Guichet, ses clients et ses tarifs sont imaginaires. Rien de ce que vous tapez au comptoir ne quitte cette page." />
    </div>
  );
}
