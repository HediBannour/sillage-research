import { useEffect, useState } from "react";
import { LogStream, type LogLine } from "@/agent-ui/log-stream";
import { defineDemo } from "~/lib/demo";

// #region exemple
const SCRIPT: [LogLine["level"], string][] = [
  ["info", "GET /v1/invoices 200 en 41 ms"],
  ["info", "GET /v1/invoices/inv_118 200 en 18 ms"],
  ["info", "POST /v1/refunds 201 en 96 ms"],
  ["warn", "File des courriels\u00a0: 38 messages en attente"],
  ["info", "Nouvelle tentative vers le service de signature"],
  ["info", "Nouvelle tentative vers le service de signature"],
  ["info", "Nouvelle tentative vers le service de signature"],
  ["error", "Le service de signature n’a pas répondu en 5 s"],
  ["info", "Bascule sur la région de secours"],
  ["info", "POST /v1/signatures 200 en 212 ms"],
];
const lineAt = (i: number): LogLine => {
  const [level, text] = SCRIPT[i % SCRIPT.length] ?? ["info", ""];
  const s = 7331 + i * 2;
  const two = (n: number) => String(n).padStart(2, "0");
  return { id: String(i), level, text, time: `14:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` };
};
// #endregion

function Live({ gap, run }: { gap: number; run: boolean }) {
  const [count, setCount] = useState(16);
  useEffect(() => {
    if (!run) return;
    const timer = setInterval(() => setCount((n) => Math.min(n + 1, 600)), gap);
    return () => clearInterval(timer);
  }, [gap, run]);
  return <LogStream label="Journal de l’API" lines={Array.from({ length: count }, (_, i) => lineAt(i))} className="h-80 w-[36rem] max-w-full" />;
}

export default defineDemo({
  controls: { gap: { kind: "range", label: "Une ligne toutes les", min: 100, max: 2000, step: 100, value: 700, unit: "ms" } },
  render: ({ gap }, mini, _, seen = false) => <Live gap={gap} run={!mini || seen} />,
  usage: ({ gap }) => ({
    hooks: `const [count, setCount] = useState(16);\nuseEffect(() => {\n  const timer = setInterval(() => setCount((n) => n + 1), ${gap});\n  return () => clearInterval(timer);\n}, []);`,
    jsx: '<LogStream\n  label="Journal de l’API"\n  lines={Array.from({ length: count }, (_, i) => lineAt(i))}\n  className="h-80 w-[36rem] max-w-full"\n/>',
  }),
});
