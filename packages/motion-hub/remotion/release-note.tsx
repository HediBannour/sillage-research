import { AbsoluteFill, Composition, interpolate, registerRoot, Sequence, spring, useCurrentFrame, useVideoConfig } from "remotion";

interface Note {
  version: string;
  changes: string[];
}

const FONT = "Sofia Sans, system-ui, sans-serif";

function Change({ text, index }: { text: string; index: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200, stiffness: 140 } });
  return (
    <li style={{ display: "flex", gap: 28, alignItems: "baseline", padding: "26px 0", borderTop: "1px solid #ffffff1f", opacity: enter, translate: `0 ${interpolate(enter, [0, 1], [18, 0])}px` }}>
      <span style={{ color: "#8e8e93", fontVariantNumeric: "tabular-nums" }}>{index + 1}</span>
      {text}
    </li>
  );
}

/** Une note de version de six secondes. Le texte vient des props : la même composition sert à chaque livraison. */
export function ReleaseNote({ version, changes }: Note) {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const title = spring({ frame, fps, config: { damping: 200 } });
  const leave = interpolate(frame, [durationInFrames - 12, durationInFrames - 1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#050505", color: "#f5f5f7", fontFamily: FONT, padding: "120px 150px", justifyContent: "space-between", opacity: leave }}>
      <h1 style={{ margin: 0, fontSize: 210, fontWeight: 500, letterSpacing: "-.05em", lineHeight: 1, clipPath: `inset(0 ${(1 - title) * 100}% -10% 0)` }}>{version}</h1>
      <ul style={{ margin: 0, padding: 0, listStyle: "none", fontSize: 52 }}>
        {changes.map((text, i) => (
          // Chaque ligne a sa propre horloge : `from` décale son image zéro.
          <Sequence key={text} from={18 + i * 10} layout="none">
            <Change text={text} index={i} />
          </Sequence>
        ))}
      </ul>
    </AbsoluteFill>
  );
}

registerRoot(() => (
  <Composition
    id="ReleaseNote"
    component={ReleaseNote}
    durationInFrames={180}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{ version: "Version 2.4", changes: ["Les factures se cherchent par montant.", "L’export garde les filtres choisis.", "Le tableau s’ouvre deux fois plus vite."] }}
  />
));
