"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "../../ui/hooks/use-reduced-motion";
import { EndPoster, FootLine } from "../kit/end";
import { FaqLines } from "../kit/faq";
import { Spec } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavBar } from "../kit/nav";
import { Act, Dial, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanSingle } from "../kit/plans";
import { useShader, useTour } from "../kit/play";
import { ProofLedger } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f3f3f1",
  ink: "#0b0b0b",
  soft: "#565654",
  line: "#d2d2ce",
  tint: "#0b0b0b",
  onTint: "#ffffff",
  display: "'Chivo Mono Variable', 'Chivo Mono', monospace",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  round: 6,
  press: 4,
  weight: 560,
  track: -0.075,
  lead: 1,
  size: 3.25,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";
const euros = (cents: number) => `${(cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}\u00a0€`;
/** Ce que garde Obole : 4,5 % et vingt-cinq centimes, arrondi au centime. */
const kept = (cents: number) => Math.round(cents * 0.045) + 25;

interface Offer {
  name: string;
  price: number;
  every: string;
  perks: string[];
}
/** Ce que l'on écrit dans le fichier, et ce que lit la personne qui paie. */
const EVERY: readonly (readonly [string, string])[] = [["mois", "par mois"], ["an", "par an"], ["jamais", "une seule fois"]];
const SOURCE = `nom: "Clé de soutien",
prix: 12,
tous_les: "mois",
contre: ["binaires signés", "réponse en 48\u00a0h"],`;
/** Lit les quatre lignes, une par une. À la première qui ne tient pas debout, elle dit laquelle et pourquoi. */
function read(source: string): { offer: Offer } | { wrong: string } {
  const got: Partial<Offer> = {};
  for (const [i, raw] of source.split("\n").entries()) {
    const line = raw.trim().replace(/,$/, "");
    if (!line) continue;
    const [, key = "", value = ""] = /^(\w+)\s*:\s*(.*)$/.exec(line) ?? [];
    const quoted = /^"([^"]+)"$/.exec(value)?.[1];
    const say = (why: string) => ({ wrong: `Ligne ${i + 1}\u00a0: ${why}` });
    if (key === "nom") {
      if (!quoted) return say("un nom s’écrit entre guillemets droits.");
      got.name = quoted;
    } else if (key === "prix") {
      const price = Number(value || "?");
      if (!(price >= 1 && price <= 5000)) return say("un prix est un nombre entre 1 et 5000, comme 12 ou 12.5.");
      got.price = Math.round(price * 100);
    } else if (key === "tous_les") {
      if (!EVERY.some(([word]) => word === quoted)) return say("«\u00a0mois\u00a0», «\u00a0an\u00a0» ou «\u00a0jamais\u00a0», entre guillemets droits.");
      got.every = quoted;
    } else if (key === "contre") {
      if (!/^\[.*\]$/.test(value)) return say("une liste s’ouvre et se ferme par un crochet.");
      got.perks = [...value.matchAll(/"([^"]+)"/g)].map((found) => found[1] ?? "");
    } else return say(`«\u00a0${key || line}\u00a0» n’existe pas. Il y a nom, prix, tous_les et contre.`);
  }
  const { name, price, every, perks } = got;
  return name && price && every && perks ? { offer: { name, price, every, perks } } : { wrong: "Il manque une des quatre lignes." };
}

