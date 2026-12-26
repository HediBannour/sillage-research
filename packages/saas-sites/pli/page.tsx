"use client";

import { useEffect, useRef, useState } from "react";
import { EndQuiet, FootColumns } from "../kit/end";
import { FaqTalk } from "../kit/faq";
import { Spec } from "../kit/features";
import { dressed, join, type Look } from "../kit/look";
import { NavPill } from "../kit/nav";
import { Act, Flip, Glyph, Lead, Part, Title } from "../kit/parts";
import { PlanSingle } from "../kit/plans";
import { useTour } from "../kit/play";
import { ProofNames } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f4f4f4",
  ink: "#000000",
  soft: "#4d4d4d",
  line: "#d4d4d4",
  tint: "#000000",
  onTint: "#ffffff",
  display: "'Jost Variable', Jost, sans-serif",
  text: "'Jost Variable', Jost, sans-serif",
  round: 2,
  press: 2,
  weight: 460,
  track: -0.045,
  lead: 1,
  size: 4,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";
/** Le liseré des lettres « par avion » : la seule couleur de la page. */
const AIR = "repeating-linear-gradient(-45deg,#d7263d 0 14px,#fff 14px 28px,#1f4fbf 28px 42px,#fff 42px 56px)";

/** Où en est la lettre : ouverte, pliée, glissée, fermée, partie, arrivée. */
const STAGES = ["flat", "folded", "slipped", "sealed", "gone", "back"] as const;
const PACE = [0, 60, 900, 1650, 2350, 3300];
const NEWS = [["Remise au facteur", "tout de suite"], ["Acceptée par sa boîte", "0,8\u00a0s"], ["Ouverte", "2\u00a0min"], ["Lien suivi", "2\u00a0min"]] as const;

function Letter({ to, about }: { to: string; about: string }) {
  return (
    <div className="flex h-full flex-col bg-[#fff] p-5 text-[0.875rem] leading-snug text-[#000]">
      <p className="text-(--soft)">À {to}</p>
      <p className="mt-1 text-[1.125rem] font-semibold">{about.trim() || "Sans objet"}</p>
    </div>
  );
}

