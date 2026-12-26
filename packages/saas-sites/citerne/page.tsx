"use client";

import { useRef, useState, type FormEvent } from "react";
import { EndCard, FootColumns } from "../kit/end";
import { FaqTalk } from "../kit/faq";
import { Spec } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavBar } from "../kit/nav";
import { Act, Choice, Flip, Go, Lead, Part, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofLedger } from "../kit/proof";

const LOOK: Look = {
  paper: "#e6f0f5",
  card: "#ffffff",
  ink: "#0b2a44",
  soft: "#44627a",
  line: "#c1d6e3",
  tint: "#0a6aa3",
  onTint: "#ffffff",
  display: "'Archivo Variable', Archivo, sans-serif",
  text: "'Archivo Variable', Archivo, sans-serif",
  round: 20,
  press: 10,
  weight: 680,
  track: -0.035,
  size: 3.25,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";

interface Row {
  id: number;
  what: string;
  who: string;
}
const WHO = ["Nora", "Malik", "Zoé"] as const;
const START: Row[] = [
  { id: 1, what: "Réparer la pompe", who: "Nora" },
  { id: 2, what: "Commander les joints", who: "Malik" },
  { id: 3, what: "Relever le compteur", who: "Zoé" },
  { id: 4, what: "Purger la conduite", who: "Nora" },
];
const NEXT = ["Changer le filtre", "Appeler le plombier", "Noter la pression", "Fermer la vanne sud"];

/** L'eau de la citerne : deux houles l'une devant l'autre. Chaque ligne ajoutée la fait monter. */
function Water({ level }: { level: number }) {
  const host = useRef<HTMLDivElement>(null);
  const now = useRef({ level: 0.2, push: 0 });
  useDrawing(host, (c, { width: w, height: h, time, delta, still }) => {
    const s = now.current;
    const gap = level - s.level;
    s.level = still ? level : s.level + gap * (1 - Math.exp(-delta * 2.4));
    s.push += (Math.abs(gap) * 5 - s.push) * (1 - Math.exp(-delta * 3));
    for (const [speed, shade, lift, long] of [[0.5, "#bfe0f0", 0.035, 1.7], [0.8, "#4fa8d6", 0, 1.2], [-0.65, "#0a6aa3", -0.05, 1.45]] as const) {
      const top = h * (1 - s.level - lift);
      const high = h * (0.012 + s.push * 0.05);
      c.beginPath();
      c.moveTo(0, h);
      for (let x = 0; x <= w + 12; x += 12) c.lineTo(x, top + Math.sin((x / w) * Math.PI * 2 * long + time * speed * 2) * high + Math.sin((x / w) * 17 + time * speed * 3.1) * high * 0.35);
      c.lineTo(w, h);
      c.closePath();
      c.fillStyle = shade;
      c.fill();
    }
    return true;
  });
  return <div ref={host} aria-hidden className="absolute inset-0" />;
}

/** Une ligne interdite est caviardée. Barrée, elle aurait l'air d'une tâche faite. */
const hide = (shown: boolean, text: string) => <span className={join("rounded-[3px] transition-colors duration-300 motion-reduce:transition-none", !shown && "bg-(--line) text-transparent select-none")}>{text}</span>;
const CELL = "relative min-w-0 overflow-hidden rounded-(--round) border border-(--line) bg-(--card) p-5 sm:p-6";

/** Le haut de page est le produit : une table, une règle, une adresse. Les trois regardent les mêmes lignes. */
function Tank() {
  const host = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState(START);
  const [ruled, setRuled] = useState(false);
  const [who, setWho] = useState<(typeof WHO)[number]>("Nora");
  const [draft, setDraft] = useState("");
  const add = (what: string, by: string) => setRows((all) => [...all, { id: (all.at(-1)?.id ?? 0) + 1, what, who: by }]);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    add(draft.trim() || (NEXT[(rows.at(-1)?.id ?? 0) % NEXT.length] ?? ""), who);
    setDraft("");
  };
  useTour(host, [
    [1300, () => add(NEXT[0] ?? "", "Malik")],
    [900, () => add(NEXT[1] ?? "", "Zoé")],
    [1100, () => setRuled(true)],
    [1300, () => setWho("Zoé")],
  ], 0.15);
  const seen = ruled ? rows.filter((row) => row.who === who) : rows;
  // La table grandit sans fin ; la case, elle, montre les dernières lignes.
  const last = rows.slice(-6);
  return (
    <div ref={host} className="grid gap-3 lg:grid-cols-12 lg:grid-rows-[auto_auto]">
      <div className="relative flex min-h-[32rem] flex-col overflow-hidden rounded-(--round) border border-(--line) bg-(--card) p-6 sm:p-9 lg:col-span-7">
        <Water level={0.08 + 0.2 * (1 - 0.86 ** (rows.at(-1)?.id ?? 0))} />
        <h1 className="relative max-w-[9em] text-[clamp(2.75rem,6.6vw,5.5rem)] leading-[0.95] font-(--title-weight) tracking-[-0.05em]">Une base Postgres, pleine et prête</h1>
        <Lead className="relative mt-5 max-w-[27em]!">Tables, règles d’accès, fichiers et temps réel dans la même cuve. Vous ouvrez le robinet, votre application boit.</Lead>
        <p className="relative mt-7 flex flex-wrap gap-3"><Go href="#debut">Ouvrir une base</Go><Go kind="line" href="#sql" className="bg-(--card)">Lire ce qu’elle contient</Go></p>
      </div>
      <div data-part="demo" id="demo" className={join(CELL, "scroll-mt-24 lg:col-span-5")}>
        <div className="flex items-baseline justify-between gap-4"><h2 className="font-semibold">taches</h2><span aria-live="polite" className="text-[0.9375rem] text-(--soft) tabular-nums">{ruled ? `${seen.length} sur ${rows.length} pour ${who}` : rows.length > last.length ? `Les 6 dernières lignes sur ${rows.length}` : `${rows.length} lignes`}</span></div>
        <table className="mt-3 w-full border-collapse text-[0.9375rem]">
          <thead className="text-start text-(--soft)"><tr>{["id", "quoi", "qui"].map((head) => <th key={head} scope="col" className={join(CODE, "border-b border-(--line) pb-2 text-start font-normal")}>{head}</th>)}</tr></thead>
          <tbody>
            {last.map((row) => {
              const shown = seen.includes(row);
              return (
                <tr key={row.id} aria-hidden={!shown} className="transition-opacity duration-300 starting:opacity-0">
                  <td className={join(CODE, "border-b border-(--line) py-2 text-(--soft) tabular-nums")}>{hide(shown, String(row.id))}</td>
                  <td className="border-b border-(--line) py-2">{hide(shown, row.what)}</td>
                  <td className="border-b border-(--line) py-2">{hide(shown, row.who)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <form onSubmit={submit} className="mt-4 flex gap-2">
          <input value={draft} onChange={(e) => setDraft(e.currentTarget.value)} aria-label="Une tâche à ajouter" placeholder="Une tâche à ajouter" className={join(RING, "h-11 min-w-0 flex-1 rounded-(--press) border border-(--line) bg-(--paper) px-3 text-[1rem] placeholder:text-(--soft)")} />
          <Act type="submit">Ajouter</Act>
        </form>
      </div>
      <div className={join(CELL, "lg:col-span-5")}>
        <Flip label={<b className="font-semibold">Chacun ne voit que ses lignes</b>} on={ruled} onChange={setRuled} />
        <Choice label="Qui regarde" className="mt-3" options={WHO.map((one) => [one, one] as const)} value={who} onChange={(one) => (setWho(one), setRuled(true))} />
        <pre className={join(CODE, "mt-4 overflow-x-auto rounded-(--press) bg-(--paper) p-4 text-[0.875rem] leading-relaxed [scrollbar-width:thin]")} tabIndex={0}>{`create policy "ses lignes"\n  on taches for select\n  using (${ruled ? "qui = moi()" : "true"});`}</pre>
      </div>
      <div className={join(CELL, "lg:col-span-7")}>
        <p className={join(CODE, "truncate text-[0.875rem]")}><b className="text-(--tint)">GET</b> /taches, avec la clé de {who}</p>
        <pre className={join(CODE, "mt-4 h-40 overflow-auto rounded-(--press) bg-[#0b2a44] p-4 text-[0.875rem] leading-relaxed text-[#d9ecf7] [scrollbar-width:thin]")} tabIndex={0} role="region" aria-label="Réponse de l’interface">{seen.length === 0 ? "[]" : `[\n${seen.map((row) => `  { "id": ${row.id}, "quoi": ${JSON.stringify(row.what)}, "qui": "${row.who}" }`).join(",\n")}\n]`}</pre>
      </div>
    </div>
  );
}

const ASK = [
  { key: "sql", label: "SQL", code: "select qui, count(*) as taches\nfrom taches\ngroup by qui\norder by taches desc;" },
  { key: "js", label: "JavaScript", code: "const { data } = await base\n  .from(\"taches\")\n  .select(\"qui, taches:count()\")\n  .order(\"taches\", { ascending: false });" },
] as const;
function Ask() {
  const [way, setWay] = useState<"sql" | "js">("sql");
  const counts = WHO.map((name) => [name, START.filter((row) => row.who === name).length] as const).sort((a, b) => b[1] - a[1]);
  return (
    <div className="grid min-w-0 gap-3 sm:grid-cols-[1.4fr_1fr]">
      <div className="min-w-0 rounded-(--round) bg-[#0b2a44] p-5 text-[#d9ecf7]">
        <Choice label="Langage de la requête" options={ASK.map(({ key, label }) => [key, label] as const)} value={way} onChange={setWay} item="border-[#3b5b77]!" />
        <pre tabIndex={0} role="region" aria-label="Requête" className={join(CODE, "mt-5 min-h-28 overflow-x-auto text-[0.9375rem] leading-relaxed [scrollbar-width:thin]")}>{ASK.find(({ key }) => key === way)?.code}</pre>
      </div>
      <dl className="grid content-center gap-4 rounded-(--round) border border-(--line) bg-(--card) p-5">
        {counts.map(([name, count]) => (
          <div key={name} className="grid grid-cols-[1fr_auto]"><dt>{name}</dt><dd className="font-semibold tabular-nums">{count}</dd><dd aria-hidden className="col-span-2 mt-1.5 h-2 rounded-full bg-(--paper)"><div className="h-full rounded-full bg-(--tint)" style={{ width: `${count * 50}%` }} /></dd></div>
        ))}
      </dl>
    </div>
  );
}
const euros = (value: number) => `${Math.round(value).toLocaleString("fr-FR")}\u00a0€`;

export function CiternePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6"><path d="M4 5a8 3 0 0116 0v14a8 3 0 01-16 0z" className="fill-(--line)" /><path d="M4 12c3 2 5-2 8 0s5 2 8 0v7a8 3 0 01-16 0z" className="fill-(--tint)" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Citerne" mark={mark} links={[["La cuve", "#demo"], ["Ce qu’elle contient", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Ouvrir une base", "#debut"]} />
      <main>
        <section data-part="hero" className="px-3 pt-3 pb-(--air) sm:px-5"><Tank /></section>
        <ProofLedger
          tone="card"
          title="Ce que d’autres y gardent"
          heads={["Maison", "Ce qu’elle range", "Depuis"]}
          rows={[
            ["Halle aux Grains", "Les commandes de quarante boulangers, et qui a le droit de les voir", "2023"],
            ["Tram de Nuit", "Les positions des rames, rediffusées à chaque arrêt", "2024"],
            ["Clinique des Vélos", "Les photos avant et après réparation, liées à chaque facture", "2024"],
            ["Bibliothèque Ouverte", "Neuf cent mille notices, interrogées en clair", "2025"],
          ]}
          note="Clients d’exemple&nbsp;: ces maisons et leurs usages sont imaginaires."
        />
        <Part name="extra" id="sql" inner="grid items-center gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <div>
            <Title>Le SQL reste du SQL</Title>
            <Lead className="mt-5">Rien n’est caché derrière un langage maison. Ce que vous savez de Postgres sert ici, et ce que vous apprenez ici sert ailleurs.</Lead>
          </div>
          <Ask />
        </Part>
        <Spec
          tone="card"
          title="Tout ce qui tient dans la cuve"
          lead="Six services, une seule porte d’entrée, les mêmes droits partout."
          items={[
            { title: "Tables", text: "Une base Postgres entière, avec ses extensions. Vous gardez le mot de passe d’administration." },
            { title: "Comptes", text: "Courriel, lien magique ou clé d’accès. Une personne connectée est une ligne, comme les autres." },
            { title: "Fichiers", text: "Les images suivent les règles des tables\u00a0: qui voit la ligne voit sa photo." },
            { title: "Temps réel", text: "Un changement part vers les écrans ouverts, sans que vous écriviez de quoi l’envoyer." },
            { title: "Fonctions", text: "Du code court, posé à côté des données, déclenché par un ajout ou par une adresse." },
            { title: "Sauvegardes", text: "Une par nuit, et le retour à une minute précise sur les sept derniers jours." },
          ]}
        />
        <PlanMeter
          title="On paie ce que la cuve contient"
          lead="La première tranche est gratuite, et elle le reste."
          dial={{ label: "Données gardées", min: 0, max: 200, step: 5, from: 40, show: (n) => `${n}\u00a0Go` }}
          price={(n) => (n <= 5 ? "0\u00a0€" : `${euros(12 + (n - 5) * 0.3)}`)}
          lines={(n) => [["Base", n <= 5 ? "0\u00a0€" : "12\u00a0€"], ["Au-delà de 5\u00a0Go", euros(Math.max(0, n - 5) * 0.3)], ["Lectures", "Comprises"], ["Personnes connectées", "Sans limite"]]}
          act="Ouvrir une base"
          note="Par mois. À 5&nbsp;Go ou moins, vous ne payez rien et la base ne s’endort pas."
        />
        <FaqTalk
          tone="card"
          title="Posez la question qui fâche"
          items={[
            ["Et si vous fermez\u00a0?", "Une commande sort la base entière au format Postgres. Elle se rouvre chez n’importe quel hébergeur, ou sur votre ordinateur."],
            ["Mes données partent-elles à l’étranger\u00a0?", "Vous choisissez le pays à l’ouverture. Les sauvegardes restent dans le même."],
            ["Faut-il savoir écrire du SQL\u00a0?", "Pas pour commencer\u00a0: la table se remplit à la main ou par l’interface. Pour écrire une bonne règle d’accès, il vaut mieux l’apprendre."],
            ["Que se passe-t-il si je déborde\u00a0?", "Rien ne s’arrête. Vous êtes prévenu à 80\u00a0%, et le mois suivant change de tranche."],
          ]}
        />
        <EndCard title="Votre table peut exister dans deux minutes" lead="Aucune carte bancaire. Vous la supprimez d’un clic si elle ne sert pas." act={["Ouvrir une base", "#haut"]} art={<div className="absolute inset-x-0 bottom-0 h-20 opacity-60 sm:h-1/3"><Water level={0.55} /></div>} />
      </main>
      <FootColumns name="Citerne" mark={mark} line="Postgres, ses droits, ses fichiers, au même endroit." links={[["La cuve", "#demo"], ["Ce qu’elle contient", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Citerne, ses clients et ses tarifs sont imaginaires. La table du haut est réelle&nbsp;: elle vit dans votre navigateur et s’efface en partant." />
    </div>
  );
}
