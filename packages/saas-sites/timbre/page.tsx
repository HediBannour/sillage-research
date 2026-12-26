"use client";

import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { EndField, FootGiant } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Columns } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavBar } from "../kit/nav";
import { Dial, Glyph, Lead, Part, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#fbeef2",
  ink: "#26030f",
  soft: "#6f4553",
  line: "#efcbd6",
  tint: "#c2185a",
  onTint: "#ffffff",
  display: "'Syne Variable', Syne, sans-serif",
  text: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  round: 28,
  press: 999,
  weight: 700,
  track: -0.035,
  lead: 1,
  size: 3.75,
};

/** La force de chaque lettre dans la bouche : une voyelle ouverte porte loin, un « p » se tait avant d'éclater. */
const LOUD: Record<string, number> = { a: 1, à: 1, â: 1, o: 0.92, ô: 0.95, é: 0.84, è: 0.88, ê: 0.88, i: 0.7, y: 0.66, u: 0.74, ù: 0.74, e: 0.6, r: 0.5, l: 0.48, m: 0.44, n: 0.44, j: 0.4, v: 0.36, z: 0.36, s: 0.32, f: 0.28, c: 0.24, g: 0.24, h: 0.2, d: 0.17, b: 0.17, q: 0.14, k: 0.14, t: 0.12, p: 0.1, x: 0.24, w: 0.4 };
const force = (letter: string) => LOUD[letter.toLowerCase()] ?? (/[.,;:!?…]/.test(letter) ? 0 : /\s/.test(letter) ? 0.05 : 0.5);
const wave = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
/** L'empreinte d'une phrase : `many` traits, chacun à la hauteur de la lettre qu'il traverse. */
function print(text: string, many: number, pitch: number) {
  const letters = [...(text.trim() || " ")];
  return Array.from({ length: many }, (_, i) => {
    const at = (i / many) * letters.length;
    const here = force(letters[Math.floor(at)] ?? " ");
    const next = force(letters[Math.floor(at) + 1] ?? " ");
    const f = at - Math.floor(at);
    return (here + (next - here) * f * f * (3 - 2 * f)) * (0.72 + 0.28 * wave(i * pitch + letters.length));
  });
}
interface Manner { rate: number; pitch: number }

/** L'anneau : la phrase fait un tour, et la lecture l'allume. La tête de lecture vit hors de React : elle bouge à chaque image. */
function Ring({ text, manner: { rate, pitch }, headRef, onWord, className, many = 220, ink = "#c2185a" }: { text: string; manner: Manner; headRef: RefObject<number>; onWord?: (word: string) => void; className?: string; many?: number; ink?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const said = useRef("");
  useDrawing(host, (c, { width: w, height: h, delta, still }) => {
    const size = Math.min(w, h);
    const line = text.trim();
    const letters = Math.max(1, line.length);
    const going = headRef.current < 1;
    if (going) headRef.current = still ? 1 : Math.min(1, headRef.current + (delta * rate * 15) / letters);
    const head = headRef.current;
    const passed = line.slice(0, Math.floor(head * letters) + 1).split(/\s+/).length - 1;
    const word = going ? (line.split(/\s+/)[passed] ?? "") : "";
    if (word !== said.current) onWord?.((said.current = word));
    c.translate(w / 2, h / 2);
    c.lineCap = "round";
    c.strokeStyle = ink;
    const inner = size * 0.27;
    const reach = size * 0.22;
    print(text, many, pitch).forEach((loud, i) => {
      const part = i / many;
      const a = part * Math.PI * 2 - Math.PI / 2;
      // Autour de la tête, les traits se soulèvent : la voix passe là.
      const near = going ? Math.exp(-(((part - head) * 26) ** 2)) : 0;
      const long = Math.max(size * 0.006, loud * reach * (0.62 + near * 0.55));
      const wide = inner - long * 0.34 * pitch;
      c.lineWidth = Math.max(1.4, ((size * Math.PI) / many) * 0.36);
      c.globalAlpha = !going || part <= head ? 1 : 0.28;
      c.beginPath();
      c.moveTo(Math.cos(a) * wide, Math.sin(a) * wide);
      c.lineTo(Math.cos(a) * (inner + long), Math.sin(a) * (inner + long));
      c.stroke();
    });
    return going;
  });
  return <div ref={host} aria-hidden className={join("relative aspect-square", className)} />;
}

const MOODS: readonly (Manner & { name: string; line: string; ink: string; paper: string })[] = [
  { name: "Odile", line: "Posée, un peu grave", rate: 0.9, pitch: 0.8, ink: "#1d4e6b", paper: "#dcebf2" },
  { name: "Balthazar", line: "Pressé, jamais essoufflé", rate: 1.5, pitch: 1, ink: "#9a3a10", paper: "#fbe3cf" },
  { name: "Mirabelle", line: "Claire, presque chantée", rate: 1.05, pitch: 1.5, ink: "#7a6200", paper: "#fbf2c4" },
  { name: "Anselme", line: "Bas, comme une confidence", rate: 0.75, pitch: 0.6, ink: "#2d5a35", paper: "#dcefdc" },
];
const FIRST = "Le dernier train pour la mer part voie neuf.";
/** Une voix de l'appareil dans la langue de la page. De préférence une voix installée : rien ne part sur le réseau. */
function voiceHere() {
  const tongue = (document.documentElement.lang || "fr").slice(0, 2);
  const all = window.speechSynthesis?.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith(tongue)) ?? [];
  return all.find((voice) => voice.localService) ?? all[0];
}

