import { useState } from "react";
import { RollingNumber } from "@/effects/rolling-number";
import { WeightWave } from "@/effects/weight-wave";
import { WordMorph } from "@/effects/word-morph";
import type { Scenes } from "./kit";

function Count({ values, locale, format }: { values: readonly number[]; locale?: string; format?: Intl.NumberFormatOptions }) {
  const [at, setAt] = useState(0);
  return (
    <>
      <button id="next" type="button" onClick={() => setAt((n) => n + 1)}>
        Suivant
      </button>
      <p className="text-4xl">
        Total <RollingNumber id="number" value={values[at % values.length] ?? 0} locale={locale} format={format} announced /> fin
      </p>
    </>
  );
}
function Words({ words }: { words: readonly string[] }) {
  const [at, setAt] = useState(0);
  return (
    <>
      <button id="next" type="button" onClick={() => setAt((n) => n + 1)}>
        Suivant
      </button>
      <p className="text-4xl">
        Il <WordMorph id="word" text={words[at % words.length] ?? ""} />, dit-on
      </p>
    </>
  );
}

export const letters: Scenes = {
  count: () => <Count values={[98, 1204, 7]} />,
  "count-arabic": () => <Count values={[1234, 1239]} locale="ar-EG" />,
  "count-euro": () => <Count values={[9.5, 1250]} format={{ style: "currency", currency: "EUR" }} />,
  words: () => <Words words={["répond", "reprend", ""]} />,
  "words-arabic": () => <Words words={["يكتب", "يقرأ"]} />,
  weight: () => (
    <h1 className="w-[34rem] text-6xl">
      <WeightWave id="weight" text="Le poids des mots, sur deux lignes" sweep={false} />
    </h1>
  ),
  "weight-sweep": () => <h1 className="text-6xl"><WeightWave id="weight" text="Le poids" /></h1>,
};
