import { useEffect, useRef } from "react";
import { ToastStack, useToasts, type Toast, type ToastStackProps } from "@/interactions/toast-stack";
import { defineDemo, prop, tag } from "~/lib/demo";
import { Button } from "~/ui/button";

// #region exemple
const NEWS: Omit<Toast, "id">[] = [
  { title: "Facture 2026-118 envoyée", detail: "À compta@studio-hexa.example", tone: "good" },
  { title: "3 conversations archivées", action: { label: "Annuler", onClick: () => undefined } },
  { title: "L’export n’a pas pu démarrer", detail: "Le disque est plein. Libérez 2 Go, puis relancez.", tone: "bad", duration: 0 },
  { title: "Nadia a rejoint le projet", tone: "info" },
];
// #endregion

function Desk({ position, visible }: { position: NonNullable<ToastStackProps["position"]>; visible: number }) {
  const { toasts, push, dismiss } = useToasts([{ ...NEWS[3], id: "a", title: "Nadia a rejoint le projet", duration: 0 }, { ...NEWS[1], id: "b", title: "3 conversations archivées", duration: 0 }, { ...NEWS[0], id: "c", title: "Facture 2026-118 envoyée", duration: 0 }]);
  const next = useRef(1);
  useEffect(() => {
    next.current = 1;
  }, []);
  return (
    <div className="relative flex size-full min-h-[30rem] flex-1 items-center justify-center">
      <Button
        look="primary"
        onClick={() => {
          const news = NEWS[next.current % NEWS.length];
          next.current += 1;
          if (news) push(news);
        }}
      >
        Envoyer un message
      </Button>
      <ToastStack toasts={toasts} onDismiss={dismiss} position={position} visible={visible} contained />
    </div>
  );
}

export default defineDemo({
  fill: true,
  controls: {
    position: { kind: "select", label: "Coin", options: ["bottom-end", "bottom-center", "top-end"], value: "bottom-center" },
    visible: { kind: "range", label: "Visibles une fois empilés", min: 1, max: 5, step: 1, value: 3 },
  },
  render: ({ position, visible }) => <Desk position={position} visible={visible} />,
  usage: ({ position, visible }) => ({
    hooks: "const { toasts, push, dismiss } = useToasts();\nconst [next, setNext] = useState(0);\nconst announce = () => {\n  const news = NEWS[next % NEWS.length];\n  if (news) push(news);\n  setNext(next + 1);\n};",
    jsx: `<>\n  <button type="button" onClick={announce} className="min-h-10 rounded-(--sr-radius-control) border border-(--sr-edge) px-4 text-sm font-medium">\n    Envoyer un message\n  </button>\n  ${tag("ToastStack", ["toasts={toasts}", "onDismiss={dismiss}", prop("position", position, "bottom-end"), prop("visible", visible, 3)])}\n</>`,
  }),
});