function Booth() {
  const host = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(FIRST);
  const [voice, setVoice] = useState<Manner>({ rate: 1, pitch: 1 });
  const headRef = useRef(1);
  const [going, setGoing] = useState(false);
  const [word, setWord] = useState("");
  const [mute, setMute] = useState(false);
  useEffect(() => {
    // La liste des voix arrive souvent en retard : on la demande une première fois pour qu'elle soit prête au clic.
    window.speechSynthesis?.getVoices();
    return () => window.speechSynthesis?.cancel();
  }, []);
  /** Ce que l'appareil dit en ce moment : l'anneau finit souvent avant la voix, et le bouton doit pouvoir l'arrêter. */
  const live = useRef<SpeechSynthesisUtterance | null>(null);
  const rest = () => {
    live.current = null;
    headRef.current = 1;
    setGoing(false);
  };
  const quiet = () => {
    rest();
    window.speechSynthesis?.cancel();
  };
  /** `aloud` seulement après un geste : une page ne parle pas sans qu'on le lui demande. */
  const say = (aloud: boolean, how = voice) => {
    quiet();
    if (!text.trim()) return;
    headRef.current = 0;
    setVoice(how);
    setGoing(true);
    if (!aloud) return;
    const found = voiceHere();
    setMute(!found);
    if (!found) return;
    const speech = new SpeechSynthesisUtterance(text);
    Object.assign(speech, { voice: found, lang: found.lang, rate: how.rate, pitch: how.pitch });
    speech.onboundary = (event) => (headRef.current = Math.max(headRef.current, event.charIndex / Math.max(1, text.length)));
    speech.onend = speech.onerror = () => {
      // Un timbre touché plus bas a pu prendre la parole : ne pas la lui couper.
      if (live.current === speech) rest();
    };
    live.current = speech;
    window.speechSynthesis.speak(speech);
  };
  const heard = (next: string) => {
    setWord(next);
    if (!next && !live.current) setGoing(false);
  };
  useTour(host, [[900, () => say(false)], [4600, () => say(false, { rate: 1.4, pitch: 1.5 })], [3600, () => say(false, { rate: 0.8, pitch: 0.7 })]], 0.3);
  return (
    <div ref={host} className="mx-auto grid max-w-(--wide) items-center gap-10 lg:min-h-[42rem] lg:grid-cols-[1.02fr_1fr]">
      <div>
        <h1 className="font-(family-name:--display) text-[clamp(3rem,7.4vw,6.75rem)] leading-[0.92] font-(--title-weight) tracking-[-0.055em]">Une phrase a déjà sa voix</h1>
        <Lead className="mt-6">Timbre lit vos textes à voix haute, avec le souffle, l’hésitation et l’élan. Écrivez, réglez, écoutez.</Lead>
        <div data-part="demo" id="demo" className="mt-8 max-w-[34rem]">
          <label className="block font-semibold">
            Votre phrase
            <textarea value={text} rows={2} maxLength={140} onChange={(e) => { quiet(); setText(e.currentTarget.value); }} className={join(RING, "mt-2 block w-full resize-none rounded-[20px] border-2 border-(--tint) bg-transparent px-5 py-4 text-[1.25rem] leading-snug font-normal")} />
          </label>
          <div className="mt-4 grid gap-x-8 sm:grid-cols-2">
            <Dial label="Débit" shown={`×\u00a0${voice.rate.toLocaleString("fr-FR")}`} value={voice.rate} min={0.6} max={1.6} step={0.05} onChange={(rate) => setVoice({ ...voice, rate })} />
            <Dial label="Hauteur" shown={voice.pitch < 0.85 ? "Grave" : voice.pitch > 1.2 ? "Aiguë" : "Naturelle"} value={voice.pitch} min={0.5} max={1.6} step={0.05} onChange={(pitch) => setVoice({ ...voice, pitch })} />
          </div>
          <p role="status" className="mt-2 min-h-6 text-[0.9375rem] text-(--soft)">{mute ? "Cet appareil n’a pas de voix pour cette langue\u00a0: la phrase défile en silence." : "La lecture se sert de la voix de votre appareil."}</p>
        </div>
      </div>
      <div className="relative mx-auto w-full max-w-[36rem]">
        <Ring text={text} manner={voice} headRef={headRef} onWord={heard} className="w-full" />
        <button type="button" aria-label={going ? "Arrêter" : "Écouter"} onClick={() => (going ? quiet() : say(true))} className={join(RING, "absolute inset-[29%] flex cursor-pointer flex-col items-center justify-center gap-2 rounded-full bg-(--tint) text-(--on-tint) transition-[scale] duration-200 hover:scale-[1.04] active:scale-[0.97]")}>
          <Glyph name={going ? "pause" : "play"} className="size-9 fill-current" />
          <span className="max-w-[88%] truncate font-(family-name:--display) text-[clamp(1.125rem,2.4vw,1.75rem)] leading-tight font-(--title-weight)">{word || (going ? "Arrêter" : "Écouter")}</span>
        </button>
      </div>
    </div>
  );
}

