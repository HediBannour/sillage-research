/**
 * Des situations réelles, une par adresse (#nom) : un parent qui se redessine, une liste vide, un geste interrompu.
 * scripts/check-cases.mjs les ouvre et y fait les gestes. Rien d'ici ne part avec le site.
 */
import "./cases.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { agents } from "./agents";
import { answers } from "./answers";
import { boards } from "./boards";
import { charts } from "./charts";
import { cta } from "./cta";
import { edits } from "./edits";
import { effects } from "./effects";
import { forms } from "./forms";
import { kits } from "./kits";
import { letters } from "./letters";
import { plots } from "./plots";
import { interactions } from "./interactions";
import { sections } from "./sections";
import { welcome } from "./welcome";
import { Net } from "./kit";

const name = location.hash.slice(1);
const scene = { ...interactions, ...agents, ...answers, ...boards, ...charts, ...cta, ...edits, ...effects, ...forms, ...kits, ...letters, ...plots, ...sections, ...welcome }[name];
const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <Net>
        <div id="scene" className={/^(?:story|dots|kit-)/.test(name) ? "" : "p-10"}>
          {scene?.() ?? `Aucune situation « ${name} »`}
        </div>
      </Net>
    </StrictMode>,
  );
