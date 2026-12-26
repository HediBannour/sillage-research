"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useReducedMotion } from "../../ui/hooks/use-reduced-motion";
import { EndField, FootColophon } from "../kit/end";
import { FaqOpen } from "../kit/faq";
import { Columns } from "../kit/features";
import { RING, dressed, join, type Look } from "../kit/look";
import { NavSplit } from "../kit/nav";
import { Act, Choice, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanTable } from "../kit/plans";
import { useShader, useTour } from "../kit/play";
import { ProofLedger } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#edf4f0",
  ink: "#0a2a20",
  soft: "#47635a",
  line: "#bfd3ca",
  tint: "#0d4a36",
  onTint: "#ffffff",
  display: "'Libre Caslon Condensed Variable', 'Libre Caslon Condensed', Georgia, serif",
  text: "'Newsreader Variable', Newsreader, Georgia, serif",
  round: 3,
  press: 3,
  weight: 700,
  track: -0.015,
  lead: 0.98,
  size: 4,
  wide: 84,
};
const FACE = "'Libre Caslon Condensed Variable', Georgia, serif";
const PAPER = "L’Écho de Saint-Aubin";

// --- La composition ----------------------------------------------------------
interface Row {
  text: string;
  /** Le corps qui remplit la ligne, en part de sa largeur. */
  size: number;
}
/** La hauteur d'une ligne, en part de son corps. Un p ou un g descend plus bas : sans cette place, il mordrait la ligne du dessous. */
const rise = (text: string) => (/[gjpqyçQ,;]/.test(text) ? 1.12 : 0.92);
/** La hauteur que prend un titre à la une, en part de la largeur. */
const TALL = 0.62;
/** Coupe un titre en une à quatre lignes, chacune à pleine largeur, et garde la coupe qui remplit le mieux la hauteur. */
function compose(title: string, measure: (text: string) => number): Row[] {
  const words = title.trim().split(/\s+/);
  let best: Row[] = [];
  let least = Infinity;
  const cut = (from: number, rows: Row[]) => {
    if (from === words.length) {
      const sizes = rows.map((row) => row.size);
      const gap = TALL - rows.reduce((sum, row) => sum + row.size * rise(row.text), 0);
      const cost = (gap < 0 ? -gap * 5 : gap) + (Math.max(...sizes) / Math.min(...sizes) - 1) * 0.12;
      if (cost < least) [best, least] = [rows, cost];
    } else if (rows.length < 4) {
      for (let to = from + 1; to <= words.length; to++) {
        const text = words.slice(from, to).join(" ");
        cut(to, [...rows, { text, size: Math.min(TALL / rise(text), 0.99 / measure(text)) }]);
      }
    }
  };
  cut(0, []);
  return best;
}
/** De quoi mesurer un mot, une fois la police arrivée. */
function useRuler(): ((text: string) => number) | null {
  const [ruler, setRuler] = useState<{ measure: (text: string) => number } | null>(null);
  useEffect(() => {
    let on = true;
    void document.fonts.load(`700 40px ${FACE}`).then(() => {
      const c = document.createElement("canvas").getContext("2d");
      if (!on || !c) return;
      setRuler({
        measure: (text) => {
          c.font = `700 100px ${FACE}`;
          // Dès que les lettres sont resserrées, « fi » n'est plus une ligature : on la défait aussi pour la mesurer.
          return c.measureText(text.replace(/f(?=[fil])/g, "f\u200c")).width / 100 - text.length * 0.015;
        },
      });
    });
    return () => {
      on = false;
    };
  }, []);
  return ruler && ruler.measure;
}

