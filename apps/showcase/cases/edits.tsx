import { useEffect, useRef, useState } from "react";
import { MemoryList, type Memory } from "@/agent-ui/memory-list";
import { QuestionCard, type AgentQuestion } from "@/agent-ui/question-card";
import { ColorPicker } from "@/interactions/color-picker";
import { ImageCropper } from "@/interactions/image-cropper";
import { InlineEdit } from "@/interactions/inline-edit";
import { MarqueeSelect } from "@/interactions/marquee-select";
import { tell, Value, type Scenes } from "./kit";

const after = (ms: number, fails = false) => new Promise<void>((done, no) => setTimeout(() => (fails ? no(new Error("panne")) : done()), ms));

// --- Question d'un agent ---
const ASKED: AgentQuestion[] = [
  { id: "twins", text: "Que faire des doublons ?", why: "Trente-huit articles existent déjà.", options: [{ id: "keep", label: "Garder les vôtres", hint: "Le fichier est ignoré pour ces articles, et vos prix ne bougent pas." }, { id: "replace", label: "Prendre les nouveaux" }, { id: "ask", label: "Demander à chaque fois" }], suggested: "keep" },
  { id: "columns", text: "Quoi reprendre ?", many: true, options: [{ id: "names", label: "Noms" }, { id: "photos", label: "Photos" }, { id: "sizes", label: "Poids" }] },
];
function Ask({ refusals = 0, then }: { refusals?: number; then?: AgentQuestion[] }) {
  const [questions, setQuestions] = useState(ASKED);
  const left = useRef(refusals);
  return (
    <div className="w-[30rem]">
      <QuestionCard
        agent="Léo"
        questions={questions}
        onAnswer={async (answers) => {
          tell(JSON.stringify(answers));
          await after(80, left.current-- > 0);
          if (then) setTimeout(() => setQuestions(then), 200);
        }}
        onDefer={() => {
          tell("à lui");
          return after(80);
        }}
      />
    </div>
  );
}

// --- Mémoire ---
const KEPT: Memory[] = [
  { id: "tone", text: "Vous tutoyez les clients.", source: "Dit par vous le 3 mars" },
  { id: "noon", text: "Vos devis partent avant midi.", source: "Vu dans 14 envois", guessed: true },
  { id: "place", text: "Votre atelier est à Lyon.", source: "Dit par vous le 12 mars" },
];
function Remember({ fails = false }: { fails?: boolean }) {
  const [items, setItems] = useState(KEPT);
  const [paused, setPaused] = useState(false);
  const change = (what: string, next: (all: Memory[]) => Memory[]) => {
    tell(what);
    return after(250, fails).then(() => setItems(next));
  };
  return (
    <>
      <MemoryList
        label="Ce que Léo retient"
        items={items}
        onForget={(id) => change(`oublier ${id}`, (all) => all.filter((one) => one.id !== id))}
        onRestore={(memory) => change(`remettre ${memory.id}`, (all) => KEPT.filter((one) => one.id === memory.id || all.some((kept) => kept.id === one.id)))}
        onEdit={(id, text) => change(`corriger ${id} : ${text}`, (all) => all.map((one) => (one.id === id ? { ...one, text } : one)))}
        paused={paused}
        onPausedChange={(next) => {
          tell(next ? "pause" : "reprise");
          return after(250, fails).then(() => setPaused(next));
        }}
        onConfirm={(id) => change(`juste ${id}`, (all) => all.map((one) => (one.id === id ? { ...one, guessed: false } : one)))}
      />
      <Value>{items.map((one) => one.id).join(" ")}</Value>
    </>
  );
}

// --- Texte corrigé sur place ---
function Name({ start = "Collection de printemp", fails = false, multiline = false, check }: { start?: string; fails?: boolean; multiline?: boolean; check?: (text: string) => string | null }) {
  const [name, setName] = useState(start);
  return (
    <>
      <h2 className="text-2xl font-medium">
        <InlineEdit
          label="Nom"
          value={name}
          multiline={multiline}
          check={check}
          onSave={async (next) => {
            tell(next);
            await after(300, fails);
            setName(next);
          }}
        />
      </h2>
      <p id="under">Ce qui suit ne doit pas bouger.</p>
      <input aria-label="Ailleurs" className="mt-4 border" />
      <Value>{name}</Value>
    </>
  );
}

