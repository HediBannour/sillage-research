import { useState } from "react";
import { FluidSegmentedControl } from "@/components/sillage/interactions/fluid-segmented-control";
import { Button, Copy, Heading } from "./ui";

type Language = "curl" | "js" | "python";
interface Guide {
  id: string;
  title: string;
  text: string;
  path: string;
  body?: Record<string, string | number>;
  answer: string;
}
const HOST = "https://api.relais.example";
const GUIDES: Guide[] = [
  {
    id: "label",
    title: "Créer une étiquette",
    text: "Donnez deux adresses et un poids. La réponse contient le numéro de suivi et le lien du PDF à imprimer.",
    path: "/v1/labels",
    body: { from: "44000", to: "59000", weight: 2.4 },
    answer: '{\n  "tracking": "RL48210377",\n  "carrier": "Relais Ouest",\n  "label": "https://api.relais.example/pdf/RL48210377",\n  "price": 6.90\n}',
  },
  { id: "tracking", title: "Suivre un colis", text: "Interrogez l’état d’un envoi autant de fois que vous voulez\u00a0: la réponse est mise en cache trente secondes.", path: "/v1/tracking/RL48210377", answer: '{\n  "tracking": "RL48210377",\n  "status": "out-for-delivery",\n  "eta": "2026-12-23"\n}' },
  { id: "rates", title: "Comparer les tarifs", text: "Tous les transporteurs qui desservent le trajet, du moins cher au plus cher. Rien n’est réservé.", path: "/v1/rates?from=44000&to=59000&weight=2.4", answer: '{\n  "rates": [\n    { "carrier": "Relais Ouest", "price": 6.90, "days": 2 },\n    { "carrier": "Express Nord", "price": 11.40, "days": 1 }\n  ]\n}' },
];

/** Le même appel dans trois langages. */
export function snippet({ path, body }: Pick<Guide, "path" | "body">, language: Language, key: string): string {
  const json = body && JSON.stringify(body);
  if (language === "curl") return [`curl "${HOST}${path}"`, `-H "Authorization: Bearer ${key}"`, ...(json ? [`-H "Content-Type: application/json"`, `-d '${json}'`] : [])].join(" \\\n  ");
  if (language === "js")
    return `const response = await fetch("${HOST}${path}", {\n${body ? '  method: "POST",\n' : ""}  headers: { Authorization: "Bearer ${key}"${body ? ', "Content-Type": "application/json"' : ""} },${json ? `\n  body: JSON.stringify(${json}),` : ""}\n});\nif (!response.ok) throw new Error(\`Relais a répondu \${response.status}\`);\nconsole.log(await response.json());`;
  return `import requests\n\nresponse = requests.${body ? "post" : "get"}(\n    "${HOST}${path}",\n    headers={"Authorization": "Bearer ${key}"},${json ? `\n    json=${json},` : ""}\n    timeout=10,\n)\nresponse.raise_for_status()\nprint(response.json())`;
}

/** Une documentation que l'on colle sans rien remplacer : la clé créée dans cette visite y est déjà. */
export function DocsPage({ secret, onNeedKey }: { secret: string | null; onNeedKey: () => void }) {
  const [id, setId] = useState(GUIDES[0]?.id ?? "");
  const [language, setLanguage] = useState<Language>("curl");
  const guide = GUIDES.find((g) => g.id === id) ?? GUIDES[0];
  if (!guide) return null;
  const code = snippet(guide, language, secret ?? "VOTRE_CLE");
  return (
    <div className="grid gap-x-12 gap-y-8 xl:grid-cols-[13rem_minmax(0,1fr)]">
      <nav aria-label="Guides" className="flex gap-1 overflow-x-auto xl:grid xl:content-start">
        {GUIDES.map((g) => (
          <button key={g.id} type="button" aria-current={g.id === id ? "page" : undefined} onClick={() => setId(g.id)} className="min-h-10 rounded-(--sr-radius-control) px-3 text-start text-(length:--sr-text-sm)/[1.45] whitespace-nowrap text-(--sr-ink-2) transition-colors duration-(--sr-dur-quick) hover:text-(--sr-ink) aria-[current=page]:bg-(--sr-lift) aria-[current=page]:text-(--sr-ink)">
            {g.title}
          </button>
        ))}
      </nav>
      <article className="min-w-0">
        <Heading title={guide.title}>{guide.text}</Heading>
        <div className="overflow-hidden rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-surface)">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--sr-rule) p-2.5">
            <FluidSegmentedControl size="sm" label="Langage" value={language} onChange={setLanguage} options={[{ value: "curl", label: "curl" }, { value: "js", label: "JavaScript" }, { value: "python", label: "Python" }]} />
            <Copy text={code} look="quiet" />
          </div>
          <pre tabIndex={0} role="region" aria-label="Exemple d’appel" className="overflow-x-auto p-5 font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] leading-relaxed -outline-offset-2">{code}</pre>
        </div>
        {secret ? (
          <p className="mt-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">Votre nouvelle clé est déjà dans l’exemple. Elle disparaîtra d’ici quand vous quitterez la page.</p>
        ) : (
          <p className="mt-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">
            Remplacez VOTRE_CLE, ou <button type="button" onClick={onNeedKey} className="text-(--sr-ink) underline underline-offset-4">créez-en une</button>&nbsp;: l’exemple la contiendra.
          </p>
        )}
        <h2 className="mt-12 mb-4 font-medium">Réponse</h2>
        <pre tabIndex={0} role="region" aria-label="Exemple de réponse" className="overflow-x-auto rounded-(--sr-radius-panel) border border-(--sr-rule) p-5 font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] leading-relaxed text-(--sr-ink-2)">{guide.answer}</pre>
        <h2 className="mt-12 mb-4 font-medium">Quand l’appel échoue</h2>
        <dl className="border-t border-(--sr-rule) text-(length:--sr-text-sm)/[1.45]">
          {[["401", "La clé est absente ou révoquée. Relancer n’y changera rien."], ["422", "Une donnée manque ou se contredit. Le champ fautif est nommé dans la réponse."], ["429", "Trop d’appels. Attendez le nombre de secondes donné par l’en-tête Retry-After."], ["503", "Un transporteur ne répond pas. Relancez avec un délai qui double à chaque essai."]].map(([status, meaning]) => (
            <div key={status} className="grid grid-cols-[4rem_minmax(0,1fr)] border-b border-(--sr-rule) py-3">
              <dt className="font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] leading-relaxed">{status}</dt>
              <dd className="max-w-prose text-(--sr-ink-2)">{meaning}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-10 flex flex-wrap gap-2">
          {GUIDES.filter((g) => g.id !== id).map((g) => <Button key={g.id} onClick={() => setId(g.id)}>{g.title}</Button>)}
        </div>
      </article>
    </div>
  );
}
