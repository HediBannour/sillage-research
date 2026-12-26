export type BlockKind = "title" | "text" | "task";
export interface Block {
  id: string;
  kind: BlockKind;
  text: string;
  done?: boolean;
  /** Qui s'en charge. */
  who?: string;
}
export interface Page {
  id: string;
  folder: string;
  title: string;
  blocks: Block[];
}
export type Change =
  | { do: "write"; page: string; block: string; text: string }
  | { do: "split"; page: string; block: string; at: number; id: string }
  | { do: "join"; page: string; block: string }
  | { do: "tick"; page: string; block: string; done: boolean }
  | { do: "add"; page: string; block: Block }
  | { do: "order"; page: string; tasks: string[] }
  | { do: "rename"; page: string; title: string }
  | { do: "create"; page: Page; at?: number }
  | { do: "delete"; page: string };

/** Ce que l'on tape au début d'une ligne change sa nature, sans menu. */
const SIGNS: [RegExp, BlockKind][] = [
  [/^#\s/, "title"],
  [/^\[ ?\]\s/, "task"],
];

/** Ce texte change la nature de sa ligne : un seul passage, à ne pas confondre avec une frappe ordinaire. */
export const hasSign = (text: string) => SIGNS.some(([shape]) => shape.test(text));

/** Remet des tâches dans un nouvel ordre sans déplacer le texte qui les entoure. */
export function orderTasks(blocks: readonly Block[], ids: readonly string[]): Block[] {
  const tasks = ids.map((id) => blocks.find((b) => b.id === id)).filter((b) => b !== undefined);
  let next = 0;
  return blocks.map((b) => (ids.includes(b.id) ? (tasks[next++] ?? b) : b));
}

function changeBlocks(blocks: Block[], change: Change): Block[] {
  switch (change.do) {
    case "write":
      return blocks.map((b) => {
        if (b.id !== change.block) return b;
        const sign = b.kind === "text" ? SIGNS.find(([shape]) => shape.test(change.text)) : undefined;
        return sign ? { ...b, kind: sign[1], text: change.text.replace(sign[0], "") } : { ...b, text: change.text };
      });
    case "split":
      return blocks.flatMap((b): Block[] => {
        if (b.id !== change.block) return [b];
        // Entrée sur une tâche vide rend la main au texte : c'est ainsi que l'on sort d'une liste.
        if (b.kind === "task" && b.text === "") return [{ id: b.id, kind: "text", text: "" }];
        return [
          { ...b, text: b.text.slice(0, change.at) },
          { id: change.id, kind: b.kind === "task" ? "task" : "text", text: b.text.slice(change.at) },
        ];
      });
    case "join": {
      const at = blocks.findIndex((b) => b.id === change.block);
      const [before, self] = [blocks[at - 1], blocks[at]];
      if (!self) return blocks;
      if (self.kind !== "text") return blocks.map((b) => (b === self ? { id: b.id, kind: "text", text: b.text } : b));
      if (!before) return blocks;
      return blocks.filter((b) => b !== self).map((b) => (b === before ? { ...b, text: b.text + self.text } : b));
    }
    case "tick":
      return blocks.map((b) => (b.id === change.block ? { ...b, done: change.done } : b));
    case "add":
      return [...blocks, change.block];
    case "order":
      return orderTasks(blocks, change.tasks);
    default:
      return blocks;
  }
}

export function reduce(pages: Page[], change: Change): Page[] {
  if (change.do === "create") return change.at === undefined ? [...pages, change.page] : pages.toSpliced(change.at, 0, change.page);
  if (change.do === "delete") return pages.filter((p) => p.id !== change.page);
  return pages.map((p) => (p.id !== change.page ? p : change.do === "rename" ? { ...p, title: change.title } : { ...p, blocks: changeBlocks(p.blocks, change) }));
}

export const tasksOf = (page: Page) => page.blocks.filter((b) => b.kind === "task");
export const nameOf = (page: Page) => page.title.trim() || "Page sans titre";
export const newId = () => crypto.randomUUID().slice(0, 8);

/** Les pages que l'on peut créer. Ajoutez les vôtres : la palette et l'écran de départ les proposent. */
export const MODELS: { title: string; hint: string; blocks: () => Omit<Block, "id">[] }[] = [
  { title: "Page vide", hint: "Un titre, et la place d’écrire", blocks: () => [{ kind: "text", text: "" }] },
  {
    title: "Compte rendu",
    hint: "Décidé, à trancher, à faire",
    blocks: () => [
      { kind: "title", text: "Décidé" },
      { kind: "text", text: "" },
      { kind: "title", text: "Reste à trancher" },
      { kind: "text", text: "" },
      { kind: "title", text: "À faire" },
      { kind: "task", text: "" },
    ],
  },
];