// --- Photo à cadrer ---
/** Une photo de 800 sur 400 : rouge à gauche, bleue à droite, avec un coin vert en haut à gauche. */
function paint(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [800, 400];
  const pen = canvas.getContext("2d");
  if (pen) for (const [color, left, side] of [["#ff0000", 0, 400], ["#0000ff", 400, 400], ["#00ff00", 0, 60]] as const) {
    pen.fillStyle = color;
    pen.fillRect(left, 0, side, side);
  }
  return canvas;
}
const near = (v: number) => (v > 200 ? 1 : 0);
/** Ce qu'il y a au bord de la photo rendue : gauche, droite, haut, bas. */
async function edges(blob: Blob) {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [bitmap.width, bitmap.height];
  const pen = canvas.getContext("2d");
  pen?.drawImage(bitmap, 0, 0);
  const [w, h] = [bitmap.width, bitmap.height];
  const at = (x: number, y: number) => {
    const [r = 0, g = 0, b = 0] = pen?.getImageData(x, y, 1, 1).data ?? [];
    return near(r) && near(g) && near(b) ? "blanc" : near(r) ? "rouge" : near(b) ? "bleu" : near(g) ? "vert" : "autre";
  };
  return `${w}x${h} ${at(3, h >> 1)} ${at(w - 4, h >> 1)} ${at(w >> 1, 3)} ${at(w >> 1, h - 4)}`;
}
function Frame({ size = 100, as = "address", refusals = 0, src, type = "image/png", hole = false }: { size?: number; as?: "address" | "file"; refusals?: number; src?: string; type?: "image/webp" | "image/jpeg" | "image/png"; hole?: boolean }) {
  const [photo, setPhoto] = useState<string | Blob | null>(src ?? null);
  const left = useRef(refusals);
  useEffect(() => {
    if (src) return;
    const canvas = paint();
    if (hole) canvas.getContext("2d")?.clearRect(150, 150, 100, 100);
    canvas.toBlob((blob) => blob && setPhoto(as === "file" ? blob : canvas.toDataURL()));
  }, [as, hole, src]);
  if (!photo) return null;
  return (
    <div className="w-80">
      <ImageCropper
        src={photo}
        label="Photo"
        size={size}
        type={type}
        onDone={async (blob, crop) => {
          tell(`${blob.type} ${crop.left},${crop.top} ${crop.width}x${crop.height} tour ${crop.turn}`);
          tell(await edges(blob));
          await after(60, left.current-- > 0);
        }}
      />
    </div>
  );
}

// --- Sélection au cadre ---
function Grid({ count = 12, start = [] }: { count?: number; start?: string[] }) {
  const [picked, setPicked] = useState<string[]>(start);
  const items = Array.from({ length: count }, (_, i) => ({ id: String(i + 1), label: `${["Aube", "Brume", "Crique"][i % 3]} ${i + 1}` }));
  return (
    <>
      <MarqueeSelect label="Photos" items={items} value={picked} onChange={setPicked} least={100} className="w-[436px]">
        {(item) => <span className="block h-20 bg-lift">{item.label}</span>}
      </MarqueeSelect>
      <Value>{picked.join(" ") || "rien"}</Value>
    </>
  );
}

// --- Couleur ---
function Paint({ start = "#e0a019", inline = true }: { start?: string; inline?: boolean }) {
  const [color, setColor] = useState(start);
  return (
    <>
      <div className="w-80">
        <ColorPicker label="Liens" value={color} onChange={setColor} against={[{ label: "la page", color: "#ffffff" }]} swatches={[{ label: "Cobalt", color: "#1f5fd6" }]} inline={inline} />
      </div>
      <Value>{color}</Value>
    </>
  );
}

export const edits: Scenes = {
  ask: () => <Ask />,
  "ask-refused": () => <Ask refusals={1} />,
  "ask-next": () => <Ask then={[{ id: "when", text: "Et quand ?", options: [{ id: "now", label: "Tout de suite" }, { id: "later", label: "Demain" }] }]} />,
  memory: () => <Remember />,
  "memory-refused": () => <Remember fails />,
  name: () => <Name />,
  "name-refused": () => <Name fails />,
  "name-long": () => <div className="w-64"><Name start="Collection de printemps et tout début d’été" /></div>,
  "name-check": () => <Name check={(text) => (text.length > 30 ? "Trente lettres au plus." : null)} />,
  note: () => <Name multiline start={"Douze pièces.\nPhotos jeudi."} />,
  crop: () => <Frame />,
  "crop-small": () => <Frame size={1000} />,
  "crop-file": () => <Frame as="file" />,
  "crop-refused": () => <Frame refusals={1} />,
  "crop-broken": () => <Frame src="data:image/png;base64,rien" />,
  "crop-webp": () => <Frame type="image/webp" />,
  "crop-webp-hole": () => <Frame type="image/webp" hole />,
  "crop-jpeg-hole": () => <Frame type="image/jpeg" hole />,
  photos: () => <Grid />,
  "photos-long": () => <Grid count={60} />,
  color: () => <Paint />,
  "color-float": () => <Paint inline={false} />,
};