/** Une vue de bourg, gravée une fois : elle sert au site, à la lettre et aux rotatives. Des aplats, puis des traits, sur 360 par 130. */
const VIEW = [
  ["#c4dbd1", "M0 58C44 36 74 50 108 42s74-22 120-10 88 10 132 2v80H0z"],
  ["#0d4a36", "M246 24L257 2l11 22v18h30l7 11v21h-59zM40 50l12-10 12 10v24H40zM70 56l15-10 15 10v18H70zM112 46l10-9 10 9v28h-20zM306 54l12-9 12 9v20h-24z"],
  ["#0a2a20", "M0 72h360v38h-6a30 30 0 00-60 0h-12a30 30 0 00-60 0h-12a30 30 0 00-60 0h-12a30 30 0 00-60 0H66a30 30 0 00-60 0H0z"],
  ["#ffffff", "M253 28h8v10h-8zM46 56h5v6h-5zM56 56h5v6h-5zM80 60h5v6h-5zM118 52h6v7h-6zM314 58h6v6h-6zM276 50h5v10h-5zM288 50h5v10h-5z"],
] as const;
const STROKES = "M0 116h44M62 120h70M150 116h56M226 121h50M296 116h64M20 126h84M126 127h44M196 126h70M300 127h40M14 12h70M30 17h90M150 9h60M300 14h50M286 19h60M0 77h360";
const Engraving = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 360 130" aria-hidden className={join("block w-full bg-[#edf4f0]", className)}>
    {VIEW.map(([fill, d]) => <path key={fill} d={d} fill={fill} />)}
    <path d={STROKES} fill="none" stroke="#5d8a7a" strokeWidth="1.2" />
  </svg>
);

/** La planche des rotatives : la une à gauche, la dernière page à droite, 1024 par 1448 chacune. */
function plate(c: CanvasRenderingContext2D, rows: readonly Row[]) {
  const bars = (x: number, y: number, wide: number, count: number, tone: string) => {
    c.fillStyle = tone;
    for (let i = 0; i < count; i++) c.fillRect(x, y + i * 21, i % 8 === 7 ? wide * 0.55 : wide, 7);
  };
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = "#fcfbf7";
  c.fillRect(0, 0, 1024, 1448);
  c.fillStyle = "#0a2a20";
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.letterSpacing = "0px";
  c.font = `700 58px ${FACE}`;
  c.fillText(PAPER, 512, 74);
  c.fillRect(50, 98, 924, 5);
  c.fillRect(50, 108, 924, 2);
  let y = 118;
  for (const { text, size } of rows) {
    const body = size * 924;
    c.font = `700 ${body}px ${FACE}`;
    c.letterSpacing = `${-body * 0.015}px`;
    y += body * 0.92;
    c.fillText(text, 512 - body * 0.007, y - body * 0.13);
    y += body * (rise(text) - 0.92);
  }
  c.letterSpacing = "0px";
  c.save();
  c.translate(50, y + 30);
  c.scale(924 / 360, 924 / 360);
  c.fillStyle = "#e3efe9";
  c.fillRect(0, 0, 360, 130);
  for (const [fill, d] of VIEW) {
    c.fillStyle = fill;
    c.fill(new Path2D(d));
  }
  c.strokeStyle = "#5d8a7a";
  c.stroke(new Path2D(STROKES));
  c.restore();
  const low = y + 394;
  for (const x of [50, 370, 690]) bars(x, low, 284, Math.max(0, Math.floor((1410 - low) / 21)), "#7d9189");
  // Au dos, des mots croisés : la grille est symétrique, comme il se doit.
  c.fillStyle = "#0d4a36";
  c.fillRect(1024, 0, 1024, 1448);
  for (let i = 0; i < 81; i++) {
    c.fillStyle = [4, 11, 25, 30, 36, 44, 50, 55, 69, 76].includes(i) ? "#07281d" : "#fcfbf7";
    c.fillRect(1074 + (i % 9) * 103, 56 + Math.floor(i / 9) * 103, 99, 99);
  }
  for (const x of [1074, 1394, 1714]) bars(x, 1016, 284, 19, "#9fc0b3");
}

