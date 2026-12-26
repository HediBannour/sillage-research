/** @jsxImportSource @motion-canvas/2d/lib */
import { Code, insert, makeScene2D, remove, replace, Txt } from "@motion-canvas/2d";
import { all, createRef, waitFor } from "@motion-canvas/core";

/** Une correction expliquée : les lignes qui changent bougent, les autres restent. On lit la différence, pas le fichier. */
export default makeScene2D(function* (view) {
  view.fill("#050505");
  const code = createRef<Code>();
  const note = createRef<Txt>();
  view.add(
    <>
      <Code
        ref={code}
        x={-620}
        y={-40}
        offset={[-1, 0]}
        fill={"#f5f5f7"}
        fontFamily={"Commit Mono, ui-monospace, monospace"}
        fontSize={40}
        lineHeight={64}
        code={`async function total(order) {\n  let sum = 0;\n  for (const line of order.lines) {\n    sum += await price(line);\n  }\n  return sum;\n}`}
      />
      <Txt ref={note} x={-620} y={330} offset={[-1, 0]} fill={"#a9a9b0"} fontFamily={"Sofia Sans, system-ui, sans-serif"} fontSize={40} text={"Chaque prix attend le précédent."} />
    </>,
  );
  yield* waitFor(1);
  yield* all(
    code().code.edit(1)`async function total(order) {
  ${replace("let sum = 0;\n  for (const line of order.lines) {\n    sum += await price(line);\n  }", "const prices = await Promise.all(order.lines.map(price));")}
  return ${replace("sum", "prices.reduce((sum, p) => sum + p, 0)")};
}`,
    note().text("Tous les prix partent ensemble.", 0.6),
  );
  yield* waitFor(1.2);
  yield* code().code.edit(0.7)`${insert("/** Total d'une commande, en centimes. */\n")}async function total(order) {
  const prices = await Promise.all(order.lines.map(price));
  return prices.reduce((sum, p) => sum + p, 0);
}`;
  yield* waitFor(1);
  yield* code().code.edit(0.7)`${remove("/** Total d'une commande, en centimes. */\n")}async function total(order) {
  const prices = await Promise.all(order.lines.map(price));
  return prices.reduce((sum, p) => sum + p, 0);
}`;
});
