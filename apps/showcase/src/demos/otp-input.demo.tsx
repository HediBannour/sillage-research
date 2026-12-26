import { useEffect, useState } from "react";
import { OtpInput, type OtpStatus } from "@/interactions/otp-input";
import { defineDemo, prop, tag } from "~/lib/demo";

function Check({ length, group, kind, status }: { length: number; group: number; kind: "digits" | "letters-digits"; status: string }) {
  const good = kind === "digits" ? "48291374".slice(0, length) : "K7D2QP4X".slice(0, length);
  const [code, setCode] = useState(status === "essayer" ? "" : good);
  const [own, setOwn] = useState<OtpStatus>("idle");
  useEffect(() => {
    if (own !== "checking") return;
    const timer = setTimeout(() => setOwn(code === good ? "success" : "error"), 1100);
    return () => clearTimeout(timer);
  }, [own, code, good]);
  const shown = status === "essayer" ? own : (status as OtpStatus);
  const says: Record<OtpStatus, string> = {
    idle: `Pour l’essai, le bon code est ${good}.`,
    checking: "Vérification…",
    error: "Ce code n’est pas le bon. Vérifiez le dernier message reçu.",
    success: "Code accepté.",
  };
  return (
    <OtpInput
      label="Code reçu par SMS"
      length={length}
      group={group}
      kind={kind}
      value={code}
      status={shown}
      message={says[shown]}
      onChange={(next) => {
        setCode(next);
        setOwn("idle");
      }}
      onComplete={() => setOwn("checking")}
    />
  );
}

export default defineDemo({
  controls: {
    status: { kind: "select", label: "Suite donnée", options: ["essayer", "checking", "error", "success"], value: "essayer" },
    length: { kind: "range", label: "Caractères", min: 4, max: 8, step: 1, value: 6 },
    group: { kind: "range", label: "Taille d’un groupe", min: 0, max: 4, step: 1, value: 3 },
    kind: { kind: "select", label: "Caractères acceptés", options: ["digits", "letters-digits"], value: "digits" },
  },
  presets: [
    { label: "À essayer", set: { status: "essayer" } },
    { label: "Refusé", set: { status: "error" } },
    { label: "Accepté", set: { status: "success" } },
  ],
  render: (v) => <Check key={`${v.length}${v.kind}${v.status}`} {...v} />,
  usage: ({ length, group, kind, status }) => ({
    hooks: [
      'const [code, setCode] = useState("");',
      `const [status, setStatus] = useState<"idle" | "checking" | "error" | "success">("${status === "essayer" ? "idle" : status}");`,
      "// À remplacer par l'appel qui vérifie le code.",
      `const verify = (given: string) => setStatus(given === "${(kind === "digits" ? "48291374" : "K7D2QP4X").slice(0, length)}" ? "success" : "error");`,
    ].join("\n"),
    jsx: tag("OtpInput", [
      'label="Code reçu par SMS"',
      prop("length", length, 6),
      prop("group", group, 3),
      prop("kind", kind, "digits"),
      "value={code}",
      'onChange={(next) => { setCode(next); setStatus("idle"); }}',
      "onComplete={verify}",
      "status={status}",
      'message={status === "error" ? "Ce code n’est pas le bon." : status === "success" ? "Code accepté." : undefined}',
    ]),
  }),
});
