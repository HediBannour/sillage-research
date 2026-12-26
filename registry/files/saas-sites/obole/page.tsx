"use client";

import "@fontsource-variable/chivo-mono/index.css";
import "@fontsource-variable/instrument-sans/wdth.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Vrai si le système demande moins de mouvement, ou si l'élément vit sous un
 * conteneur `data-motion="reduce"`. Se met à jour si l'un des deux change.
 */
function useReducedMotion(ref?: RefObject<Element | null>): boolean {
  const subscribe = useCallback((notify: () => void) => {
    const media = window.matchMedia(QUERY);
    const observer = new MutationObserver(notify);
    media.addEventListener("change", notify);
    observer.observe(document.documentElement, {
      attributes: true,
      subtree: true,
      attributeFilter: ["data-motion"],
    });
    return () => {
      media.removeEventListener("change", notify);
      observer.disconnect();
    };
  }, []);

  const read = useCallback(() => {
    if (window.matchMedia(QUERY).matches) return true;
    const from = ref?.current ?? document.documentElement;
    return from.closest('[data-motion="reduce"]') !== null;
  }, [ref]);

  return useSyncExternalStore(subscribe, read, () => false);
}

/** Ce qu'un site règle d'un coup : ses couleurs, ses polices, la forme de ses coins et de ses titres. */
interface Look {
  /** Le fond, et la surface posée dessus. */
  paper: string;
  card: string;
  /** Le texte, le texte second, les filets. */
  ink: string;
  soft: string;
  line: string;
  /** L'accent, et le texte posé dessus. */
  tint: string;
  onTint: string;
  /** Police des titres, puis du texte. */
  display: string;
  text: string;
  dark?: boolean;
  /** Coins des surfaces et des boutons, en pixels. */
  round?: number;
  press?: number;
  /** Titres : graisse, approche en em, interligne, taille la plus grande en rem. */
  weight?: number;
  track?: number;
  lead?: number;
  size?: number;
  /** Largeur du contenu et respiration des sections, en rem. */
  wide?: number;
  air?: number;
}

/** La luminance d'une couleur en #rrggbb, puis le contraste entre deux : la formule de la norme WCAG. */
const lit = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(lit(a), lit(b)) + 0.05) / (Math.min(lit(a), lit(b)) + 0.05);
/** La part de texte dans la surface d'une section de couleur. */
const SURFACE = 9;
/** `part` % de `a` dans `b`, comme le fait `color-mix(in srgb, …)`. */
const blend = (a: string, part: number, b: string) =>
  `#${[1, 3, 5].map((at) => Math.round((Number.parseInt(a.slice(at, at + 2), 16) * part + Number.parseInt(b.slice(at, at + 2), 16) * (100 - part)) / 100).toString(16).padStart(2, "0")).join("")}`;
/** Le texte second d'une section de couleur : aussi doux que possible, mais lisible jusque sur ses surfaces. Certaines paires n'en laissent presque pas la place. */
const softest = (ink: string, paper: string) => [80, 86, 92].map((part) => blend(ink, part, paper)).find((shade) => contrast(shade, blend(ink, SURFACE, paper)) >= 4.5) ?? ink;

/** Le réglage devient des variables CSS : les briques n'ont aucune couleur à elles. */
function dressed(look: Look): CSSProperties {
  // Dans une section d'encre, un accent trop proche de l'encre se perdrait : la couleur du fond le remplace.
  const lost = contrast(look.tint, look.ink) < 3;
  const { round = 16, press = 10, weight = 600, track = -0.02, lead = 1.08, size = 3.25, wide = 76, air = 8 } = look;
  return {
    ...SOURCES,
    "--page-lamp": lost ? look.paper : look.tint,
    "--page-on-lamp": lost ? look.ink : look.onTint,
    "--page-ink-soft": softest(look.paper, look.ink),
    "--page-tint-soft": softest(look.onTint, look.tint),
    "--paper": look.paper,
    "--card": look.card,
    "--ink": look.ink,
    "--soft": look.soft,
    "--line": look.line,
    "--tint": look.tint,
    "--on-tint": look.onTint,
    "--display": look.display,
    "--round": `${round}px`,
    "--press": `${press}px`,
    "--title-weight": weight,
    "--title-track": `${track}em`,
    "--title-lead": lead,
    "--title-size": `clamp(${Math.min(2, size * 0.68).toFixed(2)}rem, ${(size * 1.55).toFixed(2)}vw, ${size}rem)`,
    "--wide": `${wide}rem`,
    "--air": `clamp(${(air * 0.55).toFixed(2)}rem, ${(air * 1.25).toFixed(1)}vw, ${air}rem)`,
    colorScheme: look.dark ? "dark" : "light",
    fontFamily: look.text,
    lineHeight: 1.5,
    background: look.paper,
    color: look.ink,
  } as CSSProperties;
}

