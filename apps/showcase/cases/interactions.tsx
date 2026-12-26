import { useState } from "react";
import { ActionMenu } from "@/interactions/action-menu";
import { BeforeAfter } from "@/interactions/before-after";
import { ComboBox } from "@/interactions/combo-box";
import { CommandPalette } from "@/interactions/command-palette";
import { FileTree, type FileNode } from "@/interactions/file-tree";
import { FluidSegmentedControl } from "@/interactions/fluid-segmented-control";
import { HintTooltip } from "@/interactions/hint-tooltip";
import { MagneticDropzone } from "@/interactions/magnetic-dropzone";
import { MediaLightbox } from "@/interactions/media-lightbox";
import { ModalDialog } from "@/interactions/modal-dialog";
import { MorphingTabs } from "@/interactions/morphing-tabs";
import { NumberStepper } from "@/interactions/number-stepper";
import { OtpInput } from "@/interactions/otp-input";
import { PickerCarousel } from "@/interactions/picker-carousel";
import { PresenceStack } from "@/interactions/presence-stack";
import { PricingSwitcher } from "@/interactions/pricing-switcher";
import { QuoteTicker } from "@/interactions/quote-ticker";
import { ScrollStory } from "@/interactions/scroll-story";
import { SheetDrawer } from "@/interactions/sheet-drawer";
import { SkeletonReveal } from "@/interactions/skeleton-reveal";
import { SnapRangeSlider } from "@/interactions/snap-range-slider";
import { StateButton } from "@/interactions/state-button";
import { SwipeRow } from "@/interactions/swipe-row";
import { ThemeSwitcher, type ThemeChoice } from "@/interactions/theme-switcher";
import { ToastStack, useToasts } from "@/interactions/toast-stack";
import { ToggleSwitch } from "@/interactions/toggle-switch";
import { UndoBar } from "@/interactions/undo-bar";
import { Opener, tell, useLate, useRedraw, Value, type Scenes } from "./kit";

const TOOLS = ["Claude Code", "Claude Desktop", "ChatGPT / Codex", "Cursor"].map((label) => ({ id: label, label, content: <p className="p-5">{label}</p> }));
const HEIGHTS = [0.42, 0.92];
function Sheet({ redraw = false, long = false }: { redraw?: boolean; long?: boolean }) {
  useRedraw(redraw ? 100 : 60_000);
  return (
    <Opener>
      {(open, setOpen) => (
        <SheetDrawer open={open} onOpenChange={setOpen} label="Feuille" {...(long && { detents: HEIGHTS })}>
          {long ? (
            <ul className="p-4">
              {Array.from({ length: 40 }, (_, i) => (
                <li key={i} className="py-1">
                  Ligne {i + 1}
                </li>
              ))}
              <li id="last">Dernière ligne</li>
            </ul>
          ) : (
            <p className="p-4">Contenu</p>
          )}
        </SheetDrawer>
      )}
    </Opener>
  );
}

function Undo() {
  const [page, setPage] = useState(1);
  return (
    <>
      <button id="leave" type="button" onClick={() => setPage(2)}>
        Autre page
      </button>
      {page === 1 ? (
        <UndoBar message="Conversation archivée" onCommit={() => tell("archivé")}>
          {(remove) => (
            <button id="archive" type="button" onClick={remove}>
              Archiver
            </button>
          )}
        </UndoBar>
      ) : (
        <p>Page 2</p>
      )}
    </>
  );
}

const Swipe = ({ link = false }: { link?: boolean }) => (
  <SwipeRow className="w-[500px]" forward={{ label: "Archiver", onAct: () => tell("archivé") }} back={{ label: "Supprimer", tone: "bad", onAct: () => tell("supprimé") }}>
    {link ? (
      <a href="#ailleurs" className="block p-4">
        Une conversation cliquable, sur toute la ligne
      </a>
    ) : (
      <p className="p-4">Une conversation</p>
    )}
  </SwipeRow>
);

const CLIENTS = [
  { value: "abadie", label: "Abadie" },
  { value: "martin", label: "Martin" },
  { value: "zola", label: "Zola" },
];
function Combo({ first = null }: { first?: string | null }) {
  const [value, setValue] = useState<string | null>(first);
  return (
    <>
      <Value>{String(value)}</Value>
      <ComboBox
        label="Client"
        options={CLIENTS}
        value={value}
        onChange={(next) => {
          tell(`client=${next}`);
          setValue(next);
        }}
      />
    </>
  );
}

const VIEWS = [
  { value: "week", label: "Semaine" },
  { value: "month", label: "Mois entier" },
  { value: "year", label: "Année" },
];
function Segment({ first = "week" }: { first?: string }) {
  const [value, setValue] = useState(first);
  return (
    <div className="pt-16 pb-48">
      <Value>{value}</Value>
      <FluidSegmentedControl label="Vue" value={value} onChange={setValue} options={VIEWS} />
    </div>
  );
}

