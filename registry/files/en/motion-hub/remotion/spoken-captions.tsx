import { AbsoluteFill, Composition, interpolate, registerRoot, useCurrentFrame, useVideoConfig } from "remotion";

interface Word {
  text: string;
  /** Start and end, in seconds: what a transcription tool gives back. */
  from: number;
  to: number;
}

const WORDS: Word[] = [
  { text: "You", from: 0.2, to: 0.4 }, { text: "sew", from: 0.4, to: 0.8 }, { text: "a", from: 0.8, to: 0.95 }, { text: "book", from: 0.95, to: 1.5 },
  { text: "so", from: 1.75, to: 1.95 }, { text: "it", from: 1.95, to: 2.15 }, { text: "opens,", from: 2.15, to: 2.8 },
  { text: "not", from: 3.1, to: 3.35 }, { text: "just", from: 3.35, to: 3.9 }, { text: "so", from: 3.9, to: 4.1 }, { text: "it", from: 4.1, to: 4.3 }, { text: "holds.", from: 4.3, to: 4.95 },
];

/** Captions matched to the voice. The whole sentence is there from the start; the spoken word lights up. */
export function SpokenCaptions({ words }: { words: Word[] }) {
  const { fps } = useVideoConfig();
  const now = useCurrentFrame() / fps;
  return (
    <AbsoluteFill style={{ background: "#050505", color: "#f5f5f7", fontFamily: "Sofia Sans, system-ui, sans-serif", justifyContent: "center", padding: "0 170px" }}>
      <p style={{ margin: 0, fontSize: 124, fontWeight: 500, lineHeight: 1.16, letterSpacing: "-.035em", textWrap: "balance" }}>
        {words.map((w, i) => (
          // No word that grows: the line never moves, so it can be read.
          <span key={i} style={{ opacity: interpolate(now, [w.from - 0.06, w.from + 0.06], [0.28, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>{w.text} </span>
        ))}
      </p>
    </AbsoluteFill>
  );
}

registerRoot(() => <Composition id="SpokenCaptions" component={SpokenCaptions} durationInFrames={170} fps={30} width={1920} height={1080} defaultProps={{ words: WORDS }} />);