/** Le coin de la pièce, en gris : le blanc sera en relief. À gauche la face, à droite le revers. */
function mint(c: CanvasRenderingContext2D, net: number) {
  c.fillStyle = "#000";
  c.fillRect(0, 0, 1024, 512);
  c.textAlign = "center";
  c.textBaseline = "middle";
  const dot = (x: number, y: number, r: number, tone = "#fff") => {
    c.fillStyle = tone;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  };
  const around = (text: string, x: number, step: number) =>
    [...text].forEach((letter, i) => {
      c.save();
      c.translate(x, 256);
      c.rotate((i - (text.length - 1) / 2) * step);
      c.fillText(letter, 0, -168);
      c.restore();
    });
  for (const x of [256, 768]) {
    c.strokeStyle = "#fff";
    c.lineWidth = 18;
    c.beginPath();
    c.arc(x, 256, 243, 0, 7);
    c.stroke();
    for (let i = 0; i < 64; i++) dot(x + Math.cos(i * 0.09817) * 213, 256 + Math.sin(i * 0.09817) * 213, 6);
  }
  c.fillStyle = "#fff";
  c.font = "700 34px 'Chivo Mono Variable', monospace";
  around("CE QUI VOUS RESTE", 256, 0.152);
  around("UN SIXIÈME DE DRACHME", 768, 0.146);
  const value = (net / 100).toLocaleString("fr-FR", { minimumFractionDigits: net % 100 ? 2 : 0 });
  c.font = `800 ${Math.min(150, 560 / value.length)}px 'Chivo Mono Variable', monospace`;
  c.fillText(value, 256, 262);
  c.font = "700 40px 'Chivo Mono Variable', monospace";
  c.fillText("euros", 256, 356);
  // Une chouette, comme au revers des oboles d'Athènes.
  c.save();
  c.translate(768, 256);
  c.fillStyle = "#8c8c8c";
  c.fill(new Path2D("M0-112c46 0 78 26 80 66 1 18-6 30-4 48 6 62-26 116-76 116S-82 64-76 2c2-18-5-30-4-48 2-40 34-66 80-66z"));
  c.strokeStyle = "#fff";
  c.lineWidth = 9;
  c.stroke(new Path2D("M-74 6c-4 54 18 96 50 108M74 6c4 54-18 96-50 108M-56 18c0 34 12 62 30 78M56 18c0 34-12 62-30 78M-74-92l24 14M74-92L50-78"));
  c.lineWidth = 6;
  for (let row = 0; row < 4; row++) for (let i = -2 + (row % 2) / 2; i <= 2; i++) c.stroke(new Path2D(`M${i * 17 - 7} ${6 + row * 21}q7 13 14 0`));
  for (const x of [-32, 32]) {
    dot(x, -52, 30);
    dot(x, -52, 17, "#3a3a3a");
    dot(x, -52, 9);
  }
  c.fillStyle = "#fff";
  c.fill(new Path2D("M0-46l11 16L0-8l-11-22zM-22 112h12v24h-12zM10 112h12v24H10zM-104 10c18 4 20 20 8 32-14-8-18-20-8-32zM-112 58c18-2 24 14 16 28-16-4-22-16-16-28z"));
  c.restore();
}