const CARDS = ["1", "2", "3", "4", "5"].map((id) => ({ id, label: `Carte ${id}`, description: `Texte ${id}`, visual: <span>{id}</span> }));
function Picker() {
  const [value, setValue] = useState("1");
  return (
    <>
      <button id="reset" type="button" onClick={() => setValue("1")}>
        Revenir à la première
      </button>
      <Value>{value}</Value>
      <PickerCarousel className="w-[600px]" label="Ton" value={value} onChange={setValue} choices={CARDS} />
    </>
  );
}

function Stepper({ cap = 99 }: { cap?: number }) {
  const [value, setValue] = useState(1);
  return (
    <>
      <Value>{value}</Value>
      <NumberStepper label="Quantité" value={value} onChange={(next) => setValue(Math.min(cap, next))} />
    </>
  );
}

const SEND = { idle: "Envoyer l’invitation", loading: "Envoi", success: "Envoyée", error: "Échec" };
function Undoable() {
  useRedraw(500);
  return <StateButton onAction={() => Promise.resolve()} onUndo={() => tell("annulé")} undoFor={1500} labels={SEND} />;
}

function Toasts() {
  const { toasts, push, dismiss } = useToasts();
  return (
    <>
      <button id="one" type="button" onClick={() => push({ title: "Premier message", duration: 3000 })}>
        Un
      </button>
      <button id="two" type="button" onClick={() => push({ title: "Second message", duration: 3000 })}>
        Deux
      </button>
      <Value>{toasts.map((t) => t.title).join(" et ")}</Value>
      <ToastStack toasts={toasts} onDismiss={dismiss} />
    </>
  );
}

const TREE: FileNode[] = [{ name: "src", children: [{ name: "app.tsx" }] }];
const NOTHING: FileNode[] = [];
function LateTree() {
  const [nodes] = useLate(NOTHING, TREE);
  return <FileTree label="Fichiers" nodes={nodes} />;
}

function Slider({ first, snaps }: { first: number[]; snaps?: number[] }) {
  const [value, setValue] = useState(first);
  return (
    <div className="w-[500px]">
      <Value>{value.join("-")}</Value>
      <SnapRangeSlider label="Prix" min={0} max={400} value={value} onChange={setValue} snaps={snaps} />
    </div>
  );
}

const PRESETS = [
  { id: "ink", label: "Encre", vars: {} },
  { id: "ice", label: "Glace", vars: { "--sr-mark": "#8accff" } },
];
function Theme() {
  const [value, setValue] = useState<ThemeChoice>({ preset: "ink", mode: "dark", radius: 8 });
  return <ThemeSwitcher presets={PRESETS} value={value} onChange={setValue} />;
}