function Post() {
  const host = useRef<HTMLDivElement>(null);
  const [to, setTo] = useState("nour@exemple.fr");
  const [about, setAbout] = useState("Votre commande est partie");
  const [stage, setStage] = useState(0);
  const [news, setNews] = useState(0);
  const runs = useRef<number[]>([]);
  const [stuck, setStuck] = useState(false);
  const send = () => {
    runs.current.forEach(window.clearTimeout);
    setNews(0);
    setStage(0);
    // Sans adresse, la lettre ne part pas : le facteur le dit au lieu de faire semblant.
    const wrong = !/^\S+@\S+\.\S+$/.test(to.trim());
    setStuck(wrong);
    if (wrong) return;
    runs.current = [...PACE.map((at, i) => window.setTimeout(() => setStage(i), at)), ...NEWS.map((_, i) => window.setTimeout(() => setNews(i + 1), 2500 + i * 650)), window.setTimeout(() => setStage(0), 4000)];
  };
  useEffect(() => () => runs.current.forEach(window.clearTimeout), []);
  useTour(host, [
    [1100, send],
    [6200, () => setAbout("Le colis attend au relais")],
    [900, send],
  ], 0.3);
  const now = STAGES[stage] ?? "flat";
  const after = (step: (typeof STAGES)[number]) => STAGES.indexOf(now) >= STAGES.indexOf(step);
  const field = "min-w-0 flex-1 border-b border-dashed border-[#8c8c8c] bg-transparent text-[1rem] text-[#fff] focus-visible:border-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff] lg:text-[1.0625rem]";
  return (
    <div ref={host} data-part="demo" id="demo" className="grid items-stretch gap-px bg-(--ink) lg:grid-cols-[1.1fr_1fr]">
      <div className={join(CODE, "flex min-w-0 flex-col justify-between gap-8 bg-[#000] p-6 text-[1rem] leading-9 text-[#fff] sm:p-9 lg:text-[1.0625rem] lg:leading-10")}>
        <div className="min-w-0">
          <p><span className="text-[#a6a6a6]">await</span> pli.envoyer({"{"}</p>
          <p className="ps-5">de: <span className="text-[#ffb3bd]">&quot;La boutique &lt;bonjour@exemple.fr&gt;&quot;</span>,</p>
          <label className="flex gap-2 ps-5">à: <input value={to} onChange={(e) => (setTo(e.currentTarget.value), setStuck(false))} aria-label="Adresse de la personne" spellCheck={false} className={field} />,</label>
          <label className="flex gap-2 ps-5">objet: <input value={about} onChange={(e) => setAbout(e.currentTarget.value)} aria-label="Objet du message" className={field} />,</label>
          <p className="ps-5">corps: <span className="text-[#b9cdfb]">&lt;Expedition colis={"{"}4812{"}"} /&gt;</span>,</p>
          <p>{"}"});</p>
        </div>
        <div className="font-['Jost_Variable',Jost,sans-serif] leading-snug">
          <Act onClick={send} className="w-full bg-[#fff]! text-[#000]! text-[1.0625rem]!">Envoyer</Act>
          <p role="status" className={join("text-[#ffb3bd]", stuck && "mt-3")}>{stuck && "Il manque une adresse complète\u00a0: la lettre reste sur le comptoir."}</p>
        </div>
      </div>
      <div className="flex min-w-0 flex-col justify-between overflow-hidden bg-(--card) p-6 sm:p-9">
        <div aria-hidden className={join("relative mx-auto mt-24 h-44 w-full max-w-[20rem] [perspective:900px] transition-[translate,rotate,opacity] motion-reduce:transition-none", now === "gone" ? "translate-x-[150%] -rotate-6 opacity-0 duration-800 ease-[cubic-bezier(0.6,0,0.9,0.5)]" : now === "back" ? "-translate-x-[60%] opacity-0 duration-0" : "duration-600 ease-[cubic-bezier(0.2,0.8,0.2,1)]")}>
          {/* Du fond vers l'avant : le dos, le rabat ouvert, la lettre, la poche. Fermé, le rabat repasse devant. */}
          <div className="absolute inset-0 border border-(--ink) bg-[#e9e9e9]" />
          <div className={join("absolute inset-x-4 top-0 z-10 [transform-style:preserve-3d] transition-[translate,scale] duration-700 ease-[cubic-bezier(0.5,0,0.2,1)]", after("slipped") && now !== "back" ? "translate-y-3 scale-[0.96]" : "-translate-y-20")}>
            <div className="h-20 border border-(--line) bg-[#fff] shadow-[0_8px_20px_-14px_#000]"><Letter to={to} about={about} /></div>
            <div className={join("h-14 origin-top border border-t-0 border-(--line) bg-[#fff] transition-transform duration-600 ease-[cubic-bezier(0.5,0,0.2,1)]", after("folded") && now !== "back" ? "[transform:rotateX(-176deg)]" : "")}><span className="mx-5 mt-3 block h-1.5 rounded-full bg-(--line)" /><span className="mx-5 mt-2.5 block h-1.5 w-1/2 rounded-full bg-(--line)" /></div>
          </div>
          <svg viewBox="0 0 320 176" preserveAspectRatio="none" className="absolute inset-0 z-10 size-full fill-[#fff] stroke-(--ink)" strokeWidth="1.2"><path d="M.6.6 160 104 319.4.6V175.4H.6z" /><path d="M.6 175.4 128 84M319.4 175.4 192 84" fill="none" /></svg>
          <svg viewBox="0 0 320 112" preserveAspectRatio="none" className={join("absolute inset-x-0 top-0 h-28 w-full origin-top fill-[#fff] stroke-(--ink) transition-transform duration-500 ease-[cubic-bezier(0.5,0,0.2,1)]", after("sealed") && now !== "back" ? "z-20" : "z-0 [transform:rotateX(178deg)]")} strokeWidth="1.2"><path d="M.6.6 160 110 319.4.6z" /></svg>
          <div className="absolute inset-x-0 bottom-0 z-10 h-3" style={{ background: AIR }} />
        </div>
        <ol aria-live="polite" className="mt-10 grid gap-1 text-[1.0625rem]">
          {NEWS.map(([what, when], i) => <li key={what} className={join("flex items-center justify-between gap-4 border-b border-(--line) py-2 transition-colors duration-300", news <= i && "text-(--soft)")}><span className="flex items-center gap-2.5">{news > i ? <Glyph name="check" /> : <span aria-hidden className="size-[1.25em]" />}{what}</span><span className="tabular-nums">{news > i ? when : "…"}</span></li>)}
        </ol>
      </div>
    </div>
  );
}

/** Trois lignes dans la zone du domaine, et ce qu'une boîte de réception en conclut. */
function Papers() {
  const [spf, setSpf] = useState(true);
  const [dkim, setDkim] = useState(false);
  const [dmarc, setDmarc] = useState(false);
  const proven = spf || dkim;
  const verdict = proven && dmarc ? ["Tout droit dans la boîte", "Le domaine est prouvé, et vous avez dit quoi faire des imitations."] : proven ? ["Reçue, sans garantie", "On sait d’où elle vient. Mais rien n’interdit à un autre de signer de votre nom."] : ["Probablement écartée", dmarc ? "Vous demandez de refuser ce qui n’est pas prouvé, et vous ne prouvez rien." : "Personne ne peut dire qui a écrit cette lettre."];
  return (
    <div className="grid gap-8 sm:grid-cols-2">
      <div className="divide-y divide-(--line) border-y border-(--line)">
        <Flip label={<><b className="font-semibold">SPF</b><br /><span className="text-(--soft)">Qui a le droit d’expédier</span></>} on={spf} onChange={setSpf} className="py-3" />
        <Flip label={<><b className="font-semibold">DKIM</b><br /><span className="text-(--soft)">Une signature sur la lettre</span></>} on={dkim} onChange={setDkim} className="py-3" />
        <Flip label={<><b className="font-semibold">DMARC</b><br /><span className="text-(--soft)">La consigne en cas de doute</span></>} on={dmarc} onChange={setDmarc} className="py-3" />
      </div>
      <div aria-live="polite" className="flex min-h-52 flex-col justify-end border-8 border-transparent bg-(--card) p-5" style={{ borderImage: `${AIR} 8` }}>
        <p className="text-[1.625rem] leading-tight font-medium">{verdict[0]}</p>
        <p className="mt-2 text-[1.0625rem] leading-relaxed text-(--soft)">{verdict[1]}</p>
      </div>
    </div>
  );
}