/** La rotative. Un ruban de papier monte, passe un tambour, redescend : chaque rayon cherche le pan qu'il touche en premier. */
const PRESS_ROOM = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uRun, uBlur; uniform sampler2D uPlate;
out vec4 color;
const float PI = 3.14159, R = .6, H = .8, W = 1.35, PAGE = 1.909, LOOP = 2. * H + PI * R;
const vec3 EYE = vec3(-2.7, 1., 3.3), SUN = vec3(-.54, .74, .41);
vec3 trace(vec2 at, mat3 view, float zoom) {
  vec3 d = normalize(view * vec3((at * 2. - uRes) / uRes.y * zoom, 1.)), n = vec3(0.);
  float near = 1e5, s = 0., u = 0., spin = 0.; vec2 hub = vec2(0.); int kind = 0; bool front = true, up = true;
  // Seuls comptent les tambours que ce rayon peut croiser, dans la tranche où tient la machine.
  vec2 high = (vec2(-1.42, 1.42) - EYE.y) / d.y, deep = (vec2(-.92, .92) - EYE.z) / d.z;
  float from = max(0., max(min(high.x, high.y), min(deep.x, deep.y))), to = min(40., min(max(high.x, high.y), max(deep.x, deep.y)));
  if (to < from) return vec3(1.);
  vec2 span = floor((EYE.x + d.x * vec2(from, to)) / (2. * R));
  for (int i = max(-2, int(span.x) - 1); i < min(15, int(span.y) + 2); i++) {
    float x = 2. * R * float(i), start = float(i) * LOOP; bool even = (i & 1) == 0; vec2 c = vec2(x + R, even ? H : -H);
    float t = (x - EYE.x) / d.x; vec3 p = EYE + d * t;
    if (t > 0. && t < near && abs(p.y) < H && abs(p.z) < W * .5) { near = t; kind = 1; n = vec3(-1, 0, 0); s = start + (even ? p.y + H : H - p.y); u = p.z / W + .5; front = up = even; spin = p.y; }
    vec2 o = EYE.xy - c; float a = dot(d.xy, d.xy), b = dot(o, d.xy);
    for (int j = 0; j < 3; j++) {
      float r = j == 0 ? R : j == 1 ? R * .965 : .1, lim = W * .5 + (j == 0 ? 0. : j == 1 ? .07 : .24), h = b * b - a * (dot(o, o) - r * r);
      if (h <= 0.) continue;
      for (float g = -1.; g < 2.; g += 2.) {
        t = (-b + g * sqrt(h)) / a; p = EYE + d * t; vec2 m = p.xy - c;
        if (t <= 0. || t >= near || abs(p.z) > lim || (j == 0 && (even ? m.y < 0. : m.y > 0.))) continue;
        near = t; kind = j == 0 ? 2 : 3; n = vec3(m / r, 0.) * -g; u = p.z / W + .5; s = start + 2. * H + atan(abs(m.y), -m.x) * R; up = even; front = even == (g < 0.);
      }
      t = (lim - EYE.z) / d.z; p = EYE + d * t;
      if (j > 0 && t > 0. && t < near && length(p.xy - c) < r) { near = t; kind = 3 + j; hub = p.xy - c; spin = even ? -uRun : uRun; n = vec3(0, 0, 1); }
    }
  }
  if (kind == 0) return vec3(1.);
  vec3 tone = vec3(.055, .32, .235);
  if (kind < 3) {
    float lod = log2(758. * near * zoom * 2. / uRes.y / max(.3, abs(dot(n, d)))) - .6; vec3 sum = vec3(0.);
    for (int k = 0; k < 5; k++) sum += textureLod(uPlate, vec2((clamp(u, .003, .997) + (front ? 0. : 1.)) * .5, 1. - fract((up ? uRun - s : s - uRun) / PAGE + (float(k) - 2.) * uBlur)), lod).rgb;
    float shade = kind == 2 ? .66 + .4 * max(0., dot(n, SUN)) : up ? .68 + .3 * min(1., (spin + H) / (1.7 * H)) : .6 + .32 * min(1., (H - spin) / (1.7 * H));
    tone = sum / 5. * min(1., shade);
  } else if (kind == 3) {
    float shine = pow(max(0., dot(n, normalize(SUN - d))), 28.);
    tone = tone * (.4 + .8 * max(0., dot(n, SUN))) + shine * .5 + .05 * smoothstep(-.2, -1., n.y);
  } else if (kind == 5) tone = vec3(.84, .89, .86);
  else {
    float far = length(hub) / R, turn = (atan(hub.y, hub.x) - spin / R) / (PI / 3.), hole = smoothstep(.34, .31, abs(fract(turn) - .5)) * smoothstep(.4, .43, far) * smoothstep(.79, .76, far);
    tone = mix(tone * (.95 + .25 * hub.y), vec3(.02, .12, .085), hole);
    tone = mix(tone, vec3(.8, .87, .84), smoothstep(.89, .905, far));
  }
  return mix(tone, vec3(1.), smoothstep(8., 19., near) * .85);
}
void main() {
  vec3 ahead = normalize(vec3(2.4, -.1, 0.) - EYE), side = normalize(cross(ahead, vec3(0, 1, 0)));
  mat3 view = mat3(side, cross(side, ahead), ahead);
  float zoom = min(.36, uRes.y / uRes.x);
  vec3 sum = vec3(0.);
  for (int i = 0; i < 4; i++) sum += trace(gl_FragCoord.xy + vec2(i & 1, i >> 1) * .5 - vec2(.25 + float(i >> 1) * .25, .25), view, zoom);
  color = vec4(sum * .25, 1.);
}`;
function PressRoom({ title, rush, ruler }: { title: string; rush: number; ruler: ((text: string) => number) | null }) {
  const host = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion(host);
  const print = useRef<{ card?: HTMLCanvasElement; texture?: WebGLTexture; key: string }>({ key: "" });
  const motor = useRef({ run: 1.35, speed: 0.14, until: 0, rush: 0 });
  useShader(host, PRESS_ROOM, ({ gl, uniform, time, delta }) => {
    const m = motor.current;
    if (m.rush !== rush) [m.rush, m.until] = [rush, calm ? 0 : time + 1.7];
    m.speed += ((time < m.until ? 9 : 0.14) - m.speed) * (1 - Math.exp(-delta * (time < m.until ? 2.4 : 1.7)));
    m.run += m.speed * delta;
    const { card = document.createElement("canvas"), texture } = print.current;
    const key = `${title}${ruler ? 1 : 0}`;
    if (print.current.key !== key || !gl.isTexture(texture ?? null)) {
      [card.width, card.height] = [2048, 1448];
      const c = card.getContext("2d");
      if (c) plate(c, compose(title, ruler ?? ((text) => text.length * 0.42)));
      const made = gl.isTexture(texture ?? null) ? texture : gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, made ?? null);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, card);
      // Sans ce réglage, les niveaux flous se lisent texel par texel : au loin, les titres scintilleraient.
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      print.current = { card, texture: made, key };
    }
    gl.uniform1f(uniform("uRun"), m.run);
    gl.uniform1f(uniform("uBlur"), Math.min(0.05, m.speed * 0.0045));
  }, 1.5);
  // Entre 1024 et 1300 px, la machine recule vers la gauche : le champ garde sa place, et reste sur du papier blanc.
  return <div ref={host} aria-hidden className="relative h-80 overflow-hidden sm:h-[26rem] lg:absolute lg:inset-y-0 lg:start-[min(0px,58vw_-_47rem)] lg:h-auto lg:w-[84%]" />;
}

// --- Les trois éditions ------------------------------------------------------
const slug = (title: string) => title.toLowerCase().replaceAll("œ", "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const escaped = (title: string) => title.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
interface Issue {
  title: string;
  /** L'heure de parution, connue seulement quand on publie. */
  at: Date | null;
}
function Editions({ issue: { title, at }, ruler }: { issue: Issue; ruler: ((text: string) => number) | null }) {
  const rows = ruler && compose(title, ruler);
  const link = `https://echo.example/${slug(title) || "sans-titre"}`;
  const say = "Ceci est le début de votre article. Il paraît au même instant dans les trois éditions, avec la même virgule au même endroit.";
  const head = "mb-3 flex items-baseline justify-between gap-4 text-[1.125rem]";
  return (
    <div className="mx-auto grid max-w-(--wide) gap-x-8 gap-y-12 lg:grid-cols-[1.55fr_1fr_1.1fr]">
      <article>
        <p className={head}><b>Le site</b><span role="status" className="text-(--soft)">{at && `paru à ${at.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`}</span></p>
        <div className="border-t-4 border-(--ink) pt-3">
          <p className="border-b border-(--line) pb-2 text-center font-(family-name:--display) text-[1.375rem] font-bold">{PAPER}</p>
          <div className="@container mt-3">
            <p className="font-(family-name:--display) text-[2.5rem] leading-[0.92] font-bold">{rows ? rows.map((row, i) => <span key={i} className="block tracking-[-0.015em] whitespace-nowrap" style={{ fontSize: `${row.size * 100}cqw`, paddingBottom: `${(rise(row.text) - 0.92).toFixed(2)}em` }}>{row.text} </span>) : title}</p>
          </div>
          <Engraving className="mt-4" />
          <p className="mt-4 text-[1.125rem] leading-relaxed sm:columns-2 sm:gap-7">{say}</p>
        </div>
      </article>
      <article>
        <p className={head}><b>La lettre</b></p>
        <div className="rounded-[3px] border border-(--line)">
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-b border-(--line) p-4 leading-snug"><dt className="text-(--soft)">De</dt><dd>{PAPER}</dd><dt className="text-(--soft)">Objet</dt><dd className="font-semibold [overflow-wrap:anywhere]">{title}</dd></dl>
          <div className="p-5">
            <p className="text-[1.75rem] leading-[1.1] font-semibold [overflow-wrap:anywhere]">{title}</p>
            <p className="mt-3 leading-relaxed text-(--soft)">{say}</p>
            <Engraving className="mt-5" />
            <span className="mt-5 block rounded-[3px] bg-(--tint) py-3 text-center font-semibold text-(--on-tint)">Lire sur le site</span>
          </div>
        </div>
      </article>
      <article className="min-w-0">
        <p className={head}><b>Le flux</b></p>
        <pre className="rounded-[3px] bg-(--tint) p-5 font-['Commit_Mono',ui-monospace,monospace] text-[0.8125rem] leading-[1.75] whitespace-pre-wrap text-(--on-tint) [overflow-wrap:anywhere]">{`<item>
  <title>${escaped(title)}</title>
  <link>${link}</link>
  <guid isPermaLink="true">${link}</guid>${at ? `\n  <pubDate>${at.toUTCString()}</pubDate>` : ""}
  <description>${say}</description>
</item>`}</pre>
        <p className="mt-4 leading-relaxed text-(--soft)">C’est du RSS 2.0, tel qu’un lecteur de flux l’attend. L’adresse est tirée de votre titre, accents ôtés.</p>
      </article>
    </div>
  );
}
const FOUND = "On a retrouvé la cloche de Saint-Aubin";
function PressDay() {
  const host = useRef<HTMLDivElement>(null);
  const ruler = useRuler();
  const [title, setTitle] = useState("Le pont de Saint-Aubin rouvre enfin");
  const [issue, setIssue] = useState<Issue>({ title: "Le pont de Saint-Aubin rouvre enfin", at: null });
  const [rush, setRush] = useState(0);
  const said = title.trim() || "Sans titre";
  const lines = ruler ? compose(said, ruler).length : 3;
  const publish = (what: string) => {
    setRush((n) => n + 1);
    setIssue({ title: what, at: new Date() });
  };
  const words = FOUND.split(" ");
  useTour(host, [[1500, () => setTitle(words[0] ?? "")], ...words.slice(1).map((_, i) => [240, () => setTitle(words.slice(0, i + 2).join(" "))] as const), [1100, () => publish(FOUND)]], 0.3);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    publish(said);
  };
  return (
    <div id="demo" data-part="demo" className="scroll-mt-4">
      <div ref={host} className="relative border-b border-(--line) lg:h-[max(38vw,34rem)] lg:max-h-[44rem]">
        <PressRoom title={said} rush={rush} ruler={ruler} />
        <div className="relative mx-auto flex h-full max-w-(--wide) items-center px-5 pt-4 pb-10 sm:px-8 lg:pointer-events-none lg:justify-end lg:px-0 lg:py-0">
          <div className="w-full lg:pointer-events-auto lg:w-[25rem] lg:pe-6 xl:pe-0">
            <p className="text-[1.25rem] leading-snug">Vous écrivez un titre et un texte. Gazette compose la une, prépare la lettre, met le flux à jour, et tout paraît ensemble.</p>
            <form onSubmit={submit} className="mt-6">
              <label className="block text-[1.0625rem] font-semibold">
                Votre titre à la une
                <textarea value={title} rows={2} maxLength={70} onChange={(e) => setTitle(e.currentTarget.value.replace(/\n/g, " "))} className={join(RING, "mt-2 block w-full resize-none rounded-(--press) border-2 border-(--ink) bg-(--paper) px-4 py-3 text-[1.1875rem] leading-snug font-normal")} />
              </label>
              <p className="mt-3 flex items-center justify-between gap-4"><Act type="submit" className="min-h-13! px-8! text-[1.0625rem]!">Publier</Act><span aria-live="polite" className="text-(--soft)">Composé sur {lines === 1 ? "une ligne" : `${lines} lignes`}</span></p>
            </form>
          </div>
        </div>
      </div>
      <div className="px-5 pt-12 pb-(--air) sm:px-8 lg:px-12"><Editions issue={issue} ruler={ruler} /></div>
    </div>
  );
}

