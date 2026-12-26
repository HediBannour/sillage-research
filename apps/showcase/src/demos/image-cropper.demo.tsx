import { useEffect, useRef, useState } from "react";
import { ImageCropper, type Crop } from "@/interactions/image-cropper";
import { defineDemo, indent, prop, tag } from "~/lib/demo";
import { IMAGE_NOTE, PLATES, SCENE } from "~/lib/scene";
import { Button } from "~/ui/button";

const SHAPES: Record<string, { ratio: number; round: boolean; seen: number[]; label: string }> = {
  Profil: { ratio: 1, round: true, seen: [56, 32, 20], label: "Photo de profil" },
  Produit: { ratio: 0.8, round: false, seen: [64, 32], label: "Photo du produit" },
  Couverture: { ratio: 2.5, round: false, seen: [120], label: "Photo de couverture" },
};

function Framing({ shape, size }: { shape: string; size: number }) {
  const { label, ...form } = SHAPES[shape] ?? { ratio: 1, round: true, seen: [56], label: "Photo de profil" };
  const [photo, setPhoto] = useState<Blob | string>(PLATES[1]?.src ?? "");
  const [done, setDone] = useState<{ url: string; blob: Blob; crop: Crop } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => () => void (done && URL.revokeObjectURL(done.url)), [done]);
  return (
    <div className={`w-full ${form.ratio > 2 ? "max-w-lg" : "max-w-xs"}`}>
      {done ? (
        <div>
          <img src={done.url} alt={label} className={`w-full ${form.round ? "rounded-full" : "rounded-panel"}`} />
          <p className="mt-4 text-sm text-ink-2"><bdi>{`${Math.min(size, done.crop.width)} pixels de large, ${Math.round(done.blob.size / 1000)} Ko.`}</bdi> Ni lieu, ni date, ni nom d’appareil.</p>
          <Button className="mt-4" onClick={() => setDone(null)}>Recadrer</Button>
        </div>
      ) : (
        <>
          <ImageCropper src={photo} label={label} {...form} size={size} onDone={(blob, crop) => setDone({ blob, crop, url: URL.createObjectURL(blob) })} className="max-w-none" />
          <input ref={input} type="file" accept="image/*" tabIndex={-1} aria-label="Votre photo" className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; if (file) setPhoto(file); }} />
          <Button className="mt-6" onClick={() => input.current?.click()}>Essayer avec votre photo</Button>
          <p className="mt-2 text-xs text-ink-3">Elle ne quitte pas cette page.</p>
        </>
      )}
    </div>
  );
}

export default defineDemo({
  controls: {
    shape: { kind: "select", label: "Forme", options: ["Profil", "Produit", "Couverture"], value: "Profil" },
    size: { kind: "range", label: "Largeur demandée", min: 128, max: 2048, step: 64, value: 512, unit: "px" },
  },
  presets: [
    { label: "Photo de profil", set: { shape: "Profil", size: 512 } },
    { label: "Fiche produit", set: { shape: "Produit", size: 768 } },
    { label: "Couverture", set: { shape: "Couverture", size: 1536 } },
  ],
  render: ({ shape, size }) => <Framing key={shape} shape={shape} size={size} />,
  act: async (hand) => {
    await hand.drag("[role=application]", [[0.66, 0.62], [0.36, 0.56]], { ms: 900 });
    await hand.wait(200);
    await hand.slide("input[type=range]", 24, 1000);
    await hand.wait(300);
    await hand.drag("[role=application]", [0.34, 0.66], { ms: 900 });
    await hand.press(["[role=group] button", 0]);
    await hand.wait(700);
    await hand.press(["[role=group] button", -1]);
    await hand.wait(2000);
  },
  usage: ({ shape, size }) => {
    const { label, ratio, round, seen } = SHAPES[shape] ?? { label: "Photo de profil", ratio: 1, round: true, seen: [56] };
    const cropper = tag("ImageCropper", ["src={IMAGE}", `label="${label}"`, prop("ratio", ratio, 1), prop("round", round, false), prop("size", size, 512), `seen={[${seen.join(", ")}]}`, "onDone={(photo) => setDone(URL.createObjectURL(photo))}"]);
    return {
      hooks: `${IMAGE_NOTE}\n${SCENE}\nconst [done, setDone] = useState("");`,
      jsx: `<div className="grid w-full max-w-sm gap-6">\n${indent(cropper)}\n  {done && <img src={done} alt="${label}" className="w-40${round ? " rounded-full" : ""}" />}\n</div>`,
    };
  },
});
