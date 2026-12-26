import { useEffect, useState } from "react";
import { WordMorph } from "@/effects/word-morph";
import { defineDemo, ms, tag } from "~/lib/demo";
import { useBeat } from "~/vignettes/beat";

// #region exemple
const WORDS = ["répond", "reprend", "comprend", "apprend"];
// #endregion

function Promise({ playing, duration }: { playing: boolean; duration: number }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setAt((n) => (n + 1) % WORDS.length), 2400);
    return () => clearInterval(timer);
  }, [playing]);
  return (
    <button type="button" onClick={() => setAt((n) => (n + 1) % WORDS.length)} className="cursor-pointer rounded-control px-3 py-2 text-start text-4xl font-medium tracking-tight outline-mark outline-offset-4 hover:bg-lift focus-visible:outline-2 @md:text-5xl">
      Un assistant qui <WordMorph text={WORDS[at] ?? ""} duration={duration} />
    </button>
  );
}

/** Dans une carte, le mot seul change, en grand. */
function Mini({ seen }: { seen: boolean }) {
  const at = useBeat(seen, [1500, 1500, 1500, 1500]);
  return (
    <p className="grid w-full justify-items-center gap-1 leading-tight font-medium tracking-tight">
      <span className="text-xl text-ink-2">Un assistant qui</span>
      <WordMorph text={WORDS[at] ?? ""} duration={620} className="text-[4.25rem]" />
    </p>
  );
}

export default defineDemo({
  controls: {
    playing: { kind: "toggle", label: "Passe tout seul", value: true },
    duration: ms("Durée du passage", 480, 1600, 200),
  },
  render: ({ playing, duration }, mini, _live, seen = false) => mini ? <Mini seen={seen} /> : <div className="@container grid w-full max-w-2xl"><Promise playing={playing} duration={duration} /></div>,
  usage: ({ duration }) => ({
    hooks: "const [at, setAt] = useState(0);",
    jsx: tag("button", ['type="button"', "onClick={() => setAt((n) => (n + 1) % WORDS.length)}", 'className="text-5xl font-medium"'], `Un assistant qui ${tag("WordMorph", ['text={WORDS[at] ?? ""}', duration === 480 ? "" : `duration={${duration}}`])}`),
  }),
});