/** Une section peut porter d'autres couleurs que la page : la surface, le texte devenu fond, ou l'accent. */
type Tone = "paper" | "card" | "ink" | "tint";
const mixed = (a: string, part: number, b: string) => `color-mix(in oklab, var(${a}) ${part}%, var(${b}))`;
const swap = (paper: string, ink: string, soft: string, tint: string, onTint: string) =>
  ({
    "--paper": `var(${paper})`,
    "--ink": `var(${ink})`,
    "--card": mixed(ink, SURFACE, paper),
    "--soft": `var(${soft})`,
    "--line": mixed(ink, 26, paper),
    "--tint": `var(${tint})`,
    "--on-tint": `var(${onTint})`,
  }) as CSSProperties;
/** Les couleurs de la page gardent un second nom : une variable ne peut pas se définir par elle-même. */
const SOURCES = { "--page-paper": "var(--paper)", "--page-ink": "var(--ink)", "--page-card": "var(--card)", "--page-tint": "var(--tint)", "--page-on-tint": "var(--on-tint)" } as CSSProperties;
const TONES: Record<Tone, CSSProperties | undefined> = {
  paper: undefined,
  card: { background: "var(--card)" },
  ink: { ...swap("--page-ink", "--page-paper", "--page-ink-soft", "--page-lamp", "--page-on-lamp"), background: "var(--paper)", color: "var(--ink)" },
  tint: { ...swap("--page-tint", "--page-on-tint", "--page-tint-soft", "--page-on-tint", "--page-tint"), background: "var(--paper)", color: "var(--ink)" },
};

/** Le contour du clavier, partout le même : la couleur du texte. Sans « outline-none » : il éteindrait aussi celui-ci. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

let holds = 0;
let before = { overflow: "", gutter: "" };

function hold() {
  holds++;
  if (holds > 1) return;
  const { style, clientWidth } = document.documentElement;
  before = { overflow: style.overflow, gutter: style.scrollbarGutter };
  // La barre de défilement s'en va, sa place reste prise : rien ne se décale.
  if (window.innerWidth > clientWidth) style.scrollbarGutter = "stable";
  style.overflow = "hidden";
}
function release() {
  holds--;
  if (holds > 0) return;
  const { style } = document.documentElement;
  style.overflow = before.overflow;
  style.scrollbarGutter = before.gutter;
}

/** Retient la page derrière une fenêtre : elle ne défile plus tant que l'une d'elles est ouverte. */
function usePageHold(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    hold();
    return release;
  }, [active]);
}

/** Une section. Son nom sert à la fiche, qui y mène, et aux contrôles, qui la cherchent. */
function Part({ name, id, tone = "paper", className, inner, children }: { name: string; id?: string; tone?: Tone; className?: string; inner?: string; children: ReactNode }) {
  return (
    <section id={id} data-part={name} style={TONES[tone]} className={join("scroll-mt-16 px-5 py-(--air) sm:px-8 lg:px-12", className)}>
      <div className={join("mx-auto max-w-(--wide)", inner)}>{children}</div>
    </section>
  );
}

const TITLE = "font-(family-name:--display) text-(length:--title-size) leading-(--title-lead) font-(--title-weight) tracking-(--title-track) text-balance";
function Title({ className, children }: { className?: string; children: ReactNode }) {
  return <h2 className={join(TITLE, className)}>{children}</h2>;
}
/** Le texte sous un titre : une largeur de lecture, la couleur seconde. */
function Lead({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={join("max-w-[38em] text-[1.0625rem] leading-relaxed text-(--soft) sm:text-[1.125rem]", className)}>{children}</p>;
}

type PressKind = "solid" | "line" | "bare";
const PRESS: Record<PressKind, string> = {
  solid: "bg-(--tint) px-5 text-(--on-tint) hover:bg-[color-mix(in_oklab,var(--tint)_90%,var(--ink))]",
  line: "border border-(--line) px-5 hover:border-(--ink)",
  bare: "underline decoration-(--line) decoration-2 underline-offset-6 hover:decoration-(--ink)",
};
const pressed = (kind: PressKind, className?: string) =>
  join(RING, "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-(--press) text-[0.9375rem] font-semibold transition-[background-color,border-color,text-decoration-color,scale] duration-150 active:scale-[0.98]", PRESS[kind], className);
/** Un lien qui a l'air d'un bouton. */
function Go({ kind = "solid", className, ...rest }: ComponentProps<"a"> & { kind?: PressKind }) {
  return <a className={pressed(kind, className)} {...rest} />;
}
function Act({ kind = "solid", className, ...rest }: ComponentProps<"button"> & { kind?: PressKind }) {
  return <button type="button" className={pressed(kind, className)} {...rest} />;
}

const DRAWN = {
  check: "M4 12.5l5 5L20 6.5",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  cross: "M6 6l12 12M18 6L6 18",
  down: "M6 9l6 6 6-6",
  search: "M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM20 20l-4.8-4.8",
  play: "M8 5.5v13l11-6.5z",
  pause: "M8 5v14M16 5v14",
} as const;
/** Un pictogramme au trait, de la taille du texte. Toujours décoratif : le mot est à côté. */
function Glyph({ name, className }: { name: keyof typeof DRAWN; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.25em] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={DRAWN[name]} />
    </svg>
  );
}

