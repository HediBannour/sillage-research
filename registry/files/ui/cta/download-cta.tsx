"use client";

import { useState, useSyncExternalStore, type ComponentProps } from "react";

export type DownloadPlatform = "mac" | "windows" | "linux" | "ios" | "android";

export interface DownloadBuild {
  id: DownloadPlatform;
  /** Le nom du système, tel que la personne le connaît. */
  name: string;
  /** Version demandée et poids du fichier : « macOS 14 ou plus, 84 Mo ». */
  detail: string;
  href: string;
}

export interface DownloadCtaProps extends Omit<ComponentProps<"div">, "children"> {
  /** Toutes les versions. La première sert quand le système n'est pas reconnu. */
  builds: readonly [DownloadBuild, ...DownloadBuild[]];
  /** Impose un système, au lieu de le reconnaître. */
  platform?: DownloadPlatform;
  /** Appelé au départ d'un téléchargement. */
  onDownload?: (id: DownloadPlatform) => void;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  download: (name: string) => `Télécharger pour ${name}`,
  systems: "Votre système",
  started: "Le téléchargement commence.",
  again: "Rien ne vient\u00a0? Relancer",
};
const MARKS: Record<DownloadPlatform, string> = {
  mac: "M3 4.5h14v9H3zM1.5 16h17",
  windows: "M3.5 3.5h6v6h-6zm7 0h6v6h-6zm-7 7h6v6h-6zm7 0h6v6h-6z",
  linux: "M3 4h14v12H3zM6 8l2.5 2L6 12m4.5 0H14",
  ios: "M6 2.5h8v15H6zM9 15.5h2",
  android: "M5 9.5a5 5 0 0 1 10 0V15H5zM6.5 3.5 8 5.5m5.5-2L12 5.5M8 8v.1M12 8v.1",
};

/** Le système de la personne, au mieux de ce que dit son navigateur. */
export function detectPlatform(): DownloadPlatform | null {
  const said = "userAgentData" in navigator ? (navigator.userAgentData as { platform?: string }).platform : undefined;
  const text = `${said ?? ""} ${navigator.userAgent}`;
  if (/android/i.test(text)) return "android";
  // Un iPad se présente comme un Mac : seul l'écran tactile le trahit.
  if (/iphone|ipad|ipod/i.test(text) || (/mac/i.test(text) && navigator.maxTouchPoints > 1)) return "ios";
  if (/win/i.test(text)) return "windows";
  if (/mac/i.test(text)) return "mac";
  return /linux|cros|x11/i.test(text) ? "linux" : null;
}
const never = () => () => {};

/** Un bouton de téléchargement qui propose la bonne version, et laisse toutes les autres à un geste. */
export function DownloadCta({ builds, platform, onDownload, labels, className = "", ...rest }: DownloadCtaProps) {
  const words = { ...LABELS, ...labels };
  const seen = useSyncExternalStore(never, detectPlatform, () => null);
  const [picked, setPicked] = useState<DownloadPlatform | null>(null);
  const [started, setStarted] = useState(0);
  const wish = picked ?? platform ?? seen;
  const build = builds.find((one) => one.id === wish) ?? builds[0];
  const leave = () => {
    setStarted((n) => n + 1);
    onDownload?.(build.id);
  };
  return (
    <div {...rest} className={`[:where(&)]:w-full [:where(&)]:max-w-sm text-(--sr-ink) ${className}`}>
      <a href={build.href} download onClick={leave} className="group/get flex min-h-16 items-center gap-4 overflow-hidden rounded-(--sr-radius-panel) bg-(--sr-mark) py-3 ps-5 pe-6 text-(--sr-on-mark) outline-(--sr-mark) outline-offset-2 transition-[background-color,scale] duration-(--sr-dur-tap) hover:bg-(--sr-mark-hover) focus-visible:outline-2 active:scale-[0.99] forced-colors:border">
        <svg viewBox="0 0 24 24" className="size-7 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {/* La flèche se pose dans son bac au départ du fichier : le geste a compté, avant même la barre du navigateur. */}
          <path key={started} d="M12 3.5v10m-4-4 4 4 4-4" className={`transition-[translate] duration-(--sr-dur-base) ease-(--sr-ease-enter) group-hover/get:translate-y-[2px] ${started ? "[transition:translate_var(--sr-dur-slow)_var(--sr-ease-settle),opacity_var(--sr-dur-quick)] starting:translate-y-[-14px] starting:opacity-0" : ""}`} />
          <path d="M4 16.5v3h16v-3" />
        </svg>
        <span key={build.id} className="min-w-0 [transition:translate_var(--sr-dur-base)_var(--sr-ease-enter),opacity_var(--sr-dur-base)] starting:translate-y-(--sr-shift-2) starting:opacity-0">
          <span className="block text-(length:--sr-text-lg)/[1.4] leading-snug font-medium">{words.download(build.name)}</span>
          <span className="block text-(length:--sr-text-sm)/[1.45] opacity-75">{build.detail}</span>
        </span>
      </a>
      <fieldset className="mt-4">
        <legend className="sr-only">{words.systems}</legend>
        <div className="flex flex-wrap gap-1.5">
          {builds.map((one) => (
            <button key={one.id} type="button" aria-pressed={one.id === build.id} onClick={() => setPicked(one.id)} className="flex min-h-11 items-center gap-2 rounded-(--sr-radius-control) border border-(--sr-rule) px-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) outline-(--sr-mark) outline-offset-2 transition-colors duration-(--sr-dur-quick) hover:border-(--sr-rule-strong) hover:text-(--sr-ink) focus-visible:outline-2 aria-pressed:border-(--sr-mark) aria-pressed:text-(--sr-ink)">
              <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={MARKS[one.id]} /></svg>
              {one.name}
            </button>
          ))}
        </div>
      </fieldset>
      <p role="status" className="mt-3 min-h-6 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">
        {started > 0 && <>{words.started} <a href={build.href} download className="text-(--sr-ink) underline decoration-(--sr-edge) underline-offset-4 outline-(--sr-mark) hover:decoration-(--sr-ink) focus-visible:outline-2">{words.again}</a></>}
      </p>
    </div>
  );
}