/** Une planche de timbres : chaque voix a le sien, dentelé, et l'écouter l'oblitère. */
const NOTCH: CSSProperties = { mask: "linear-gradient(#000 0 0) center/calc(100% - 11px) calc(100% - 11px) no-repeat,radial-gradient(circle,#0000 4.5px,#000 5px) -7.5px -7.5px/15px 15px round" };
function Stamp({ mood, rank }: { mood: (typeof MOODS)[number]; rank: number }) {
  const headRef = useRef(1);
  const [heard, setHeard] = useState(0);
  const [mute, setMute] = useState(false);
  const line = mute ? "Pas de voix sur cet appareil" : mood.line;
  const post = () => {
    window.speechSynthesis?.cancel();
    headRef.current = 0;
    setHeard(heard + 1);
    const found = voiceHere();
    setMute(!found);
    if (!found) return;
    const speech = new SpeechSynthesisUtterance(FIRST);
    Object.assign(speech, { voice: found, lang: found.lang, rate: mood.rate, pitch: mood.pitch });
    speech.onend = () => (headRef.current = 1);
    window.speechSynthesis.speak(speech);
  };
  return (
    <li className="drop-shadow-[0_10px_14px_rgb(80_10_40/0.18)]">
      <button type="button" onClick={post} aria-label={`Écouter ${mood.name}. ${line}`} className={join(RING, "group relative block w-full cursor-pointer bg-[#fff] p-3 text-start sm:p-4 transition-[rotate,translate] duration-200 hover:-translate-y-1 hover:-rotate-1")} style={NOTCH}>
        <span className="relative block overflow-hidden p-3 sm:p-4" style={{ background: mood.paper, color: mood.ink }}>
          <span className="flex items-baseline justify-between gap-1 font-(family-name:--display) font-(--title-weight)"><span className="text-[1.0625rem] sm:text-[1.5rem]">{mood.name}</span><span className="max-[23rem]:hidden">{rank}</span></span>
          <span className="block mix-blend-multiply"><Ring text={FIRST} manner={mood} headRef={headRef} many={110} ink={mood.ink} className="w-full" /></span>
          <span className="block min-h-11 text-[0.9375rem] leading-snug">{line}</span>
          <svg viewBox="0 0 200 200" aria-hidden className={join("absolute -top-3 -right-6 w-[78%] rotate-12 fill-none stroke-(--ink) stroke-2 transition-[opacity,scale] duration-200 motion-reduce:transition-none", heard ? "opacity-70" : "scale-140 opacity-0")}><circle cx="64" cy="64" r="44" /><circle cx="64" cy="64" r="30" />{[40, 54, 68, 82].map((y) => <path key={y} d={`M108 ${y}q12-9 24 0t24 0 24 0 24 0`} />)}</svg>
        </span>
      </button>
    </li>
  );
}
function Stamps() {
  return (
    <Part name="extra" id="voix" tone="card">
      <div className="grid items-end gap-6 lg:grid-cols-[1.4fr_1fr]"><Title>La même phrase, quatre façons de l’envoyer</Title><Lead>Touchez un timbre pour l’entendre. L’anneau garde l’empreinte&nbsp;: plus la voix est aiguë, plus elle creuse vers le centre.</Lead></div>
      <ul className="mt-12 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
        {MOODS.map((mood, i) => <Stamp key={mood.name} mood={mood} rank={i + 1} />)}
      </ul>
    </Part>
  );
}