// --- Le chemin de fer --------------------------------------------------------
/** Les huit pages de la semaine : leur titre, leur nombre de mots, et si l'on part abonné ou non. */
const PAGES = [
  ["La une\u00a0: la cloche est au fond de l’Estey", 420, false],
  ["Qui l’a descendue du clocher\u00a0?", 980, true],
  ["Trois plongeurs racontent", 1150, true],
  ["Le plan de la rivière, coude par coude", 260, false],
  ["Ce que dit le curé, ce que dit le maire", 740, true],
  ["Recette\u00a0: la soupe des jours de crue", 310, false],
  ["Petites annonces", 190, false],
  ["Mots croisés", 90, false],
] as const;
function Flatplan() {
  const [kept, setKept] = useState<readonly boolean[]>(PAGES.map(([, , closed]) => closed));
  const [who, setWho] = useState<"passant" | "abonne">("passant");
  const all = PAGES.reduce((sum, [, words]) => sum + words, 0);
  const open = PAGES.reduce((sum, [, words], i) => sum + (kept[i] ? 0 : words), 0);
  return (
    <Part name="extra" id="chemin" tone="card">
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr] lg:items-end lg:gap-16">
        <Title>Le chemin de fer de la semaine</Title>
        <Lead>C’est ainsi que les journaux appellent le plan de leurs pages. Touchez une page pour la réserver aux abonnés, ou l’ouvrir à tous.</Lead>
      </div>
      <div className="mt-10 flex flex-wrap items-center justify-between gap-5">
        <Choice label="Qui lit&nbsp;?" options={[["passant", "Vu par un passant"], ["abonne", "Vu par un abonné"]]} value={who} onChange={setWho} />
        <p aria-live="polite" className="text-[1.125rem]"><b>{(who === "abonne" ? all : open).toLocaleString("fr-FR")} mots à lire</b> sur {all.toLocaleString("fr-FR")}</p>
      </div>
      <ol className="mt-8 grid grid-cols-2 gap-y-6 sm:grid-cols-4 xl:grid-cols-8">
        {PAGES.map(([title, words], i) => {
          const closed = kept[i] ?? false;
          return (
            // Une page paire et l'impaire qui suit se touchent : ce sont deux pages en regard, de même taille.
            <li key={title} className={i % 2 ? "ps-2" : "pe-2"}>
              <button type="button" aria-pressed={closed} aria-label={`Page ${i + 1}, «\u00a0${title}\u00a0», ${closed ? "réservée aux abonnés" : "ouverte à tous"}`} onClick={() => setKept(kept.map((one, k) => (k === i ? !one : one)))} className={join(RING, "group relative block aspect-[1/1.414] w-full cursor-pointer overflow-hidden border border-(--line) bg-(--paper) p-3 text-start transition-[translate] duration-200 hover:-translate-y-1 motion-reduce:transition-none")}>
                <span className="block font-(family-name:--display) text-[clamp(1rem,1.35vw,1.25rem)] leading-[1.15] font-bold">{title}</span>
                <span aria-hidden className="mt-3 block h-full bg-[repeating-linear-gradient(var(--line)_0_2px,transparent_2px_7px)]" />
                <span aria-hidden className={join("absolute inset-x-0 bottom-0 flex h-[52%] items-end bg-(--tint) p-3 text-[0.9375rem] leading-tight font-semibold text-(--on-tint) transition-[translate] duration-400 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none", closed && who === "passant" ? "" : "translate-y-full")}>La suite est pour les abonnés</span>
              </button>
              <p className="mt-2 flex items-center gap-1.5 px-1.5 text-[0.9375rem]">{closed ? <><Glyph name="minus" />Abonnés</> : <><Glyph name="check" />Pour tous</>}<span className="ms-auto text-(--soft) tabular-nums">{words}</span></p>
            </li>
          );
        })}
      </ol>
    </Part>
  );
}

