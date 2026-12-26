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
    title: "Create a label",
    text: "Give two addresses and a weight. The answer contains the tracking number and the link to the PDF to print.",
    path: "/v1/labels",
    body: { from: "44000", to: "59000", weight: 2.4 },
    answer: "{\n  \"tracking\": \"RL48210377\",\n  \"carrier\": \"Relais Ouest\",\n  \"label\": \"https://api.relais.example/pdf/RL48210377\",\n  \"price\": 6.90\n}",
  },
  { id: "tracking", title: "Track a parcel", text: "Ask for the status of a shipment as many times as you like: the answer is cached for thirty seconds.", path: "/v1/tracking/RL48210377", answer: "{\n  \"tracking\": \"RL48210377\",\n  \"status\": \"out-for-delivery\",\n  \"eta\": \"2026-12-23\"\n}" },
  { id: "rates", title: "Compare rates", text: "Every carrier that serves the route, from cheapest to most expensive. Nothing is booked.", path: "/v1/rates?from=44000&to=59000&weight=2.4", answer: "{\n  \"rates\": [\n    { \"carrier\": \"Relais Ouest\", \"price\": 6.90, \"days\": 2 },\n    { \"carrier\": \"Express Nord\", \"price\": 11.40, \"days\": 1 }\n  ]\n}" },
];

/** The same call in three languages. */
export function snippet({ path, body }: Pick<Guide, "path" | "body">, language: Language, key: string): string {
  const json = body && JSON.stringify(body);
  if (language === "curl") return [`curl "${HOST}${path}"`, `-H "Authorization: Bearer ${key}"`, ...(json ? [`-H "Content-Type: application/json"`, `-d '${json}'`] : [])].join(" \\\n  ");
  if (language === "js")
    return `const response = await fetch("${HOST}${path}", {\n${body ? '  method: "POST",\n' : ""}  headers: { Authorization: "Bearer ${key}"${body ? ', "Content-Type": "application/json"' : ""} },${json ? `\n  body: JSON.stringify(${json}),` : ""}\n});\nif (!response.ok) throw new Error(\`Relais answered \${response.status}\`);\nconsole.log(await response.json());`;
  return `import requests\n\nresponse = requests.${body ? "post" : "get"}(\n    "${HOST}${path}",\n    headers={"Authorization": "Bearer ${key}"},${json ? `\n    json=${json},` : ""}\n    timeout=10,\n)\nresponse.raise_for_status()\nprint(response.json())`;
}

/** Documentation you paste without replacing anything: the key created during this visit is already in it. */
export function DocsPage({ secret, onNeedKey }: { secret: string | null; onNeedKey: () => void }) {
  const [id, setId] = useState(GUIDES[0]?.id ?? "");
  const [language, setLanguage] = useState<Language>("curl");
  const guide = GUIDES.find((g) => g.id === id) ?? GUIDES[0];
  if (!guide) return null;
  const code = snippet(guide, language, secret ?? "YOUR_KEY");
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
            <FluidSegmentedControl size="sm" label="Language" value={language} onChange={setLanguage} options={[{ value: "curl", label: "curl" }, { value: "js", label: "JavaScript" }, { value: "python", label: "Python" }]} />
            <Copy text={code} look="quiet" />
          </div>
          <pre tabIndex={0} role="region" aria-label="Sample call" className="overflow-x-auto p-5 font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] leading-relaxed -outline-offset-2">{code}</pre>
        </div>
        {secret ? (
          <p className="mt-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">Your new key is already in the example. It will disappear from here when you leave the page.</p>
        ) : (
          <p className="mt-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">
            Replace YOUR_KEY, or <button type="button" onClick={onNeedKey} className="text-(--sr-ink) underline underline-offset-4">create one</button>: the example will contain it.
          </p>
        )}
        <h2 className="mt-12 mb-4 font-medium">Answer</h2>
        <pre tabIndex={0} role="region" aria-label="Sample response" className="overflow-x-auto rounded-(--sr-radius-panel) border border-(--sr-rule) p-5 font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] leading-relaxed text-(--sr-ink-2)">{guide.answer}</pre>
        <h2 className="mt-12 mb-4 font-medium">When the call fails</h2>
        <dl className="border-t border-(--sr-rule) text-(length:--sr-text-sm)/[1.45]">
          {[["401", "The key is missing or revoked. Trying again will not change anything."], ["422", "A value is missing or contradicts another. The field at fault is named in the response."], ["429", "Too many calls. Wait for the number of seconds given by the Retry-After header."], ["503", "A carrier is not responding. Try again with a delay that doubles every time."]].map(([status, meaning]) => (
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
