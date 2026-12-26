import type { ComponentType } from "react";
import { later } from "~/lib/later";
import type * as Agents from "~/vignettes/agents";
import type * as Charts from "~/vignettes/charts";
import type * as Effects from "~/vignettes/effects";
import type * as Interactions from "~/vignettes/interactions";
import type * as Transitions from "~/vignettes/transitions";

// Une famille par fichier : une page qui ne montre que des graphiques ne charge pas les shaders.
const agents = (name: keyof typeof Agents) => later(() => import("~/vignettes/agents").then((m) => m[name]));
const charts = (name: keyof typeof Charts) => later(() => import("~/vignettes/charts").then((m) => m[name]));
const effects = (name: keyof typeof Effects) => later(() => import("~/vignettes/effects").then((m) => m[name]));
const interactions = (name: keyof typeof Interactions) => later(() => import("~/vignettes/interactions").then((m) => m[name]));
const transitions = (name: keyof typeof Transitions) => later(() => import("~/vignettes/transitions").then((m) => m[name]));

export interface Vignette {
  /** `live` : faux quand la carte restera figée, pour qui demande moins de mouvement ou pour une image de partage. */
  Scene: ComponentType<{ play: boolean; live?: boolean }>;
  /** Échelle dans la galerie. 1 par défaut. */
  zoom?: number;
  /** Largeur propre, en pixels. Dans un cadre plus étroit, la scène se réduit au lieu d'être rognée. */
  width?: number;
  /** Occupe tout le cadre, sans marge. */
  fill?: boolean;
  /** Se dessine ou se déroule en arrivant : elle attend pour cela qu'on la regarde. */
  draws?: boolean;
}

export const vignettes: Record<string, Vignette> = {
  "wave-transition": { Scene: effects("Wave"), fill: true },
  "voice-sonar": { Scene: effects("Sonar") },
  "thinking-orb": { Scene: effects("Orb") },
  "relief-globe": { Scene: effects("Globe"), fill: true },
  "mosaic-reveal": { Scene: effects("Mosaic"), fill: true },
  "signal-grid": { Scene: effects("Signal"), fill: true },
  "border-beam": { Scene: effects("Beam"), width: 336 },
  "liquid-gooey": { Scene: effects("Lava"), fill: true },
  "voice-glow": { Scene: effects("Glow"), fill: true },
  "brushed-metal": { Scene: effects("Metal") },
  "bot-avatars": { Scene: effects("Bots"), width: 340 },
  "plan-card": { Scene: agents("Plan"), width: 432, zoom: 0.8 },
  "agent-composer": { Scene: agents("Composer"), width: 576, zoom: 1.12 },
  "sparkline-metric": { Scene: charts("Spark"), width: 320, draws: true },
  "funnel-chart": { Scene: charts("Funnel"), width: 416, zoom: 0.78, draws: true },
  "morphing-tabs": { Scene: interactions("Tabs"), width: 368 },
  "interactive-card": { Scene: interactions("Card"), width: 400 },
  "otp-input": { Scene: interactions("Otp"), width: 310 },
  "toast-stack": { Scene: interactions("Toasts"), width: 330 },
  "trace-waterfall": { Scene: agents("Trace"), width: 736, zoom: 0.94 },
  "approval-card": { Scene: agents("Approval"), width: 432, zoom: 0.86 },
  "streaming-citation": { Scene: agents("Citation"), width: 400, zoom: 0.8 },
  "agent-tree": { Scene: agents("Tree"), width: 432, zoom: 0.86 },
  "tool-call-card": { Scene: agents("Tool"), width: 432, zoom: 0.86, draws: true },
  "cohort-retention-chart": { Scene: charts("Cohort"), width: 464, zoom: 0.8 },
  "delta-bar-chart": { Scene: charts("Delta"), width: 448, zoom: 0.78 },
  "skill-benchmark-chart": { Scene: charts("Bench"), width: 688, zoom: 0.92 },
  "command-palette": { Scene: interactions("Palette"), width: 544 },
  "fluid-segmented-control": { Scene: interactions("Segmented"), width: 400 },
  "copy-agent-prompt-button": { Scene: interactions("Prompt"), width: 400, zoom: 1.3 },
  "magnetic-dropzone": { Scene: interactions("Dropzone"), width: 480, zoom: 0.94 },
  "digit-roll": { Scene: transitions("Digits") },
  "popover-origin": { Scene: transitions("Popover"), width: 256 },
  "sheet-recede": { Scene: transitions("Sheet"), fill: true },
  "dialog-lift": { Scene: transitions("Dialog"), width: 336, zoom: 1.16 },
};
