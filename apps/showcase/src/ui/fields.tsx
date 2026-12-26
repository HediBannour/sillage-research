import { useId } from "react";
import { FluidSegmentedControl } from "@/interactions/fluid-segmented-control";
import type { AnyValues, Control, Controls } from "~/lib/demo";
import { tongue } from "~/lib/tongue";

export function Switch({ label, checked, disabled, onChange }: { label: string; checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center justify-between gap-4 text-sm has-disabled:cursor-default has-disabled:text-ink-3">
      <span>{label}</span>
      <span className="relative inline-flex">
        <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="peer absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-default" />
        <span
          aria-hidden="true"
          className="h-5 w-9 rounded-full border border-edge p-[3px] outline-mark outline-offset-2 transition-colors duration-(--sr-dur-quick) peer-checked:border-mark peer-checked:bg-mark peer-focus-visible:outline-2 peer-checked:[&>i]:translate-x-4 peer-checked:[&>i]:bg-on-mark"
        >
          <i className="block size-3 rounded-full bg-edge transition-[translate,background-color] duration-(--sr-dur-quick) ease-move" />
        </span>
      </span>
    </label>
  );
}

function Field({ control, value, onChange }: { control: Control; value: AnyValues[string]; onChange: (v: AnyValues[string]) => void }) {
  const id = useId();
  if (control.kind === "toggle") return <Switch label={control.label} checked={Boolean(value)} onChange={onChange} />;
  if (control.kind === "range") {
    const at = (Number(value) - control.min) / (control.max - control.min);
    return (
      <div className="py-2 text-sm">
        <div className="flex justify-between gap-4">
          <label htmlFor={id}>{control.label}</label>
          <output htmlFor={id} className="font-code text-xs leading-5 text-ink-2 tabular-nums">
            {Number(value).toLocaleString("fr-FR")}{control.unit && ` ${control.unit}`}
          </output>
        </div>
        <input
          id={id}
          type="range"
          min={control.min}
          max={control.max}
          step={control.step}
          value={Number(value)}
          onChange={(e) => onChange(e.target.valueAsNumber)}
          className="range mt-1 w-full"
          style={{ ["--at" as string]: `${at * 100}%` }}
        />
      </div>
    );
  }
  const short = control.options.length <= 3 && control.options.join("").length <= 20;
  return (
    <div className="py-2 text-sm">
      {short ? (
        <div className="flex items-center justify-between gap-4">
          <span className="min-w-0">{control.label}</span>
          <FluidSegmentedControl className="shrink-0" size="sm" label={control.label} options={control.options.map((o) => ({ value: o, label: o }))} value={String(value)} onChange={onChange} />
        </div>
      ) : (
        <label htmlFor={id} className="flex items-center justify-between gap-4">
          <span>{control.label}</span>
          <select id={id} value={String(value)} onChange={(e) => onChange(e.target.value)} className="min-h-8 max-w-40 rounded-control border border-edge bg-card ps-2.5 pe-2 text-ink pointer-coarse:min-h-11 pointer-coarse:text-base">
            {control.options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}

export function Fields({ controls, values, onChange }: { controls: Controls; values: AnyValues; onChange: (v: AnyValues) => void }) {
  return Object.entries(controls).map(([key, control]) => (
    <Field key={key} control={control} value={values[key] ?? control.value} onChange={(v) => onChange({ ...values, [key]: v })} />
  ));
}

/** La langue des textes dans ce qui se copie. L'aperçu, lui, garde ceux du site. */
export function TongueField({ className = "" }: { className?: string }) {
  const value = tongue.use();
  return (
    <div className={`flex min-h-10 items-center justify-between gap-4 text-sm text-ink-2 ${className}`}>
      <span>Textes de l’interface copiée</span>
      <FluidSegmentedControl className="shrink-0" size="sm" label="Textes de l’interface copiée" options={[{ value: "fr", label: "Français" }, { value: "en", label: "Anglais" }]} value={value} onChange={tongue.set} />
    </div>
  );
}