const LINKS = [["La presse", "#demo"], ["Le chemin de fer", "#chemin"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]] as const;
/** Le titre de la page est composé comme les autres : ses corps ont été mesurés une fois, il ne bouge pas au chargement. */
const HEAD = "block whitespace-nowrap max-md:contents";
const BIT = "max-md:block max-md:whitespace-nowrap";

export function GazettePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-(--tint)"><path d="M3 3h18v18H3zM6 6v4h12V6zM6 12.5v1.5h5v-1.5zM6 16v1.5h5V16zM13 12.5V18h5v-5.5z" fillRule="evenodd" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavSplit name="Gazette" mark={mark} links={LINKS} act={["Fonder la mienne", "#debut"]} />
      <main>
        <section data-part="hero">
          <div className="px-5 sm:px-8 lg:px-12">
            <div className="mx-auto max-w-(--wide)">
              <p className="flex justify-between gap-6 border-y border-(--ink) py-2 text-[1rem]"><span>Site, lettre et flux d’un seul geste</span><span className="max-md:hidden">Aucune part prise sur vos abonnés</span><span className="max-sm:hidden">Numéro 1 quand vous voulez</span></p>
              <div className="@container pt-9 pb-2">
                <h1 className="font-(family-name:--display) leading-[0.9] font-bold tracking-[-0.015em] max-md:leading-[1.05]">
                  <span className={join(HEAD, "text-[14.92cqw]")}><span className={join(BIT, "max-md:text-[32.8cqw]")}>Écrivez </span><span className={join(BIT, "max-md:text-[29.1cqw]")}>une fois, </span></span>
                  <span className={join(HEAD, "text-[14.18cqw]")}><span className={join(BIT, "max-md:text-[26.6cqw]")}>paraissez </span><span className={join(BIT, "max-md:text-[32.6cqw]")}>partout</span></span>
                </h1>
              </div>
              <p className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-9 pb-6 lg:pt-12 lg:pb-5"><Go href="#debut" className="min-h-13! px-7! text-[1.0625rem]!">Fonder ma gazette</Go><Go kind="bare" href="#chemin" className="text-[1.0625rem]!">Voir le chemin de fer</Go></p>
            </div>
          </div>
        </section>
        <PressDay />
        <ProofLedger
          title="Trois cents mots ou trois mille, elles paraissent"
          heads={["La publication", "Ce qu’elle raconte", "Elle paraît"]}
          rows={[
            ["Le Fil de l’eau", "Les crues, les barques et les disputes d’un canal", "le lundi, depuis 84 numéros"],
            ["Contre-plongée", "Un seul film par semaine, mais vu deux fois", "le jeudi soir"],
            ["La Dépêche du troisième", "La vie d’un immeuble, étage par étage", "à chaque panne d’ascenseur"],
            ["Grand Large", "Des nouvelles de marins, dictées par radio", "selon le vent"],
            ["Petit traité d’ennui", "Un essai court, jamais pressé", "tous les deux mois"],
          ]}
          note="Publications inventées pour l’exemple. On aurait bien lu la troisième."
        />
        <Flatplan />
        <Columns
          title="Pendant que vous écrivez, l’imprimerie s’occupe du reste"
          items={[
            { title: "Le corps s’ajuste", text: "Un titre de trois mots ou de quinze\u00a0: chaque ligne prend toute la largeur, sur un grand écran comme sur un téléphone." },
            { title: "Les corrections paraissent aussi", text: "Une coquille réparée l’est partout à la fois. La lettre déjà partie renvoie vers la bonne version." },
            { title: "Vos abonnés sont à vous", text: "Leur adresse, leur date d’arrivée, leur formule. La liste s’emporte en un fichier, le jour où vous voulez." },
            { title: "L’argent va droit à vous", text: "Les abonnements payants arrivent sur votre compte bancaire. Nous vendons une presse, pas un péage." },
            { title: "On relit à plusieurs", text: "Une remarque s’accroche à une phrase, et disparaît quand la phrase change. Rien ne part sans votre bon à tirer." },
            { title: "Les archives restent", text: "Chaque numéro garde son adresse. Le tout s’exporte en Markdown, images comprises." },
          ]}
        />
        <PlanTable
          tone="card"
          title="Le prix de la presse, pas du papier"
          lead="Vous payez selon le nombre de lecteurs inscrits. Jamais selon ce qu’ils vous donnent."
          heads={[{ name: "Feuille", price: "9\u00a0€" }, { name: "Hebdo", price: "29\u00a0€" }, { name: "Quotidien", price: "89\u00a0€" }]}
          rows={[
            { label: "Lecteurs inscrits", cells: ["1\u00a0000", "10\u00a0000", "100\u00a0000"] },
            { label: "Site, lettre et flux", cells: [true, true, true] },
            { label: "Votre nom de domaine", cells: [true, true, true] },
            { label: "Abonnements payants", cells: [false, true, true] },
            { label: "Notre part sur ces abonnements", cells: ["Aucune", "Aucune", "Aucune"] },
            { label: "Plumes dans la rédaction", cells: ["1", "5", "Sans limite"] },
          ]}
          act="Fonder ma gazette"
          note="Prix par mois, imaginaires comme la maison. Au-delà de 100&nbsp;000 lecteurs, vous avez sans doute déjà une imprimerie."
        />
        <FaqOpen
          title="Courrier des lecteurs"
          items={[
            ["J’écris déjà ailleurs. Mes textes suivent\u00a0?", "Oui, avec leurs dates, leurs images et leurs adresses. Les anciens liens mènent aux nouveaux."],
            ["Faut-il savoir mettre en page\u00a0?", "Non. Vous écrivez un titre et un texte. La page se compose, et vous gardez le droit de ne pas être d’accord."],
            ["Puis-je n’envoyer que la lettre, sans site\u00a0?", "Oui. Chaque édition a son interrupteur, et un article peut n’en prendre qu’une."],
            ["Que devient ma liste si je pars\u00a0?", "Elle part avec vous, dans un fichier que n’importe quel tableur ouvre. Le vôtre, pas une copie abrégée."],
          ]}
        />
        <EndField title="Comment s’appelle-t-elle&nbsp;?" lead="Le nom d’abord. Le numéro 1 vient tout de suite après." label="Le nom de votre gazette" hint="L’Écho de la rue" act="Composer ma première une" done={(name) => `«\u00a0${name}\u00a0», c’est noté ici et nulle part ailleurs\u00a0: l’imprimerie est imaginaire.`} />
      </main>
      <FootColophon name="Gazette" mark={mark} links={LINKS.slice(1)} note="Gazette est imaginaire, comme ses publications, ses tarifs et la cloche de Saint-Aubin. La composition du titre, l’adresse et le flux sont calculés à partir de ce que vous écrivez. Composé en Libre Caslon Condensed et en Newsreader&nbsp;; aucun papier n’a tourné." />
    </div>
  );
}
