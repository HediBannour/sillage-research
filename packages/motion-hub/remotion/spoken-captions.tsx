import { AbsoluteFill, Composition, interpolate, registerRoot, useCurrentFrame, useVideoConfig } from "remotion";

interface Word {
  text: string;
  /** Début et fin, en secondes : ce que rend un outil de transcription. */
  from: number;
  to: number;
}

const WORDS: Word[] = [
  { text: "On", from: 0.2, to: 0.4 }, { text: "coud", from: 0.4, to: 0.8 }, { text: "un", from: 0.8, to: 0.95 }, { text: "livre", from: 0.95, to: 1.5 },
  { text: "pour", from: 1.75, to: 1.95 }, { text: "qu’il", from: 1.95, to: 2.15 }, { text: "s’ouvre,", from: 2.15, to: 2.8 },
  { text: "pas", from: 3.1, to: 3.35 }, { text: "seulement", from: 3.35, to: 3.9 }, { text: "pour", from: 3.9, to: 4.1 }, { text: "qu’il", from: 4.1, to: 4.3 }, { text: "tienne.", from: 4.3, to: 4.95 },
];

/** Des sous-titres calés sur la voix. La phrase entière est là dès le début ; le mot prononcé s'éclaire. */
export function SpokenCaptions({ words }: { words: Word[] }) {
  const { fps } = useVideoConfig();
  const now = useCurrentFrame() / fps;
  return (
    <AbsoluteFill style={{ background: "#050505", color: "#f5f5f7", fontFamily: "Sofia Sans, system-ui, sans-serif", justifyContent: "center", padding: "0 170px" }}>
      <p style={{ margin: 0, fontSize: 124, fontWeight: 500, lineHeight: 1.16, letterSpacing: "-.035em", textWrap: "balance" }}>
        {words.map((w, i) => (
          // Pas de mot qui grossit : la ligne ne bouge jamais, donc elle se lit.
          <span key={i} style={{ opacity: interpolate(now, [w.from - 0.06, w.from + 0.06], [0.28, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>{w.text} </span>
        ))}
      </p>
    </AbsoluteFill>
  );
}

registerRoot(() => <Composition id="SpokenCaptions" component={SpokenCaptions} durationInFrames={170} fps={30} width={1920} height={1080} defaultProps={{ words: WORDS }} />);
