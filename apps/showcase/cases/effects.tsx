import { useState } from "react";
import { ReliefGlobe } from "@/effects/relief-globe";
import { AuroraRibbonShader } from "@/effects/aurora-ribbon-shader";
import { BorderBeam } from "@/effects/border-beam";
import { BrushedMetal } from "@/effects/brushed-metal";
import { DitherGradient } from "@/effects/dither-gradient";
import { FlutedGlass } from "@/effects/fluted-glass";
import { GrainVeil } from "@/effects/grain-veil";
import { KineticDotMatrix } from "@/effects/kinetic-dot-matrix";
import { LiquidChromeSphere } from "@/effects/liquid-chrome-sphere";
import { LiquidGooey } from "@/effects/liquid-gooey";
import { MagneticFieldLines } from "@/effects/magnetic-field-lines";
import { MeshGradient } from "@/effects/mesh-gradient";
import { ModelStage } from "@/effects/model-stage";
import { MosaicReveal } from "@/effects/mosaic-reveal";
import { OpticalGlassPrism } from "@/effects/optical-glass-prism";
import { OrbitalRings } from "@/effects/orbital-rings";
import { SignalGrid } from "@/effects/signal-grid";
import { SilkFolds } from "@/effects/silk-folds";
import { VoiceGlow } from "@/effects/voice-glow";
import { VoiceSonar } from "@/effects/voice-sonar";
import { WaveTransition } from "@/effects/wave-transition";
import { WindowLight } from "@/effects/window-light";
import { tell, Value, type Scenes } from "./kit";

function Beam() {
  const [value, setValue] = useState(NaN);
  return (
    <>
      <button id="half" type="button" onClick={() => setValue(0.5)}>
        La moitié
      </button>
      <div id="stage" className="relative h-40 w-72 rounded-panel border border-rule">
        <BorderBeam value={value} />
      </div>
    </>
  );
}

function Wave() {
  const [view, setView] = useState("Un");
  const [count, setCount] = useState(0);
  return (
    <>
      <button id="change" type="button" onClick={() => setView("Deux")}>
        Changer
      </button>
      <Value>{count}</Value>
      <WaveTransition view={view} onSettled={() => setCount((n) => n + 1)} className="h-40 w-72">
        <p>{view}</p>
      </WaveTransition>
    </>
  );
}

/** Un micro coupé : un flux sans aucune piste de son. */
const SILENT = new MediaStream();

/** La première façon de poser un effet : derrière une section. */
const FILL = { className: "absolute inset-0" };
const BACKDROPS = {
  AuroraRibbonShader: <AuroraRibbonShader {...FILL} />,
  BrushedMetal: <BrushedMetal {...FILL} />,
  DitherGradient: <DitherGradient {...FILL} />,
  FlutedGlass: <FlutedGlass {...FILL} />,
  KineticDotMatrix: <KineticDotMatrix {...FILL} />,
  LiquidChromeSphere: <LiquidChromeSphere {...FILL} />,
  LiquidGooey: <LiquidGooey {...FILL} />,
  MagneticFieldLines: <MagneticFieldLines {...FILL} poles={[{ id: "a", label: "Nord", x: 0.3, y: 0.5, charge: 1 }]} />,
  MeshGradient: <MeshGradient {...FILL} />,
  MosaicReveal: <MosaicReveal {...FILL} src="/absente.webp" alt="Une image absente" />,
  OpticalGlassPrism: <OpticalGlassPrism {...FILL} />,
  SignalGrid: <SignalGrid {...FILL} values={[3, 5, 4, 8, 6]} />,
  SilkFolds: <SilkFolds {...FILL} />,
  VoiceGlow: <VoiceGlow {...FILL} />,
  WindowLight: <WindowLight {...FILL} />,
};

export const effects: Scenes = {
  backdrops: () => (
    <div className="flex flex-wrap gap-2">
      {Object.entries(BACKDROPS).map(([name, effect]) => (
        <div key={name} data-backdrop={name} className="relative h-32 w-48">
          {effect}
        </div>
      ))}
    </div>
  ),
  beam: () => <Beam />,
  veil: () => (
    <GrainVeil live className="w-fit">
      <button type="button" onClick={() => tell("cliqué")}>Sous le grain</button>
    </GrainVeil>
  ),
  wave: () => <Wave />,
  glow: () => <VoiceGlow stream={SILENT} className="h-40 w-72" />,
  sonar: () => <VoiceSonar stream={SILENT} />,
  rings: () => <OrbitalRings label="Tâches" rings={[{ id: "a", label: "Import", value: NaN }]} />,
  mosaic: () => <MosaicReveal src="/absente.webp" alt="Une image absente" className="h-64 w-96" />,
  model: () => <ModelStage src="/absent.glb" label="Molette" className="h-60 w-96" />,
  dots: () => <KineticDotMatrix id="stage" className="fixed inset-0" />,
  globe: () => <ReliefGlobe id="stage" className="size-80" label="Terre" points={[{ id: "lyon", label: "Lyon", lat: 45.76, lon: 4.84 }]} />,
};