/** Un réglage continu : son nom, sa valeur lisible, et un curseur que le clavier déplace aussi. */
function Dial({ label, shown, value, min, max, step = 1, onChange, className }: { label: string; shown: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void; className?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-4 text-[0.9375rem]">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="font-semibold tabular-nums">{shown}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={shown}
        onChange={(e) => onChange(e.currentTarget.valueAsNumber)}
        style={{ "--at": `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
        className={join(
          RING,
          "block h-11 w-full cursor-pointer appearance-none rounded-full bg-transparent",
          "[&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-[linear-gradient(90deg,var(--tint)_var(--at),var(--line)_var(--at))]",
          "[&::-webkit-slider-thumb]:mt-[-7px] [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-(--tint) [&::-webkit-slider-thumb]:bg-(--paper)",
          "[&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-[linear-gradient(90deg,var(--tint)_var(--at),var(--line)_var(--at))]",
          "[&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-(--tint) [&::-moz-range-thumb]:bg-(--paper)",
        )}
      />
    </div>
  );
}

/** Un petit signe tiré d'un nom : deux noms différents n'ont pas le même, et le même nom garde le sien. */
function Crest({ name, className }: { name: string; className?: string }) {
  const seed = [...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);
  const turn = (seed >> 4) % 4;
  const shapes = [
    <path key="a" d="M4 20V4h8a8 8 0 010 16z" />,
    <path key="b" d="M12 3l9 9-9 9-9-9zM12 8.5L8.5 12l3.5 3.5 3.5-3.5z" fillRule="evenodd" />,
    <path key="c" d="M3 12a9 9 0 0118 0zM7 14h10v3H7zM9 18.5h6V21H9z" />,
    <path key="d" d="M3 3h8v8H3zM13 13h8v8h-8zM21 3v8a8 8 0 01-8-8zM3 21v-8a8 8 0 018 8z" />,
    <path key="e" d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 5a5 5 0 110 10z" fillRule="evenodd" />,
    <path key="f" d="M3 6h18v3H3zM6 11h12v3H6zM9 16h6v3H9z" />,
  ];
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.35em] shrink-0 fill-current", className)}>
      <g transform={`rotate(${turn * 90} 12 12)`}>{shapes[seed % shapes.length]}</g>
    </svg>
  );
}

/** Un mot, et l'endroit de la page où il mène. */
type Way = readonly [string, string];
interface NavProps {
  name: string;
  /** Le signe devant le nom. */
  mark?: ReactNode;
  links: readonly Way[];
  act: Way;
}

function Brand({ name, mark, className }: Pick<NavProps, "name" | "mark"> & { className?: string }) {
  return (
    <a href="#haut" className={join(RING, "inline-flex min-h-11 items-center gap-2.5 rounded-(--press) font-(family-name:--display) text-[1.25rem] font-(--title-weight) tracking-(--title-track)", className)}>
      {mark}
      {name}
    </a>
  );
}
const LINK = join(RING, "inline-flex min-h-11 items-center rounded-(--press) text-[0.9375rem] text-(--soft) transition-colors duration-150 hover:text-(--ink)");

/** Ouvert, un menu tient la page : elle ne défile plus derrière lui, et Tab en fait le tour. Un lien suivi, Échap ou un appui à côté le referment. */
function Menu({ className, children }: { className?: string; children: ReactNode }) {
  const box = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  usePageHold(open);
  const shut = () => {
    if (box.current) box.current.open = false;
    setOpen(false);
  };
  useEffect(() => {
    const menu = box.current;
    if (!open || !menu) return;
    const ears = new AbortController();
    const { signal } = ears;
    const keys = (event: globalThis.KeyboardEvent) => {
      const stops = [...menu.querySelectorAll<HTMLElement>("summary, a")];
      if (event.key === "Escape") {
        shut();
        stops[0]?.focus();
      }
      const at = stops.findIndex((stop) => stop === document.activeElement);
      if (event.key !== "Tab" || (at >= 0 && at !== (event.shiftKey ? 0 : stops.length - 1))) return;
      event.preventDefault();
      stops.at(event.shiftKey ? -1 : 0)?.focus();
    };
    const away = ({ target }: Event) => target instanceof Node && !menu.contains(target) && shut();
    // Une fenêtre élargie remplace le menu par ses liens : caché, il ne doit plus rien retenir.
    const fit = () => menu.getClientRects().length === 0 && shut();
    window.addEventListener("keydown", keys, { signal });
    window.addEventListener("pointerdown", away, { signal });
    window.addEventListener("resize", fit, { signal });
    return () => ears.abort();
  }, [open]);
  return (
    <details ref={box} onToggle={(event) => setOpen(event.currentTarget.open)} onClick={({ target }) => target instanceof Element && target.closest("a") && shut()} className={join("group", className)}>
      {children}
    </details>
  );
}

/** Sur téléphone, les liens se rangent derrière un bouton que le navigateur sait ouvrir seul. Couché, l'écran est plus court que la liste : elle défile. */
function Drawer({ links, act, className }: Pick<NavProps, "links" | "act"> & { className?: string }) {
  return (
    <Menu className={className}>
      <summary className={join(RING, "flex size-11 cursor-pointer list-none items-center justify-center rounded-(--press) [&::-webkit-details-marker]:hidden")}>
        <span className="sr-only">Menu</span>
        <span aria-hidden className="grid w-5 gap-1.5">
          <span className="h-0.5 rounded-full bg-current transition-[translate,rotate] duration-200 group-open:translate-y-1 group-open:rotate-45" />
          <span className="h-0.5 rounded-full bg-current transition-[translate,rotate] duration-200 group-open:-translate-y-1 group-open:-rotate-45" />
        </span>
      </summary>
      <div className="absolute inset-x-0 top-full z-60 max-h-[calc(100dvh-5.5rem)] overflow-y-auto overscroll-contain border-y border-(--line) bg-(--paper) px-5 pt-1 pb-5 text-(--ink) shadow-[0_24px_48px_-24px_rgb(0_0_0/0.35)]">
        {links.map(([label, href]) => (
          <a key={href} href={href} className={join(RING, "flex min-h-13 items-center border-b border-(--line) text-[1.125rem]")}>{label}</a>
        ))}
        <Go href={act[1]} className="mt-4 w-full">{act[0]}</Go>
      </div>
    </Menu>
  );
}

/* Les barres ont la marge des sections : le nom tombe à l'aplomb des titres, à toute largeur. */

/** La barre la plus connue : le nom, les liens, l'action. Elle reste en haut. */
function NavBar({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper)">
      <nav aria-label="Principale" className="relative mx-auto flex h-16 max-w-[calc(var(--wide)+6rem)] items-center gap-8 px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <div className="hidden flex-1 gap-7 md:flex">{links.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>)}</div>
        <Go href={act[1]} className="ms-auto max-md:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="ms-auto md:hidden" />
      </nav>
    </header>
  );
}

interface EndBlock {
  title: string;
  lead?: string;
  tone?: Tone;
}
const HUGE = "font-(family-name:--display) font-(--title-weight) tracking-(--title-track) text-balance";

/** Le titre prend toute la largeur : la page finit plus fort qu'elle n'a commencé. */
function EndPoster({ title, act, tone, art }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <h2 className={join(HUGE, "text-[clamp(3rem,12.5vw,11rem)] leading-[0.92]")}>{title}</h2>
      <Go href={act[1]} className="mt-10 min-h-14! px-8! text-[1.125rem]!">{act[0]}</Go>
      {art}
    </Part>
  );
}

// --- Pieds de page ----------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** Ce qui n'est pas vrai sur cette page. Toujours dit. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** Une seule ligne. */
function FootLine({ name, mark, links, note }: FootProps) {
  return (
    <footer data-part="foot" className="border-t border-(--line) px-5 py-8 sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-(--wide) flex-wrap items-center gap-x-7 gap-y-1">
        <span className="me-auto flex items-center gap-2.5 font-semibold">{mark}{name}</span>
        {links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}
        <p className="w-full pt-3 text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
      </div>
    </footer>
  );
}

/** Une question, et sa réponse. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

/** Une question par ligne, la réponse à côté : le tableau de l'honnêteté. */
function FaqLines({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      <dl className="mt-10 border-t-2 border-(--ink)">
        {items.map(([question, answer]) => (
          <div key={question} className="grid gap-x-12 gap-y-2 border-b border-(--line) py-6 md:grid-cols-[1fr_1.5fr]">
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="leading-relaxed text-(--soft)">{answer}</dd>
          </div>
        ))}
      </dl>
    </Part>
  );
}

interface Feature {
  title: string;
  text: string;
  /** Ce qui le montre : un vrai morceau du produit, dessiné par le site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Une fiche technique : le nom à gauche, ce qu'il fait à droite. Rien à illustrer, tout à lire. */
function Spec({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone} inner="grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <dl className="border-t border-(--line)">
        {items.map((item) => (
          <div key={item.title} className="grid gap-x-8 gap-y-1 border-b border-(--line) py-5 sm:grid-cols-[13rem_1fr]">
            <dt className="text-[1.125rem] font-semibold">{item.title}</dt>
            <dd className="leading-relaxed text-(--soft)">{item.text}{item.figure}</dd>
          </div>
        ))}
      </dl>
    </Part>
  );
}
interface PlanBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  note?: string;
}
const Points = ({ points, className }: { points: readonly string[]; className?: string }) => (
  <ul className={join("grid content-start gap-2.5", className)}>
    {points.map((point) => <li key={point} className="flex gap-2.5 leading-snug"><Glyph name="check" className="mt-px text-(--tint)" />{point}</li>)}
  </ul>
);
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Un seul prix, dit en grand. Rien à comparer. */
function PlanSingle({ price, per, lead, points, act, tone, note, title }: PlanBlock & { price: string; per: string; points: readonly string[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-end gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
      <div>
        <h2 className="text-[1.25rem] font-semibold">{title}</h2>
        <p className="mt-4 font-(family-name:--display) text-[clamp(4.5rem,17vw,12rem)] leading-[0.86] font-(--title-weight) tracking-(--title-track) tabular-nums">{price}</p>
        <p className="mt-5 text-[1.25rem]">{per}</p>
      </div>
      <div>
        {lead && <Lead>{lead}</Lead>}
        <Points points={points} className="mt-6" />
        <Go href="#debut" className="mt-8">{act}</Go>
        <Note>{note}</Note>
      </div>
    </Part>
  );
}

/**
 * canvas-surface : cycle de vie d'un canvas décoratif, en 2D ou en WebGL2.
 *
 * - devicePixelRatio plafonné à 2 ;
 * - résolution baissée, jusqu'à la moitié, si la machine reste sous 24 images par seconde, et rendue si cela n'a rien changé ;
 * - aucune image calculée hors viewport ou onglet masqué ;
 * - rendu à la demande : la scène ne continue que si `draw` renvoie true ;
 * - une image isolée est dessinée deux fois : WebKit montre sinon la précédente ;
 * - cadre redimensionné : redessiné dans la même image, sans clignotement ;
 * - couleurs lues dans les tokens CSS, quel que soit leur format, et relues quand le thème change ;
 * - shader compilé à côté du fil principal, quand le navigateur sait le faire : la page ne se fige pas à l'ouverture ;
 * - contexte WebGL perdu (veille, pilote relancé) : la scène se reconstruit dès qu'il revient ;
 * - `destroy()` rend tout au navigateur, contexte WebGL compris.
 */

type Rgba = [number, number, number, number];

interface Frame {
  /** Taille du tampon, en pixels physiques. */
  width: number;
  height: number;
  /** Ce que `bleed` ajoute en bas, compris dans `height`. */
  below: number;
  dpr: number;
  /** Secondes de rendu effectif : l'horloge s'arrête quand la scène est en pause. */
  time: number;
  delta: number;
  /** Couleurs demandées dans `colors`, dans le même ordre, composantes de 0 à 1. */
  colors: Rgba[];
}

interface GlFrame extends Frame {
  gl: WebGL2RenderingContext;
  uniform: (name: string) => WebGLUniformLocation | null;
}

interface Surface {
  /** Demande une image. Sans effet hors viewport : elle sera calculée au retour. */
  invalidate: () => void;
  destroy: () => void;
}

interface LoopOptions {
  /** Densité maximale de la scène. 2 par défaut ; moins pour un shader lourd, dont les formes sont douces. */
  maxDpr?: number;
  /** Densité minimale : un shader n'a pas d'anticrénelage, il s'adoucit en dessinant plus fin que l'écran. 1 par défaut. */
  minDpr?: number;
  /** Images par seconde sous lesquelles la résolution baisse. 24 par défaut. */
  floor?: number;
  /** Variables CSS à lire, quatre au plus, par leur nom. */
  colors?: string[];
  /** Longueur CSS dessinée en plus sous l'hôte. Rien par défaut. */
  bleed?: string;
  /** Renvoie true pour demander l'image suivante. */
  draw: (frame: Frame) => boolean;
}

interface GlSurfaceOptions {
  fragment: string;
  maxDpr?: number;
  minDpr?: number;
  /** Images par seconde sous lesquelles la résolution baisse. 24 par défaut. */
  floor?: number;
  colors?: string[];
  /** Longueur CSS dessinée en plus sous l'hôte. Rien par défaut. */
  bleed?: string;
  /** Crée les ressources propres à la scène. Rappelée si le contexte revient après une perte. La fonction renvoyée les libère. */
  setup?: (gl: WebGL2RenderingContext) => (() => void) | undefined;
  /** Pose les uniformes. Renvoie true pour demander l'image suivante. */
  draw: (frame: GlFrame) => boolean;
  /** `true` à la première image dessinée : le repli peut partir, le canvas a pris sa place. `false` si le navigateur reprend le contexte, ou refuse le shader. */
  onLive?: (live: boolean) => void;
}

const MAX_DPR = 2;
/** Sous ce rythme, la machine peine. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Propriétés qui acceptent une couleur sans effet visible sur un canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/** Convertit "rgb(1 2 3)", "rgba(1, 2, 3, .5)" ou "color(srgb .1 .2 .3)" en composantes 0-1. */
function parseColor(value: string): Rgba {
  const numbers = (value.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const scale = value.startsWith("color(") ? 1 : 255;
  // Une couleur plus vive que l'écran ne sait montrer dépasse 0 ou 1.
  const part = (i: number) => Math.max(0, Math.min(1, (numbers[i] ?? 0) / scale));
  return [part(0), part(1), part(2), numbers[3] ?? 1];
}

/** Ce qui change les couleurs sans transition : un thème posé sur la page alors que les transitions sont coupées, ou celui du système. */
const readers = new Set<() => void>();
let unwatch: (() => void) | undefined;

/** Un seul guetteur pour toute la page, quel que soit le nombre de scènes. */
function onThemeChange(read: () => void): () => void {
  readers.add(read);
  if (!unwatch) {
    let frame = 0;
    const tell = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        readers.forEach((one) => one());
      });
    };
    const observer = new MutationObserver(tell);
    for (const el of [document.documentElement, document.body]) observer.observe(el, { attributes: true });
    const dark = matchMedia("(prefers-color-scheme: dark)");
    dark.addEventListener("change", tell);
    unwatch = () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      dark.removeEventListener("change", tell);
      unwatch = undefined;
    };
  }
  return () => {
    readers.delete(read);
    if (readers.size === 0) unwatch?.();
  };
}

/**
 * Le canvas est créé ici, et non par React : un contexte WebGL rendu au navigateur
 * ne peut pas être repris sur le même canvas (double montage de StrictMode).
 */
function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  return canvas;
}

/** Fait vivre un canvas déjà créé : taille, pauses et rythme. `mountCanvas2d` et `mountGlSurface` s'en servent, un moteur 3D aussi. */
function startLoop(host: HTMLElement, canvas: HTMLCanvasElement, options: LoopOptions): Surface {
  const tokens = (options.colors ?? []).slice(0, COLOR_SLOTS.length);
  const slots = COLOR_SLOTS.slice(0, tokens.length);
  // Le mélange d'une couleur avec elle-même la rend en sRGB, même écrite en oklch : le canvas ne sait lire que cela.
  tokens.forEach((token, i) => canvas.style.setProperty(slots[i] ?? "", `color-mix(in srgb, var(${token}), var(${token}))`));
  // Une transition minuscule transforme tout changement de thème en évènement.
  canvas.style.transition = slots.map((slot) => `${slot} 1ms`).join(",");
  if (options.bleed) canvas.style.height = `calc(100% + ${options.bleed})`;
  host.append(canvas);

  let colors: Rgba[] = [];
  let raf = 0;
  let last = 0;
  let time = 0;
  let visible = false;
  let known = false;
  let wanted = true;
  let repeat = false;
  let dead = false;
  let size = { width: 0, height: 0 };
  let below = 0;
  let quality = 1;
  let slow = 0;
  /** Durée au-delà de laquelle une image est lente, durée moyenne des dernières, et celle d'avant la première baisse. */
  let limit = 1000 / (options.floor ?? FLOOR);
  let pace = 0;
  let before = 0;

  /** Densité réelle du tampon : celle de l'écran, plafonnée, puis baissée si la machine ne suit pas. */
  const density = () => Math.min(Math.max(window.devicePixelRatio || 1, options.minDpr ?? 1), options.maxDpr ?? MAX_DPR, MAX_DPR) * quality;
  const fit = () => {
    const width = Math.round(size.width * density());
    const height = Math.round(size.height * density());
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  /** Une saccade isolée ne compte pas : il faut une lenteur qui dure, plus d'une seconde. */
  const spare = (interval: number) => {
    pace += (interval - pace) * 0.1;
    slow = interval > limit ? slow + 1 : Math.max(0, slow - 2);
    if (slow < SLOW_COUNT) return;
    slow = 0;
    if (quality > MIN_QUALITY) {
      before ||= pace;
      quality = Math.max(MIN_QUALITY, quality - 0.25);
    } else {
      // Rien gagné : l'écran va à son propre rythme, ou la lenteur vient d'ailleurs. Autant garder une image nette.
      limit = Infinity;
      if (pace > before * 0.85) quality = 1;
    }
    fit();
  };

  const readColors = () => {
    const style = getComputedStyle(canvas);
    colors = slots.map((slot) => parseColor(style.getPropertyValue(slot)));
  };
  const tick = (now: number) => {
    raf = 0;
    if (dead || canvas.width === 0 || canvas.height === 0) return;
    // Après une pause, le delta est plafonné : la scène reprend, elle ne saute pas.
    const delta = last === 0 ? 1 / 60 : Math.max(0, Math.min((now - last) / 1000, 0.05));
    const alone = last === 0 && !repeat;
    if (last !== 0) spare(now - last);
    last = now;
    time += delta;
    wanted = options.draw({ width: canvas.width, height: canvas.height, below: Math.round(below * density()), dpr: density(), time, delta, colors });
    // Vu dans WebKit : après un dessin seul, l'écran garde l'image d'avant jusqu'au dessin suivant.
    repeat = alone && !wanted;
    if (repeat) wanted = true;
    if (wanted) schedule();
    else last = 0;
  };
  const schedule = () => {
    if (!raf && !dead && visible && !document.hidden) raf = requestAnimationFrame(tick);
  };
  const invalidate = () => {
    wanted = true;
    schedule();
  };
  const pause = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  };

  /** L'observateur répond une image trop tard pour la première : on regarde soi-même. */
  const onScreen = () => {
    const box = host.getBoundingClientRect();
    return box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };
  const resize = new ResizeObserver((entries) => {
    // Le canvas se mesure lui-même : il couvre aussi la marge intérieure de l'hôte, et ce que `bleed` ajoute.
    const own = entries.find((entry) => entry.target === canvas)?.contentRect;
    if (own) size = { width: own.width, height: own.height };
    const sunk = below;
    below = options.bleed ? canvas.offsetHeight - host.clientHeight : 0;
    if (!fit() && below === sunk) return;
    if (!known) visible = onScreen();
    // Changer la taille d'un canvas l'efface. On redessine tout de suite : attendre l'image suivante le ferait clignoter.
    cancelAnimationFrame(raf);
    raf = 0;
    if (visible && !document.hidden) tick(performance.now());
    else wanted = true;
  });
  const intersection = new IntersectionObserver((entries) => {
    known = true;
    visible = entries.at(-1)?.isIntersecting ?? false;
    if (!visible) pause();
    else if (wanted) schedule();
  });
  const onVisibility = () => {
    if (document.hidden) pause();
    else if (wanted) schedule();
  };
  const onTheme = () => {
    const old = colors.join();
    readColors();
    if (colors.join() !== old) invalidate();
  };

  readColors();
  resize.observe(canvas);
  // Quand la barre du navigateur prend sa place, l'hôte raccourcit et `bleed` s'allonge d'autant : le canvas garde sa taille, la scène non.
  if (options.bleed) resize.observe(host);
  intersection.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("transitionend", onTheme);
  // En 2D, le navigateur rend le canvas tout seul, mais vide.
  canvas.addEventListener("contextrestored", invalidate);
  const forget = onThemeChange(onTheme);

  return {
    invalidate,
    destroy() {
      if (dead) return;
      dead = true;
      pause();
      resize.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("transitionend", onTheme);
      canvas.removeEventListener("contextrestored", invalidate);
      forget();
      canvas.remove();
    },
  };
}

/** Lance la compilation, sans demander si elle a réussi : la réponse ferait attendre. */
function link(gl: WebGL2RenderingContext, fragment: string): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader); // libéré avec le programme
  }
  gl.linkProgram(program);
  return program;
}

/**
 * Monte un fragment shader plein cadre dans `host`, qui doit être positionné.
 * Renvoie null si WebGL2 est indisponible : l'appelant garde son repli statique.
 */
function mountGlSurface(host: HTMLElement, options: GlSurfaceOptions): Surface | null {
  const canvas = createCanvas();
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  let aside: KHR_parallel_shader_compile | null = null;
  let program: WebGLProgram | null = null;
  let vao: WebGLVertexArrayObject | null = null;
  let release: (() => void) | undefined;
  let waiting = 0;
  let ready = false;
  let shown = false;
  const locations = new Map<string, WebGLUniformLocation | null>();
  const uniform = (name: string) => {
    if (program && !locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    return locations.get(name) ?? null;
  };

  const loop = startLoop(host, canvas, {
    colors: options.colors,
    maxDpr: options.maxDpr,
    minDpr: options.minDpr,
    floor: options.floor,
    bleed: options.bleed,
    draw: (frame) => {
      if (!ready || gl.isContextLost()) return false;
      gl.viewport(0, 0, frame.width, frame.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      const next = options.draw({ ...frame, gl, uniform });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!shown) {
        shown = true;
        options.onLive?.(true);
      }
      return next;
    },
  });
  const settle = () => {
    // Contexte perdu en route : `webglcontextrestored` reprendra tout.
    if (gl.isContextLost()) return;
    if (aside && program && !gl.getProgramParameter(program, aside.COMPLETION_STATUS_KHR)) {
      waiting = requestAnimationFrame(settle);
      return;
    }
    if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
      options.onLive?.(false);
      return;
    }
    vao = gl.createVertexArray();
    locations.clear();
    release = options.setup?.(gl);
    ready = true;
    loop.invalidate();
  };
  const build = () => {
    cancelAnimationFrame(waiting);
    // Une extension meurt avec son contexte : elle se redemande à chaque construction.
    aside = gl.getExtension("KHR_parallel_shader_compile");
    program = link(gl, options.fragment);
    settle();
  };
  const onLost = (event: Event) => {
    // Sans cela, le navigateur ne rend jamais le contexte.
    event.preventDefault();
    ready = shown = false;
    options.onLive?.(false);
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", build);
  build();

  let dead = false;
  return {
    invalidate: loop.invalidate,
    destroy() {
      if (dead) return;
      dead = true;
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", build);
      cancelAnimationFrame(waiting);
      loop.destroy();
      release?.();
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

/** La part à voir pour partir. Plus haut que l'écran, un cadre n'y entre jamais assez : qu'il en couvre la moitié suffit. */
const enough = (el: Element, part: number) => Math.min(part, (window.innerHeight * 0.5) / Math.max(1, el.getBoundingClientRect().height));

/** Une attente en millisecondes, puis ce qui se passe. */
type Beat = readonly [number, () => void];
/** Y toucher, même à côté du cadre, c'est prendre la main. */
const CONTROLS = ":is(button,input,select,textarea,label,summary)";
/**
 * Une démonstration se joue seule une fois, quand elle arrive à l'écran. Elle s'arrête au premier geste de la personne, dans son
 * cadre ou sur un réglage de la même section, attend hors de l'écran, et ne part pas en mouvement réduit : la scène de départ
 * doit donc se comprendre sans elle. Rend de quoi l'arrêter soi-même, pour un geste qu'elle ne peut pas voir.
 */
function useTour(host: RefObject<HTMLElement | null>, beats: readonly Beat[], part = 0.4): () => void {
  const reduced = useReducedMotion(host);
  const latest = useRef(beats);
  const leave = useRef(() => {});
  useEffect(() => {
    latest.current = beats;
  });
  useEffect(() => {
    const el = host.current;
    if (!el || reduced) return;
    const scene = el.closest("section") ?? el;
    let at = 0;
    let timer = 0;
    let seen = false;
    let over = false;
    let finger: PointerEvent | null = null;
    const next = () => {
      window.clearTimeout(timer);
      const beat = latest.current[at];
      if (over || finger || !seen || !beat) return;
      timer = window.setTimeout(() => {
        at++;
        latest.current[at - 1]?.[1]();
        next();
      }, beat[0]);
    };
    const end = () => {
      over = true;
      window.clearTimeout(timer);
    };
    const ours = ({ isTrusted, target }: Event) => isTrusted && target instanceof Element && (el.contains(target) || target.closest(CONTROLS) !== null);
    const stop = (event: Event) => {
      if (ours(event)) end();
    };
    // Un doigt posé suspend. S'il fait défiler la page, le navigateur le reprend et la suite repart ; s'il touche ou tire, c'est fini.
    const press = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return stop(event);
      if (!ours(event)) return;
      finger = event;
      window.clearTimeout(timer);
    };
    const lift = (event: PointerEvent) => {
      if (!finger) return;
      const pulled = event.type === "pointerup" && Math.hypot(event.clientX - finger.clientX, event.clientY - finger.clientY) > 8;
      finger = null;
      if (pulled) end();
      else next();
    };
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
    const hover = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.target instanceof HTMLInputElement && event.target.type === "range") stop(event);
    };
    const watch = new IntersectionObserver(
      ([entry]) => {
        const now = entry?.isIntersecting ?? false;
        if (now === seen) return;
        seen = now;
        next();
      },
      { threshold: enough(el, part) },
    );
    watch.observe(el);
    leave.current = end;
    const ears = new AbortController();
    const { signal } = ears;
    for (const gesture of ["click", "keydown", "input"]) scene.addEventListener(gesture, stop, { signal });
    scene.addEventListener("pointerdown", press, { signal });
    scene.addEventListener("pointerup", lift, { signal });
    scene.addEventListener("pointercancel", lift, { signal });
    el.addEventListener("pointermove", hover, { signal });
    return () => {
      end();
      watch.disconnect();
      ears.abort();
    };
  }, [host, reduced, part]);
  return () => leave.current();
}

/** L'instant montré en mouvement réduit : la scène y est déjà formée. */
const FROZEN = 6.4;
/** Un shader plein cadre dans `host`. Il reçoit `uRes`, `uTime` et `uPointer`, de 0 à 1 depuis le coin bas gauche ; `pose` ajoute les siens. */
function useShader(host: RefObject<HTMLElement | null>, fragment: string, pose?: (frame: GlFrame) => void, maxDpr = 1.5): void {
  const reduced = useReducedMotion(host);
  const latest = useRef(pose);
  const surface = useRef<Surface | null>(null);
  useEffect(() => {
    latest.current = pose;
    surface.current?.invalidate();
  });
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const goal = { x: 0.5, y: 0.5 };
    const pointer = { x: 0.5, y: 0.5 };
    const loop = mountGlSurface(el, {
      fragment,
      maxDpr,
      draw: (frame) => {
        const { gl, uniform, width, height, time, delta } = frame;
        const ease = 1 - Math.exp(-delta * 4);
        pointer.x += (goal.x - pointer.x) * ease;
        pointer.y += (goal.y - pointer.y) * ease;
        gl.uniform2f(uniform("uRes"), width, height);
        gl.uniform1f(uniform("uTime"), reduced ? FROZEN : time);
        gl.uniform2f(uniform("uPointer"), pointer.x, pointer.y);
        latest.current?.(frame);
        return !reduced;
      },
    });
    surface.current = loop;
    const point = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      goal.x = (event.clientX - box.left) / box.width;
      goal.y = 1 - (event.clientY - box.top) / box.height;
    };
    if (!reduced) addEventListener("pointermove", point, { passive: true });
    return () => {
      removeEventListener("pointermove", point);
      loop?.destroy();
      surface.current = null;
    };
  }, [host, fragment, maxDpr, reduced]);
}

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** Un registre : qui s'en sert, et pour quoi. La preuve par l'usage plutôt que par le logo. */
function ProofLedger({ title, heads, rows, note, tone }: { title: string; heads: readonly [string, string, string]; rows: readonly (readonly [string, string, string])[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title>{title}</Title>
      <table className="mt-10 w-full border-collapse text-start text-[1.0625rem]">
        <thead className="max-sm:sr-only">
          <tr>{heads.map((head) => <th key={head} scope="col" className="border-b-2 border-(--ink) pe-6 pb-3 text-start text-[0.9375rem] font-semibold">{head}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([who, what, when]) => (
            <tr key={who} className="border-b border-(--line) align-top max-sm:grid max-sm:py-4">
              <th scope="row" className="py-4 pe-6 text-start font-semibold max-sm:py-0"><span className="flex items-center gap-2.5"><Crest name={who} />{who}</span></th>
              <td className="py-4 pe-6 text-(--soft) max-sm:py-1">{what}</td>
              <td className="py-4 text-(--soft) tabular-nums max-sm:py-0">{when}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Sample>{note}</Sample>
    </Part>
  );
}
