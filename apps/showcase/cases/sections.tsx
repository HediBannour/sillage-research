import { useState } from "react";
import { ChapterStack } from "@/sections/chapter-stack";
import { CurtainReveal } from "@/sections/curtain-reveal";
import { DepthHero } from "@/sections/depth-hero";
import { ExpandingPanels } from "@/sections/expanding-panels";
import { ExplodedView } from "@/sections/exploded-view";
import { ProjectDeck } from "@/sections/project-deck";
import { ProjectIndex } from "@/sections/project-index";
import { ReadingLight } from "@/sections/reading-light";
import { ReelPlayer } from "@/sections/reel-player";
import { ReelWall } from "@/sections/reel-wall";
import { ScreenShowcase } from "@/sections/screen-showcase";
import { SidewaysTrack } from "@/sections/sideways-track";
import { XrayLens } from "@/sections/xray-lens";
import { ZoomThrough } from "@/sections/zoom-through";
import { tell, type Scenes } from "./kit";

const NAMES = ["Un", "Deux", "Trois", "Quatre", "Cinq", "Six"];
const Flat = ({ tone }: { tone: number }) => <div className="size-full min-h-10" style={{ background: `hsl(${tone * 55} 40% 45%)` }} />;
const ITEMS = NAMES.map((title, i) => ({ id: `n${i}`, title, text: `Le texte du numéro ${title.toLowerCase()}, assez long pour tenir sur plus d’une ligne.`, scene: <Flat tone={i} /> }));
const LINKED = ITEMS.map((item) => ({ ...item, href: `#${item.id}` }));
const After = () => <div className="h-[1200px] p-10">La suite de la page</div>;

/** Une liste qui raccourcit pendant qu'on la regarde. */
function Shrinks({ piece }: { piece: "deck" | "reel" }) {
  const [list, setList] = useState(ITEMS.slice(0, 5));
  return (
    <>
      <button id="cut" type="button" onClick={() => setList(ITEMS.slice(0, 2))}>N’en garder que deux</button>
      {piece === "deck" ? <ProjectDeck label="Projets" projects={list} onChange={tell} /> : <ReelPlayer label="Showreel" chapters={list} seconds={1} autoPlay={false} onChapter={tell} className="w-[36rem]" />}
    </>
  );
}
const Under = ({ lines }: { lines: number }) => (
  <div id="under" className="bg-card p-6">
    {Array.from({ length: lines }, (_, i) => <p key={i}>Ligne {i + 1}</p>)}
    <a id="last" href="#fin">Le dernier lien</a>
  </div>
);

export const sections: Scenes = {
  "story-track": () => (
    <>
      <SidewaysTrack title="Six étapes" panels={ITEMS.map((item) => ({ ...item, scene: <a href={`#${item.id}`} className="block size-full">Ouvrir {item.title}</a> }))} />
      <After />
    </>
  ),
  "story-zoom": () => (
    <>
      <ZoomThrough title={["Au-dessus des crêtes,", "la nuit"]} media={<div className="absolute inset-0"><Flat tone={4} /></div>}><p id="told">Une phrase</p></ZoomThrough>
      <After />
    </>
  ),
  "story-exploded": () => (
    <>
      <ExplodedView title="Une carte" layers={ITEMS.slice(0, 4)} />
      <After />
    </>
  ),
  "story-reading": () => (
    <>
      <ReadingLight text={["La nuit tombe. Le ciel", <span key="ciel" className="block size-full bg-mark" />, "d’abord, puis les toits."]} />
      <After />
    </>
  ),
  "story-stack": () => (
    <>
      <ChapterStack chapters={ITEMS.slice(0, 3)} />
      <After />
    </>
  ),
  "story-curtain": () => <CurtainReveal under={<Under lines={4} />}><div className="h-[1500px] p-10">La page</div></CurtainReveal>,
  "story-curtain-tall": () => <CurtainReveal under={<Under lines={60} />}><div className="h-[1500px] p-10">La page</div></CurtainReveal>,
  "story-depth": () => (
    <>
      <DepthHero layers={[{ id: "a", far: 0.9, scene: <Flat tone={4} /> }, { id: "b", far: 0, scene: null }]} behind={1}><h1>Le refuge</h1><button type="button" onClick={() => tell("réservé")}>Réserver</button></DepthHero>
      <After />
    </>
  ),
  "story-screen": () => (
    <>
      <ScreenShowcase alt="Le site, sur un écran" page={<div className="p-6">{Array.from({ length: 60 }, (_, i) => <p key={i} className="py-2">Ligne {i + 1}</p>)}<a id="inside" href="#dedans">Un lien dans l’écran</a></div>} />
      <a id="next" href="#suite">Après</a>
      <After />
    </>
  ),
  panels: () => <ExpandingPanels label="Six lieux" panels={ITEMS.slice(0, 5)} onChange={tell} />,
  xray: () => <XrayLens alt="Une radio, puis son intérieur" outside={<Flat tone={1} />} inside={<Flat tone={3} />} className="h-80 w-[32rem]" />,
  deck: () => <ProjectDeck label="Projets" projects={ITEMS.slice(0, 5)} onChange={tell} />,
  "deck-cut": () => <Shrinks piece="deck" />,
  index: () => <ProjectIndex label="Travaux" projects={LINKED.map((item, i) => ({ ...item, meta: String(2020 + i) }))} />,
  reel: () => <ReelPlayer label="Showreel" chapters={ITEMS.slice(0, 3)} seconds={0.7} onChapter={tell} className="w-[36rem]" />,
  "reel-cut": () => <Shrinks piece="reel" />,
  wall: () => <ReelWall label="Le mur" tiles={LINKED} columns={4} seconds={20} />,
  "wall-few": () => <ReelWall label="Le mur" tiles={LINKED.slice(0, 2)} />,
};