const COIN = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec3 uPose;
uniform sampler2D uFace;
out vec4 color;
const float EDGE = .085, LINES = 34.;
const vec3 SUN = vec3(-.55, .62, .56);
float relief(vec2 q, float side) {
  vec2 at = vec2((q.x * side * .5 + .5 + step(side, 0.)) * .5, q.y * .5 + .5);
  return textureLod(uFace, at, 1.).r * .5 + textureLod(uFace, at, 2.6).r * .5;
}
// Une taille : un trait d'autant plus gros que l'endroit est sombre, et qui disparaît en pleine lumière.
float cut(float at, float dark, float px) { return smoothstep(px, -px, abs(fract(at) - .5) * 2. - dark * 1.12 + .1); }
void main() {
  vec4 sum = vec4(0.);
  float a = uPose.x, b = uPose.z, px = 2.4 / uRes.y;
  vec3 n = vec3(sin(a) * cos(b), sin(b), cos(a) * cos(b)), u = vec3(cos(a), 0., -sin(a)), v = cross(n, u);
  float s = n.z < 0. ? -1. : 1., nz = abs(n.z) < .0005 ? .0005 * s : n.z;
  for (int i = 0; i < 4; i++) {
    vec2 p = ((gl_FragCoord.xy + vec2(i & 1, i >> 1) * .5 - .25) - .5 * uRes) * px - vec2(0., uPose.y);
    vec3 q = vec3(p, (s * EDGE - dot(n.xy, p)) / nz);
    vec2 at = vec2(dot(q, u), dot(q, v));
    float r = length(at), ink = -1.;
    if (r < 1.) {
      vec2 e = vec2(.012, 0.);
      float h = relief(at, s);
      vec3 m = normalize(n * s - (u * (relief(at + e.xy, s) - relief(at - e.xy, s)) + v * (relief(at + e.yx, s) - relief(at - e.yx, s))) * 1.7);
      float dark = .74 - dot(m, SUN) * .72 - pow(max(0., dot(reflect(-SUN, m), vec3(0., 0., 1.))), 14.) * .45;
      ink = max(cut(at.y * LINES + h * 1.6, dark, px * LINES), cut((at.x * .8 + at.y) * LINES * .8, (dark - .74) * 2.2, px * LINES));
      ink = max(ink, smoothstep(.98, .988, r));
    } else {
      // La tranche : ses stries servaient à voir si l'on avait limé le bord.
      vec2 o = vec2(dot(p, u.xy), dot(p, v.xy)), z = vec2(u.z, v.z);
      float A = dot(z, z), B = dot(o, z), D = B * B - A * (dot(o, o) - 1.);
      if (A > .00001 && D > 0.) {
        q = vec3(p, (sqrt(D) - B) / A);
        float w = abs(dot(q, n));
        vec2 c = vec2(dot(q, u), dot(q, v));
        if (w < EDGE) ink = max(cut(atan(c.y, c.x) * 24., .7 - dot(u * c.x + v * c.y, SUN) * .5, .2), smoothstep(EDGE - .016, EDGE - .006, w));
      }
    }
    if (ink >= 0.) sum += vec4(vec3(1. - ink * .957), 1.);
    else {
      vec2 far = p - vec2(.17, -.15);
      vec3 f = vec3(far, -dot(n.xy, far) / nz);
      sum += vec4(0., 0., 0., cut((p.x * .7 + p.y) * 24., .62 * smoothstep(1.12, .72, length(vec2(dot(f, u), dot(f, v)))), px * 24.) * .9);
    }
  }
  color = sum / 4.;
}`;

/** `children` : le titre. La démonstration l'entoure, pour qu'un seul élément porte tout le premier écran. */
function Till({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const press = useRef<{ card?: HTMLCanvasElement; texture?: WebGLTexture; key: string }>({ key: "" });
  const pose = useRef({ turn: 0.28, since: 99, seen: 0 });
  const [source, setSource] = useState(SOURCE);
  const [offer, setOffer] = useState<Offer>({ name: "Clé de soutien", price: 1200, every: "mois", perks: ["binaires signés", "réponse en 48\u00a0h"] });
  const [wrong, setWrong] = useState("");
  const [paid, setPaid] = useState<number[]>([]);
  const [inked, setInked] = useState(false);
  const calm = useReducedMotion(host);
  const net = offer.price - kept(offer.price);
  const write = (text: string) => {
    const said = read(text);
    setSource(text);
    setWrong("wrong" in said ? said.wrong : "");
    if ("offer" in said) setOffer(said.offer);
  };
  const line = (row: number, now: string) => write(source.split("\n").map((was, i) => (i === row ? now : was)).join("\n"));
  useEffect(() => {
    let on = true;
    void document.fonts.load("800 40px 'Chivo Mono Variable'").then(() => on && setInked(true));
    return () => {
      on = false;
    };
  }, []);
  useShader(scene, COIN, ({ gl, uniform, delta }) => {
    const { card = document.createElement("canvas"), texture } = press.current;
    const key = `${net} ${inked}`;
    if (press.current.key !== key || !gl.isTexture(texture ?? null)) {
      [card.width, card.height] = [1024, 512];
      const c = card.getContext("2d");
      if (c) mint(c, net);
      const made = gl.isTexture(texture ?? null) ? texture : gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, made ?? null);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, card);
      // Le relief se lit dans les niveaux flous : il faut les fondre entre eux, pas les prendre texel par texel.
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      press.current = { card, texture: made, key };
    }
    const p = pose.current;
    if (p.seen !== paid.length) Object.assign(p, { seen: paid.length, since: calm ? 99 : 0 });
    const t = (p.since += delta);
    // Elle ralentit de face, le temps qu'on la lise. Payée, elle saute, tombe dans la fente, et la suivante descend.
    p.turn += delta * (0.5 + 11 * Math.exp(-((t - 0.55) ** 2) * 7));
    const high = t < 0.3 ? Math.sin((t / 0.3) * Math.PI) * 0.12 : t < 1 ? -5.2 * (t - 0.3) ** 2 : t < 2 ? 2.4 * (2 - t) ** 3 : 0;
    gl.uniform3f(uniform("uPose"), p.turn - 0.44 * Math.sin(2 * p.turn), high, 0.16);
  }, 2);
  const pay = () => setPaid((all) => [...all, offer.price]);
  const mine = paid.reduce((sum, cents) => sum + cents - kept(cents), 0);
  useTour(host, [
    [2400, pay],
    [2600, () => line(1, "prix: 2,")],
    [260, () => line(1, "prix: 25,")],
    [1500, pay],
    [2600, () => line(1, "prix: 240,")],
    [500, () => line(2, 'tous_les: "an",')],
  ], 0.3);
  return (
    <div ref={host} data-part="demo" id="demo" className="mx-auto grid max-w-(--wide) scroll-mt-6 items-start gap-x-16 lg:grid-cols-[1.25fr_1fr]">
      {children}
      <div className="mt-9 max-lg:row-start-2 lg:col-start-1">
        <div className="overflow-hidden rounded-(--round) border-2 border-(--ink)">
          <p className="flex flex-wrap justify-between gap-x-4 border-b-2 border-(--ink) px-4 py-2 text-[0.9375rem]"><span className="font-semibold">obole.config.ts</span><span className="text-(--soft)">Quatre lignes, à vous de les changer</span></p>
          <div className={join(CODE, "overflow-x-auto py-4 text-[1rem] leading-[1.75] [scrollbar-width:thin]")}>
            <p className="px-4 whitespace-pre text-(--soft)">{"export default offre({"}</p>
            <textarea value={source} rows={4} spellCheck={false} aria-label="Les quatre lignes de l’offre" aria-invalid={wrong !== ""} onChange={(e) => write(e.currentTarget.value)} wrap="off" className={join(RING, "block min-h-32 w-full resize-none overflow-x-auto bg-(--card) px-4 ps-8 py-2 -outline-offset-3! max-sm:[field-sizing:content] max-sm:whitespace-pre-wrap")} />
            <p className="px-4 whitespace-pre text-(--soft)">{"})"}</p>
          </div>
          <p role="status" className={join("border-t-2 border-(--ink) px-4 py-2.5 text-[0.9375rem] leading-snug", wrong && "bg-(--ink) text-(--paper)")}>{wrong ? `${wrong} La page reste à la dernière version juste.` : "La page de paiement est à jour."}</p>
        </div>
      </div>
      <div className="mx-auto w-full max-w-[30rem] lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div ref={scene} aria-hidden className="relative h-[min(21rem,86vw)] sm:h-[26rem]" />
        <div className="relative rounded-(--round) bg-(--ink) p-6 text-(--paper) sm:p-7">
          <span aria-hidden className="absolute inset-x-[14%] -top-1.5 h-3 rounded-full border-2 border-(--ink) bg-[#fff]" />
          <div className="flex items-start justify-between gap-5">
            <p><b className="text-[1.25rem] font-semibold">{offer.name}</b><br /><span className="text-[#b9b9b6]">{EVERY.find(([word]) => word === offer.every)?.[1]}</span></p>
            <p className="font-(family-name:--display) text-[2.25rem] leading-none font-(--title-weight) tracking-(--title-track) whitespace-nowrap">{euros(offer.price)}</p>
          </div>
          <ul className="mt-4 grid min-h-14 gap-1">{offer.perks.slice(0, 4).map((what, i) => <li key={i} className="flex gap-2.5"><Glyph name="check" />{what}</li>)}</ul>
          <p className="mt-4 flex flex-wrap justify-between gap-x-4 border-y border-[#4a4a48] py-3 text-[0.9375rem] tabular-nums"><span>Carte d’essai</span><span className="text-[#b9b9b6]">0000 0000 0000 0000</span></p>
          <Act onClick={pay} className="mt-5 w-full bg-(--paper)! text-(--ink)!">Payer {euros(offer.price)}</Act>
          <p aria-live="polite" className="mt-4 text-[0.9375rem] leading-snug text-[#b9b9b6]">{paid.length === 0 ? `Sur ${euros(offer.price)}, Obole garde ${euros(kept(offer.price))}. Le reste est gravé sur la pièce.` : `${paid.length === 1 ? "Un paiement" : `${paid.length} paiements`}, ${euros(mine)} pour vous. Rien n’a été débité.`}</p>
        </div>
      </div>
    </div>
  );
}

/** La pièce à plat. La part qui manque a exactement l'angle des frais. */
function Clipped() {
  const [price, setPrice] = useState(5);
  const share = kept(price * 100) / (price * 100);
  const half = share * Math.PI;
  const at = (angle: number, r: number) => `${(200 + Math.sin(angle) * r).toFixed(1)} ${(200 - Math.cos(angle) * r).toFixed(1)}`;
  const tilt = 0.8;
  const body = `M200 200L${at(tilt + half, 160)}A160 160 0 1 1 ${at(tilt - half, 160)}Z`;
  const slice = `M200 200L${at(tilt - half, 160)}A160 160 0 0 1 ${at(tilt + half, 160)}Z`;
  const teeth = Array.from({ length: 90 }, (_, i) => (i / 90) * Math.PI * 2);
  return (
    <div className="grid items-center gap-8 sm:grid-cols-[1.15fr_1fr]">
      <svg viewBox="14 0 400 380" role="img" aria-label={`Une pièce de ${euros(price * 100)}. Il en manque ${(share * 100).toFixed(1).replace(".", ",")}\u00a0%.`} className="w-full fill-none stroke-(--ink)">
        <defs><pattern id="obole-tailles" width="8" height="7" patternUnits="userSpaceOnUse"><path d="M0 3.5h8" strokeWidth="2.6" className="stroke-(--ink)" /></pattern></defs>
        {([[body, 0], [slice, 26]] as const).map(([d, off], i) => (
          <g key={i} transform={`translate(${Math.sin(tilt) * off} ${-Math.cos(tilt) * off})`}>
            <path d={d} fill={i ? "var(--ink)" : "url(#obole-tailles)"} strokeWidth="4" strokeLinejoin="round" />
            {teeth.filter((angle) => (Math.abs(((angle - tilt + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < half) === (i === 1)).map((angle) => <path key={angle} d={`M${at(angle, 166)}L${at(angle, 176)}`} strokeWidth="4" />)}
          </g>
        ))}
        <circle cx="200" cy="200" r="74" fill="var(--paper)" strokeWidth="4" />
        <text x="200" y="216" textAnchor="middle" className="fill-(--ink) stroke-none font-(family-name:--display) text-[42px] font-(--title-weight) tracking-(--title-track)">{Math.round((1 - share) * 100)}&nbsp;%</text>
      </svg>
      <div>
        <Dial label="Prix payé" shown={`${price}\u00a0€`} value={price} min={1} max={120} onChange={setPrice} />
        <dl className="mt-2 border-t border-(--line)">
          {[["Obole garde", euros(kept(price * 100))], ["Il vous reste", euros(price * 100 - kept(price * 100))]].map(([what, much]) => <div key={what} className="flex justify-between border-b border-(--line) py-3"><dt className="text-(--soft)">{what}</dt><dd className="font-semibold tabular-nums">{much}</dd></div>)}
        </dl>
        <p className="mt-4 text-(--soft)">{price < 15 ? "Les 25 centimes fixes pèsent lourd sur les petits prix. Mieux vaut le dire avant." : price < 40 ? "À partir de quelques euros, le fixe se fait oublier." : "Ici, il ne reste que les 4,5\u00a0%, ou presque."}</p>
      </div>
    </div>
  );
}

export function ObolePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-(--ink)"><path d="M12 1a11 11 0 100 22 11 11 0 000-22zm0 4.5a6.5 6.5 0 110 13 6.5 6.5 0 010-13zm0 3a3.5 3.5 0 100 7 3.5 3.5 0 000-7z" fillRule="evenodd" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Obole" mark={mark} links={[["Essayer", "#demo"], ["Quoi vendre", "#fonctions"], ["Les frais", "#tarifs"], ["Questions", "#questions"]]} act={["Relier un dépôt", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-10 pb-(--air) sm:px-8 lg:px-12 lg:pt-12">
          <Till>
            <div className="lg:col-start-1 lg:row-start-1">
              <h1 className="font-(family-name:--display) text-[clamp(2.75rem,5.9vw,5.25rem)] leading-[0.95] font-(--title-weight) tracking-[-0.085em]">Votre code est libre, pas votre loyer</h1>
              <Lead className="mt-6">Obole vend ce qui entoure un logiciel ouvert&nbsp;: un soutien, un accès, des réponses. Le prix s’écrit dans le dépôt, la page de paiement suit.</Lead>
              <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Relier un dépôt</Go><Go kind="bare" href="#fonctions">Que peut-on vendre&nbsp;?</Go></p>
            </div>
          </Till>
        </section>
        <Part name="extra" tone="card" inner="grid items-center gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-16">
          <div>
            <Title>Autrefois, on limait le bord des pièces</Title>
            <Lead className="mt-6">Un peu d’argent restait dans la poche du changeur, et personne ne voyait rien. On a fini par strier la tranche pour que cela se remarque. Nos frais se voient de la même façon&nbsp;: la part qui manque a leur angle exact.</Lead>
          </div>
          <Clipped />
        </Part>
        <Spec
          title="Ce qui se vend sans rien fermer"
          lead="La licence ne bouge pas. On paie pour du temps, du confort ou de la tranquillité."
          items={[
            { title: "Un soutien", text: "Rien de plus que la version libre, sinon un nom dans le fichier des soutiens et un merci au démarrage." },
            { title: "Un accès hébergé", text: "Le même logiciel, tenu allumé par vous. Obole ouvre la porte au paiement et la referme à la fin." },
            { title: "Des réponses", text: "Une file à part, un délai écrit. Les questions des autres restent publiques, et les vôtres aussi si vous préférez." },
            { title: "Des binaires prêts", text: "Signés, un par système. Qui veut compiler compile, qui est pressé paie." },
            { title: "Une facture en règle", text: "Un devis, un numéro de commande, trente jours\u00a0: ce que réclame un service achats pour dire oui." },
          ]}
        />
        <ProofLedger
          tone="tint"
          title="On ne paie pas un loyer en étoiles"
          heads={["Projet", "Ce qu’il vend", "Ce que cela paie"]}
          rows={[
            ["Tisserand", "Des binaires signés, 9\u00a0€ par mois", "Un mi-temps, le jeudi et le vendredi"],
            ["Petit Cron", "Une version hébergée", "Le serveur, et de quoi inviter les autres"],
            ["Calame", "Des réponses en 48 heures", "Deux salaires"],
            ["Ogive", "Une facture en règle", "Une année sans mission"],
          ]}
          note="Projets d’exemple&nbsp;: aucun n’existe."
        />
        <PlanSingle title="Ce que garde Obole" price="4,5&nbsp;%" per="et 25 centimes par paiement" lead="Ni abonnement ni palier. Un mois sans vente ne coûte rien, une bonne année ne change pas le taux." points={["La taxe ajoutée, déclarée et reversée", "Un virement par semaine, ou quand vous le demandez", "Les clés de licence et leur vérification"]} act="Relier un dépôt" />
        <FaqLines
          tone="card"
          title="Avant de poser le chapeau"
          items={[
            ["Dois-je changer de licence\u00a0?", "Non. MIT, GPL ou BSD, Obole vend à côté du code, jamais le code."],
            ["Si je change le prix, que paient les anciens\u00a0?", "Le prix qu’ils ont accepté. Chaque version publiée garde ses abonnés, jusqu’à ce que vous leur proposiez mieux."],
            ["Et si quelqu’un recopie mon projet\u00a0?", "Il en a le droit, c’est même l’idée. Il n’aura ni vos réponses ni votre signature."],
            ["Pourquoi un fichier plutôt qu’un tableau de bord\u00a0?", "Parce qu’un prix se relit, se discute et s’annule comme le reste\u00a0: dans une demande de fusion."],
          ]}
        />
        <EndPoster title="Passez le chapeau" act={["Relier un dépôt", "#haut"]} />
      </main>
      <FootLine name="Obole" mark={mark} links={[["Essayer", "#demo"], ["Quoi vendre", "#fonctions"], ["Les frais", "#tarifs"]]} note="Page de démonstration. Obole, ses projets et son tarif sont imaginaires, aucun paiement n’a lieu et la carte est fictive. L’obole d’Athènes, elle, valait bien un sixième de drachme et portait une chouette au revers." />
    </div>
  );
}