const photo = (color: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='600' height='400'><rect width='600' height='400' fill='${color}'/></svg>`)}`;
const PHOTOS = ["teal", "tomato", "gold"].map((color, i) => ({ id: color, alt: `Photo ${i + 1}`, src: photo(color) }));

const STORY = ["Un", "Deux", "Trois"].map((title) => ({ id: title, title, text: "Un pas de l’histoire." }));
const Story = () => <ScrollStory steps={STORY} scene={(progress, step) => <p id="place">{`${progress.toFixed(2)} ${step}`}</p>} />;

/** Une ligne que l'on retire : le bouton qui a ouvert la fenêtre part avec elle. */
function Gone() {
  const [open, setOpen] = useState(false);
  const [there, setThere] = useState(true);
  return (
    <>
      {there && <button type="button" id="open" onClick={() => setOpen(true)}>Retirer</button>}
      <ModalDialog
        open={open}
        onOpenChange={setOpen}
        title="Retirer la ligne ?"
        actions={
          <button type="button" id="yes" onClick={() => { tell("retiré"); setThere(false); setOpen(false); }}>
            Retirer
          </button>
        }
      />
    </>
  );
}

export const interactions: Scenes = {
  "sheet-redraw": () => <Sheet redraw />,
  "sheet-long": () => <Sheet long />,
  "sheet-answer": () => (
    <Opener>
      {(open, setOpen) => (
        <SheetDrawer open={open} onOpenChange={setOpen} label="Feuille">
          <button type="button" id="yes" className="m-4" onClick={() => { tell("choisi"); setOpen(false); }}>Choisir</button>
        </SheetDrawer>
      )}
    </Opener>
  ),
  "undo-leave": () => <Undo />,
  swipe: () => <Swipe />,
  "swipe-link": () => <Swipe link />,
  "dialog-wide": () => (
    <Opener>
      {(open, setOpen) => (
        <ModalDialog open={open} onOpenChange={setOpen} title="Comparer deux contrats" className="w-[700px]">
          <p>Contenu</p>
        </ModalDialog>
      )}
    </Opener>
  ),
  "dialog-file": () => (
    <Opener>
      {(open, setOpen) => (
        <ModalDialog open={open} onOpenChange={setOpen} title="Envoyer un fichier">
          <input id="file" type="file" aria-label="Fichier" />
        </ModalDialog>
      )}
    </Opener>
  ),
  "dialog-combo": () => (
    <Opener>
      {(open, setOpen) => (
        <ModalDialog open={open} onOpenChange={setOpen} title="Nouveau devis">
          <Combo />
        </ModalDialog>
      )}
    </Opener>
  ),
  "dialog-menu": () => (
    <Opener>
      {(open, setOpen) => (
        <ModalDialog open={open} onOpenChange={setOpen} title="Nouveau devis">
          <ActionMenu groups={[[{ id: "copy", label: "Dupliquer", onSelect: () => tell("dupliqué") }]]}>Actions</ActionMenu>
        </ModalDialog>
      )}
    </Opener>
  ),
  "dialog-segment": () => (
    <Opener>
      {(open, setOpen) => (
        <ModalDialog open={open} onOpenChange={setOpen} title="Vue">
          <Segment first="month" />
        </ModalDialog>
      )}
    </Opener>
  ),
  "dialog-state": () => (
    <Opener>
      {(open, setOpen) => (
        <ModalDialog open={open} onOpenChange={setOpen} title="Inviter" actions={<StateButton onAction={() => new Promise((done) => setTimeout(done, 400))} labels={SEND} />} />
      )}
    </Opener>
  ),
  combo: () => <Combo first="zola" />,
  "combo-create": () => <ComboBox label="Client" options={CLIENTS} value={null} onChange={(v) => tell(`choisi=${v}`)} onCreate={(text) => tell(`créé=${text}`)} />,
  "dialog-gone": () => <Gone />,
  palette: () => <CommandPalette open onOpenChange={() => undefined} commands={[{ id: "all", label: "Archiver tout", onSelect: () => tell("archivé") }]} />,
  skeleton: () => (
    <SkeletonReveal ready={false} delay={0}>
      <h3>Factures</h3>
      <table>
        <tbody>
          <tr>
            <td>Dupont</td>
            <td>1 250,00 €</td>
          </tr>
        </tbody>
      </table>
      <ul>
        <li>Solde 4 200 €</li>
      </ul>
      <div>Total 9 999 €</div>
    </SkeletonReveal>
  ),
  segment: () => <Segment />,
  picker: () => <Picker />,
  story: () => <Story />,
  stepper: () => <Stepper />,
  "stepper-cap": () => <Stepper cap={5} />,
  "state-undo": () => <Undoable />,
  toasts: () => <Toasts />,
  "tree-late": () => <LateTree />,
  dropzone: () => <MagneticDropzone onUpload={() => new Promise(() => undefined)} />,
  otp: () => <OtpInput label="Code" onComplete={(code) => tell(code)} />,
  slider: () => <Slider first={[80, 200]} />,
  "slider-snap": () => <Slider first={[95]} snaps={[100]} />,
  presence: () => <PresenceStack people={[{ id: "a", name: "Camille Roy" }]} savedAt={new Date(Date.now() - 3 * 86_400_000)} />,
  toggle: () => <ToggleSwitch checked={false} onChange={() => undefined} label="Sauvegarde" hint="Garde une copie chaque nuit" />,
  pricing: () => (
    <PricingSwitcher
      locale="en-US"
      currency="USD"
      period="year"
      onPeriodChange={() => undefined}
      onChoose={() => undefined}
      plans={[{ id: "pro", name: "Pro", audience: "Teams", monthly: 24, yearly: 24, features: ["Shared runs"], action: "Choose Pro" }]}
    />
  ),
  quotes: () => (
    <QuoteTicker
      label="Avis"
      seconds={6}
      quotes={[
        { text: "Un premier avis assez court.", name: "Camille", role: "Lyon" },
        { text: "Un second avis.", name: "Alex", role: "Lille" },
      ]}
    />
  ),
  compare: () => (
    <BeforeAfter
      className="w-[600px]"
      sides={["Avant", "Après"]}
      start={20}
      before={<div className="h-60 bg-card p-6">Avant</div>}
      after={
        <div className="h-60 bg-lift p-6 text-end">
          <button id="inside" type="button" onClick={() => tell("bouton")}>
            Bouton après
          </button>
          <p id="words">Un texte à sélectionner</p>
        </div>
      }
    />
  ),
  gallery: () => <MediaLightbox className="w-[400px]" photos={PHOTOS} />,
  themes: () => (
    <>
      <Theme />
      <Theme />
    </>
  ),
  hint: () => (
    <div className="p-20">
      <p id="already">Déjà décrit</p>
      <HintTooltip label="Aide">
        <button id="target" type="button" aria-describedby="already">
          Cible
        </button>
      </HintTooltip>
    </div>
  ),
  "tabs-narrow": () => <MorphingTabs label="Outil" tabs={TOOLS} className="w-[280px]" />,
  "tabs-narrow-rtl": () => <div dir="rtl"><MorphingTabs label="Outil" tabs={TOOLS} className="w-[280px]" /></div>,
  "hint-font": () => (
    <div style={{ fontFamily: "Georgia, serif" }}>
      <ActionMenu defaultOpen groups={[[{ id: "copy", label: "Dupliquer", keys: "Ctrl D", onSelect: () => undefined }]]}>
        Actions
      </ActionMenu>
    </div>
  ),
};