export function TimbrePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none stroke-(--tint) stroke-[2.4] [stroke-linecap:round]"><path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Timbre" mark={mark} links={[["Essayer", "#demo"], ["Les voix", "#voix"], ["Pour quoi faire", "#fonctions"], ["Tarifs", "#tarifs"]]} act={["Commencer", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-hidden px-5 py-10 sm:px-8 lg:px-12"><Booth /></section>
        <Stamps />
        <Columns
          title="À quoi sert une voix"
          items={[
            { title: "Lire un livre entier", text: "Les personnages gardent chacun leur voix d’un chapitre à l’autre. Les parenthèses se disent plus bas." },
            { title: "Annoncer le prochain arrêt", text: "Une phrase, trente gares. Changez le nom, le ton ne bouge pas." },
            { title: "Répondre au téléphone", text: "Assez vite pour que l’on puisse l’interrompre, assez poliment pour qu’elle s’arrête." },
            { title: "Doubler sans trahir", text: "Le même souffle dans une autre langue, à la durée du plan d’origine." },
            { title: "Relire à voix haute", text: "L’oreille trouve la répétition que l’œil a sautée. Les écrivains le savent." },
            { title: "Rendre la page à qui ne la voit pas", text: "La lecture suit les titres et les listes, et sait où elle s’est arrêtée." },
          ]}
        />
        <ProofVoice
          tone="tint"
          voice={{ text: "J’ai fait lire mon roman avant de le rendre. Au chapitre neuf, je me suis entendue mentir. Je l’ai réécrit.", who: "Clémence Auriol", role: "romancière" }}
          note="Témoignage d’exemple&nbsp;: cette personne est imaginaire."
        />
        <PlanMeter
          title="On paie la minute écoutée"
          lead="Les brouillons, les reprises et les essais ne comptent pas. Seule la version que vous gardez a un prix."
          dial={{ label: "Minutes gardées par mois", min: 0, max: 600, step: 10, from: 120, show: (n) => `${n}\u00a0min` }}
          price={(n) => `${(Math.max(0, n - 20) * 0.12).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\u00a0€`}
          lines={(n) => [["Vingt premières minutes", "Offertes"], ["La minute suivante", "0,12\u00a0€"], ["Pages lues, à peu près", String(Math.round((n * 150) / 250))], ["Toutes les voix", "Comprises"]]}
          act="Commencer"
          note="Tarifs imaginaires. Pages comptées à 250 mots, lues à 150 mots par minute."
        />
        <FaqSplit
          tone="card"
          title="On nous demande"
          items={[
            ["Puis-je copier la voix de quelqu’un\u00a0?", "Seulement avec son accord, donné de vive voix\u00a0: la personne lit une phrase que nous tirons au hasard. Sans cet accord, rien ne se crée, et elle peut le retirer quand elle veut."],
            ["Sait-on que c’est une machine\u00a0?", "Chaque fichier porte une marque que l’oreille n’entend pas et que notre vérificateur retrouve. Au téléphone, la voix se présente."],
            ["Et si elle prononce mal un nom\u00a0?", "Écrivez-le comme il se dit, une fois. Elle s’en souviendra dans tous vos textes."],
            ["Puis-je vendre ce que j’enregistre\u00a0?", "Oui, avec les voix de la planche. Leurs comédiens sont payés à chaque minute gardée."],
          ]}
        />
        <EndField title="Faites-lui dire la première chose de la journée" label="Écrivez-la" hint="Le café est prêt" act="La garder" done={(line) => `«\u00a0${line}\u00a0»\u00a0: elle attend demain matin. Ici, c’est une démonstration, rien n’est envoyé.`} />
      </main>
      <FootGiant tone="tint" letter={0.72} name="Timbre" links={[["Essayer", "#demo"], ["Les voix", "#voix"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Timbre, ses voix, ses clients et ses prix sont imaginaires. Ce que vous entendez est la synthèse vocale de votre appareil, réglée par la page. L’anneau est tiré des lettres de la phrase, pas d’un enregistrement." />
    </div>
  );
}
