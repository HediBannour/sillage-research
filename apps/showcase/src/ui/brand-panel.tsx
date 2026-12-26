import { useEffect, useRef, useState } from "react";
import { brandCss, hasFont, readFont, setBrand, useBrand, verdict } from "~/lib/brand";
import { fontOf, hexOf, isPlain, PLAIN } from "~/lib/palette";
import { Button } from "~/ui/button";
import { CopyButton } from "~/ui/code";
import { Fields } from "~/ui/fields";

export const PANEL = "votre-marque";
const FIELD = "h-10 min-w-0 rounded-control border border-edge bg-card px-3 text-sm text-ink outline-mark focus-visible:outline-2 pointer-coarse:h-11 pointer-coarse:text-base";
const MODES = [
  { mode: "light", name: "En clair", moved: "Foncée pour se voir sur le blanc." },
  { mode: "dark", name: "En sombre", moved: "Éclaircie pour se voir sur le noir." },
] as const;

/** Le point qui résume la marque choisie, dans la navigation. */
export function BrandDot() {
  const { color } = useBrand();
  return <span aria-hidden="true" className={`size-3.5 rounded-full ${color ? "" : "border border-edge"}`} style={color ? { background: color } : undefined} />;
}

/** Une couleur, un arrondi, une police : toutes les pièces du site les prennent aussitôt, et ce que l'on copie aussi. */
export function BrandPanel() {
  const brand = useBrand();
  // Ce qui est tapé, tant que ce n'est pas encore une couleur ou un nom complet.
  const [typed, setTyped] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const [known, setKnown] = useState(true);
  useEffect(() => {
    // Mesurer attend que l'on ait fini d'écrire : « Int » n'est pas une police manquante.
    const later = setTimeout(() => setKnown(!brand.font || hasFont(brand.font)), 400);
    return () => clearTimeout(later);
  }, [brand.font]);
  const wrong = typed !== null && typed.trim() !== "" && !hexOf(typed);
  const plain = isPlain(brand);
  const open = async (chosen: File | undefined) => {
    if (!chosen) return;
    const name = await readFont(chosen).catch(() => "");
    setFailed(!name);
    if (name) setBrand({ font: name });
  };
  return (
    <div
      id={PANEL}
      popover="auto"
      role="dialog"
      aria-labelledby={`${PANEL}-titre`}
      className="fixed inset-auto start-3 end-3 bottom-3 m-0 max-h-[min(44rem,calc(100dvh-1.5rem))] w-auto max-sm:max-h-[62dvh] overflow-y-auto overscroll-contain rounded-panel border-0 bg-surface p-5 text-ink shadow-float sm:end-auto sm:w-88 lg:start-[17rem]"
    >
      <div className="flex min-h-8 items-center justify-between gap-4">
        <h2 id={`${PANEL}-titre`} className="font-medium">Votre marque</h2>
        <Button look="quiet" className="-me-2 min-h-8! px-2.5!" disabled={plain} onClick={() => { setTyped(null); setFailed(false); setBrand(PLAIN); }}>Effacer</Button>
      </div>
      <p className="mt-1 text-sm text-ink-2">Toutes les pièces la prennent, et le code comme les prompts que vous copiez.</p>

      <div className="mt-5 text-sm">
        <label htmlFor={`${PANEL}-code`}>Couleur</label>
        <div className="mt-1.5 flex gap-2">
          <input
            type="color"
            aria-label="Choisir la couleur"
            value={brand.color || "#0a0a0b"}
            onChange={(e) => { setTyped(null); setBrand({ color: e.target.value }); }}
            className="size-10 shrink-0 cursor-pointer rounded-control border border-edge bg-card p-1 pointer-coarse:size-11 [&::-webkit-color-swatch]:rounded-[5px] [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
          />
          <input
            id={`${PANEL}-code`}
            type="text"
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            placeholder="#2563eb"
            value={typed ?? brand.color}
            aria-invalid={wrong || undefined}
            aria-describedby={wrong ? `${PANEL}-faux` : undefined}
            onChange={(e) => {
              setTyped(e.target.value);
              const hex = hexOf(e.target.value);
              if (hex || !e.target.value.trim()) setBrand({ color: hex });
            }}
            onBlur={() => !wrong && setTyped(null)}
            className={`${FIELD} flex-1 font-code`}
          />
        </div>
        {wrong && <p id={`${PANEL}-faux`} className="mt-1.5 text-bad">Un code à trois ou six signes, comme #2563eb.</p>}
        <ul className="mt-3 grid grid-cols-2 gap-2">
          {verdict(brand).map(({ mark, on, paper, ratio, moved }, i) => {
            const side = MODES[i];
            return side && (
              <li key={side.mode} className="branded rounded-control border border-rule p-3 text-center text-ink" data-mode={side.mode} style={{ background: paper }}>
                <span className="block rounded-(--sr-radius-control) px-3 py-2 font-medium" style={{ background: mark, color: on }}>{side.name}</span>
                <span className="mt-2 block text-xs text-ink-2 tabular-nums">{moved ? side.moved : `Contraste ${ratio.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}:1`}</span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-3">
        <Fields
          controls={{ tint: { kind: "toggle", label: "Teinter aussi les gris", value: false }, radius: { kind: "range", label: "Arrondi", min: 0, max: 20, step: 1, value: PLAIN.radius, unit: "px" } }}
          values={{ tint: brand.tint, radius: brand.radius }}
          onChange={(next) => setBrand({ tint: next.tint === true, radius: Number(next.radius) })}
        />
      </div>

      <div className="mt-2 text-sm">
        <label htmlFor={`${PANEL}-police`}>Police</label>
        <div className="mt-1.5 flex gap-2">
          <input
            id={`${PANEL}-police`}
            type="text"
            autoComplete="off"
            spellCheck={false}
            placeholder="Celle de votre projet"
            value={brand.font}
            aria-describedby={known ? undefined : `${PANEL}-absente`}
            onChange={(e) => setBrand({ font: e.target.value.trimStart().slice(0, 60) })}
            onBlur={(e) => setBrand({ font: fontOf(e.target.value) })}
            className={`${FIELD} flex-1`}
          />
          <Button className="shrink-0 px-3!" onClick={() => file.current?.click()}>Fichier</Button>
          <input ref={file} type="file" accept=".woff2,.woff,.ttf,.otf" aria-label="Ouvrir un fichier de police" tabIndex={-1} className="hidden" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ""; }} />
        </div>
        {failed && <p role="alert" className="mt-1.5 text-bad">Ce fichier n’est pas une police lisible.</p>}
        {!known && <p id={`${PANEL}-absente`} className="mt-1.5 text-ink-2">Absente de cet appareil&nbsp;: l’aperçu garde la police du site. Le fichier de votre police suffit à la voir ici.</p>}
      </div>

      <div className="mt-5 border-t border-rule pt-4">
        <CopyButton look="primary" text={brandCss} label="Copier les variables" className={`w-full ${plain ? "pointer-events-none opacity-50" : ""}`} />
        <p className="mt-2.5 text-sm text-ink-2">À poser une fois dans la feuille principale de votre projet.</p>
      </div>
    </div>
  );
}