export function PliPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-(--ink) stroke-2"><path d="M2 5h20v14H2zM2 5l10 8L22 5" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <div aria-hidden className="h-2" style={{ background: AIR }} />
      <NavPill name="Pli" mark={mark} links={[["Envoyer", "#demo"], ["Les papiers", "#fonctions"], ["Le prix", "#tarifs"], ["Questions", "#questions"]]} act={["Prendre une clé", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-14 pb-(--air) sm:px-8 sm:pt-20 lg:px-12">
          <div className="mx-auto max-w-(--wide)">
            <div className="grid items-end gap-8 lg:grid-cols-[1.7fr_1fr]">
              <h1 className="text-[clamp(3.25rem,10vw,8.5rem)] leading-[1.06] font-(--title-weight) tracking-[-0.06em]">Du code qui part par la poste</h1>
              <div className="pb-3"><Lead className="text-[1.25rem]!">Six lignes, et la lettre est dans la boîte. Pli envoie les messages que votre logiciel doit à ses clients&nbsp;: un reçu, un lien, une mauvaise nouvelle bien dite.</Lead></div>
            </div>
            <div className="mt-12"><Post /></div>
          </div>
        </section>
        <ProofNames say="Ils confient leurs reçus au facteur" names={["Boutique Halo", "Taxi Mimosa", "Billets Ravel", "Chèvre & Chou", "Dépôt Nord"]} note="Expéditeurs d’exemple&nbsp;: ces entreprises n’existent pas." />
        <Part name="extra" tone="card" inner="grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
          <div>
            <Title>Une lettre sans papiers n’arrive pas</Title>
            <Lead className="mt-5">Une boîte de réception vérifie trois lignes de votre domaine avant de lire quoi que ce soit. Essayez de les retirer.</Lead>
          </div>
          <Papers />
        </Part>
        <Spec
          title="Dans la sacoche"
          items={[
            { title: "Des lettres en composants", text: "Vous écrivez vos messages comme vos écrans. Pli en tire la version riche et la version en texte seul, toujours les deux." },
            { title: "Un essai qui ne part pas", text: "Une clé d’essai fait tout, sauf déranger quelqu’un. Vous lisez la lettre telle qu’une boîte l’afficherait." },
            { title: "Des nouvelles, à votre porte", text: "Remise, retour, plainte\u00a0: chaque évènement arrive sur votre serveur, signé, et repart s’il ne répond pas." },
            { title: "Une seule fois", text: "Donnez un numéro à la lettre. Si votre serveur la renvoie par erreur, Pli la reconnaît et la garde." },
            { title: "À l’heure dite", text: "Demain à neuf heures, à l’heure de la personne. Une lettre programmée s’annule jusqu’à la dernière seconde." },
          ]}
        />
        <PlanSingle tone="ink" title="Le timbre" price="0,04&nbsp;c" per="par lettre remise, et rien d’autre" lead="Pas de formule, pas de palier. Les trois mille premières lettres du mois sont offertes, tous les mois." points={["40 centimes les mille lettres", "Une lettre refusée n’est pas comptée", "Journal gardé trente jours"]} act="Prendre une clé" />
        <FaqTalk
          title="Courrier des lecteurs"
          items={[
            ["Puis-je envoyer une lettre d’information\u00a0?", "Pas ici. Pli porte ce qu’une personne attend\u00a0: un reçu, une alerte, un lien. Mélanger les deux abîme la réputation de votre domaine."],
            ["Une «\u00a0ouverture\u00a0», c’est fiable\u00a0?", "À peu près. Beaucoup de boîtes chargent les images à la place de la personne. Nous l’affichons, avec cette réserve, et vous pouvez la couper."],
            ["Que devient le contenu de mes lettres\u00a0?", "Il s’efface au bout de trente jours, ou dès la remise si vous le demandez. Les adresses ne servent à rien d’autre qu’à livrer."],
            ["Et si l’adresse est fausse\u00a0?", "La boîte la refuse, vous le savez dans la seconde, et Pli n’écrira plus à cette adresse avant que vous ne la corrigiez."],
          ]}
        />
        <EndQuiet title="La levée est dans une minute" act={["Prendre une clé d’essai", "#haut"]} />
      </main>
      <FootColumns name="Pli" mark={mark} line="Le courrier de vos logiciels." links={[["Envoyer", "#demo"], ["Les papiers", "#fonctions"], ["Le prix", "#tarifs"]]} note="Page de démonstration. Pli, ses clients, ses prix et ses délais sont imaginaires, et aucune lettre ne part vraiment. Les trois papiers existent&nbsp;: ce sont les normes SPF, DKIM et DMARC, dont les effets sont ici simplifiés." />
    </div>
  );
}
