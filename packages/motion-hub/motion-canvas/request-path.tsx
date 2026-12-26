/** @jsxImportSource @motion-canvas/2d/lib */
import { Circle, Layout, Line, makeScene2D, Rect, Txt } from "@motion-canvas/2d";
import { all, chain, createRef, createRefArray, easeInOutCubic, easeOutCubic, sequence, waitFor } from "@motion-canvas/core";

const STOPS = ["Navigateur", "Cache", "API", "Base"];
const INK = "#f5f5f7";

/** Le trajet d'une requête, puis le même avec un cache : la deuxième fois, elle s'arrête en chemin. */
export default makeScene2D(function* (view) {
  view.fill("#050505");
  const boxes = createRefArray<Rect>();
  const links = createRefArray<Line>();
  const dot = createRef<Circle>();
  const caption = createRef<Txt>();
  const at = (i: number) => (i - (STOPS.length - 1) / 2) * 420;

  view.add(
    <Layout y={-40}>
      {STOPS.slice(1).map((_, i) => (
        <Line ref={links} points={[[at(i) + 140, 0], [at(i + 1) - 140, 0]]} stroke={INK} opacity={0.3} lineWidth={3} end={0} />
      ))}
      {STOPS.map((name, i) => (
        <Rect ref={boxes} x={at(i)} width={280} height={130} radius={16} stroke={"#ffffff2e"} lineWidth={2} fill={"#0f0f12"} opacity={0} scale={0.94}>
          <Txt text={name} fill={INK} fontFamily={"Sofia Sans, system-ui, sans-serif"} fontSize={38} fontWeight={500} />
        </Rect>
      ))}
      <Circle ref={dot} size={26} fill={"#ffb14a"} x={at(0)} y={-105} opacity={0} />
    </Layout>,
  );
  view.add(<Txt ref={caption} y={230} text={""} fill={"#a9a9b0"} fontFamily={"Sofia Sans, system-ui, sans-serif"} fontSize={42} />);

  yield* sequence(0.12, ...boxes.map((box) => all(box.opacity(1, 0.4), box.scale(1, 0.5, easeOutCubic))));
  yield* sequence(0.1, ...links.map((link) => link.end(1, 0.4, easeInOutCubic)));

  // Premier passage : tout le chemin.
  yield* all(dot().opacity(1, 0.2), caption().text("Première visite : 340 ms", 0.4));
  yield* chain(...[1, 2, 3].map((i) => all(dot().x(at(i), 0.5, easeInOutCubic), boxes[i]!.stroke("#ffb14a", 0.25).to("#ffffff2e", 0.5))));
  yield* waitFor(0.3);
  yield* dot().x(at(0), 0.9, easeInOutCubic);

  // Deuxième passage : le cache répond, le reste s'efface.
  yield* caption().text("Visites suivantes : 12 ms", 0.4);
  yield* all(dot().x(at(1), 0.45, easeInOutCubic), boxes[1]!.stroke("#ffb14a", 0.4), ...[2, 3].map((i) => boxes[i]!.opacity(0.25, 0.4)), ...[1, 2].map((i) => links[i]!.opacity(0.08, 0.4)));
  yield* dot().x(at(0), 0.4, easeInOutCubic);
  yield* waitFor(1.2);
});
