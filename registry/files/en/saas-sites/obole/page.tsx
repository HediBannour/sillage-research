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
const euros = (cents: number) => `€${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
/** What Obole keeps: 4.5% plus twenty-five cents, rounded to the cent. */
const kept = (cents: number) => Math.round(cents * 0.045) + 25;

interface Offer {
  name: string;
  price: number;
  every: string;
  perks: string[];
}
/** What goes in the file, and what the person paying reads. */
const EVERY: readonly (readonly [string, string])[] = [["monthly", "per month"], ["yearly", "per year"], ["never", "one time only"]];
const SOURCE = `name: "Supporter key",
price: 12,
renews: "monthly",
perks: ["signed binaries", "answers within 48 h"],`;
/** Reads the four lines, one at a time. At the first one that doesn't hold up, it says which and why. */
function read(source: string): { offer: Offer } | { wrong: string } {
  const got: Partial<Offer> = {};
  for (const [i, raw] of source.split("\n").entries()) {
    const line = raw.trim().replace(/,$/, "");
    if (!line) continue;
    const [, key = "", value = ""] = /^(\w+)\s*:\s*(.*)$/.exec(line) ?? [];
    const quoted = /^"([^"]+)"$/.exec(value)?.[1];
    const say = (why: string) => ({ wrong: `Line ${i + 1}: ${why}` });
    if (key === "name") {
      if (!quoted) return say("a name goes in straight quotes.");
      got.name = quoted;
    } else if (key === "price") {
      const price = Number(value || "?");
      if (!(price >= 1 && price <= 5000)) return say("a price is a number between 1 and 5000, such as 12 or 12.5.");
      got.price = Math.round(price * 100);
    } else if (key === "renews") {
      if (!EVERY.some(([word]) => word === quoted)) return say("“monthly”, “yearly” or “never”, in straight quotes.");
      got.every = quoted;
    } else if (key === "perks") {
      if (!/^\[.*\]$/.test(value)) return say("a list opens and closes with a bracket.");
      got.perks = [...value.matchAll(/"([^"]+)"/g)].map((found) => found[1] ?? "");
    } else return say(`“${key || line}” does not exist. The four are name, price, renews and perks.`);
  }
  const { name, price, every, perks } = got;
  return name && price && every && perks ? { offer: { name, price, every, perks } } : { wrong: "One of the four lines is missing." };
}

/** The die for the coin, in gray: white will stand out in relief. The face on the left, the reverse on the right. */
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
  around("WHAT YOU KEEP", 256, 0.152);
  around("A SIXTH OF A DRACHMA", 768, 0.146);
  const value = (net / 100).toLocaleString("en-US", { minimumFractionDigits: net % 100 ? 2 : 0 });
  c.font = `800 ${Math.min(150, 560 / value.length)}px 'Chivo Mono Variable', monospace`;
  c.fillText(value, 256, 262);
  c.font = "700 40px 'Chivo Mono Variable', monospace";
  c.fillText("euros", 256, 356);
  // An owl, as on the reverse of Athenian obols.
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
// A hatch: the darker the spot, the thicker the line, and it vanishes in full light.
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
      // The edge: its ridges were there to show whether anyone had filed the rim.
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

/** `children`: the headline. The demo wraps it, so that a single element holds the whole first screen. */
function Till({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const press = useRef<{ card?: HTMLCanvasElement; texture?: WebGLTexture; key: string }>({ key: "" });
  const pose = useRef({ turn: 0.28, since: 99, seen: 0 });
  const [source, setSource] = useState(SOURCE);
  const [offer, setOffer] = useState<Offer>({ name: "Supporter key", price: 1200, every: "monthly", perks: ["signed binaries", "answers within 48 hours"] });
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
      // The relief is read in the blurred levels: they have to blend into one another, not be picked texel by texel.
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      press.current = { card, texture: made, key };
    }
    const p = pose.current;
    if (p.seen !== paid.length) Object.assign(p, { seen: paid.length, since: calm ? 99 : 0 });
    const t = (p.since += delta);
    // It slows down face-on, long enough to be read. Once paid, it jumps and drops into the slot, and the next one comes down.
    p.turn += delta * (0.5 + 11 * Math.exp(-((t - 0.55) ** 2) * 7));
    const high = t < 0.3 ? Math.sin((t / 0.3) * Math.PI) * 0.12 : t < 1 ? -5.2 * (t - 0.3) ** 2 : t < 2 ? 2.4 * (2 - t) ** 3 : 0;
    gl.uniform3f(uniform("uPose"), p.turn - 0.44 * Math.sin(2 * p.turn), high, 0.16);
  }, 2);
  const pay = () => setPaid((all) => [...all, offer.price]);
  const mine = paid.reduce((sum, cents) => sum + cents - kept(cents), 0);
  useTour(host, [
    [2400, pay],
    [2600, () => line(1, "price: 2,")],
    [260, () => line(1, "price: 25,")],
    [1500, pay],
    [2600, () => line(1, "price: 240,")],
    [500, () => line(2, "renews: \"yearly\",")],
  ], 0.3);
  return (
    <div ref={host} data-part="demo" id="demo" className="mx-auto grid max-w-(--wide) scroll-mt-6 items-start gap-x-16 lg:grid-cols-[1.25fr_1fr]">
      {children}
      <div className="mt-9 max-lg:row-start-2 lg:col-start-1">
        <div className="overflow-hidden rounded-(--round) border-2 border-(--ink)">
          <p className="flex flex-wrap justify-between gap-x-4 border-b-2 border-(--ink) px-4 py-2 text-[0.9375rem]"><span className="font-semibold">obole.config.ts</span><span className="text-(--soft)">Four lines, yours to change</span></p>
          <div className={join(CODE, "overflow-x-auto py-4 text-[1rem] leading-[1.75] [scrollbar-width:thin]")}>
            <p className="px-4 whitespace-pre text-(--soft)">{"export default offer({"}</p>
            <textarea value={source} rows={4} spellCheck={false} aria-label="The four lines of the offer" aria-invalid={wrong !== ""} onChange={(e) => write(e.currentTarget.value)} wrap="off" className={join(RING, "block min-h-32 w-full resize-none overflow-x-auto bg-(--card) px-4 ps-8 py-2 -outline-offset-3! max-sm:[field-sizing:content] max-sm:whitespace-pre-wrap")} />
            <p className="px-4 whitespace-pre text-(--soft)">{"})"}</p>
          </div>
          <p role="status" className={join("border-t-2 border-(--ink) px-4 py-2.5 text-[0.9375rem] leading-snug", wrong && "bg-(--ink) text-(--paper)")}>{wrong ? `${wrong} The page keeps the last version that worked.` : "The checkout page is up to date."}</p>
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
          <p className="mt-4 flex flex-wrap justify-between gap-x-4 border-y border-[#4a4a48] py-3 text-[0.9375rem] tabular-nums"><span>Test card</span><span className="text-[#b9b9b6]">0000 0000 0000 0000</span></p>
          <Act onClick={pay} className="mt-5 w-full bg-(--paper)! text-(--ink)!">Pay {euros(offer.price)}</Act>
          <p aria-live="polite" className="mt-4 text-[0.9375rem] leading-snug text-[#b9b9b6]">{paid.length === 0 ? `Out of ${euros(offer.price)}, Obole keeps ${euros(kept(offer.price))}. The rest is engraved on the coin.` : `${paid.length === 1 ? "One payment" : `${paid.length} payments`}, ${euros(mine)} for you. Nothing was charged.`}</p>
        </div>
      </div>
    </div>
  );
}

/** The coin laid flat. The missing part has exactly the angle of the fees. */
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
      <svg viewBox="14 0 400 380" role="img" aria-label={`A ${euros(price * 100)} coin. ${(share * 100).toFixed(1)}% of it is missing.`} className="w-full fill-none stroke-(--ink)">
        <defs><pattern id="obole-tailles" width="8" height="7" patternUnits="userSpaceOnUse"><path d="M0 3.5h8" strokeWidth="2.6" className="stroke-(--ink)" /></pattern></defs>
        {([[body, 0], [slice, 26]] as const).map(([d, off], i) => (
          <g key={i} transform={`translate(${Math.sin(tilt) * off} ${-Math.cos(tilt) * off})`}>
            <path d={d} fill={i ? "var(--ink)" : "url(#obole-tailles)"} strokeWidth="4" strokeLinejoin="round" />
            {teeth.filter((angle) => (Math.abs(((angle - tilt + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < half) === (i === 1)).map((angle) => <path key={angle} d={`M${at(angle, 166)}L${at(angle, 176)}`} strokeWidth="4" />)}
          </g>
        ))}
        <circle cx="200" cy="200" r="74" fill="var(--paper)" strokeWidth="4" />
        <text x="200" y="216" textAnchor="middle" className="fill-(--ink) stroke-none font-(family-name:--display) text-[42px] font-(--title-weight) tracking-(--title-track)">{Math.round((1 - share) * 100)}%</text>
      </svg>
      <div>
        <Dial label="Price paid" shown={`€${price}`} value={price} min={1} max={120} onChange={setPrice} />
        <dl className="mt-2 border-t border-(--line)">
          {[["Obole keeps", euros(kept(price * 100))], ["You keep", euros(price * 100 - kept(price * 100))]].map(([what, much]) => <div key={what} className="flex justify-between border-b border-(--line) py-3"><dt className="text-(--soft)">{what}</dt><dd className="font-semibold tabular-nums">{much}</dd></div>)}
        </dl>
        <p className="mt-4 text-(--soft)">{price < 15 ? "The fixed 25 cents weigh heavily on small prices. Better to say so up front." : price < 40 ? "Past a few euros, you stop noticing the fixed part." : "Here, only the 4.5% is left, or close to it."}</p>
      </div>
    </div>
  );
}

export function ObolePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-(--ink)"><path d="M12 1a11 11 0 100 22 11 11 0 000-22zm0 4.5a6.5 6.5 0 110 13 6.5 6.5 0 010-13zm0 3a3.5 3.5 0 100 7 3.5 3.5 0 000-7z" fillRule="evenodd" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Obole" mark={mark} links={[["Try it", "#demo"], ["What to sell", "#fonctions"], ["The fees", "#tarifs"], ["Questions", "#questions"]]} act={["Connect a repo", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-10 pb-(--air) sm:px-8 lg:px-12 lg:pt-12">
          <Till>
            <div className="lg:col-start-1 lg:row-start-1">
              <h1 className="font-(family-name:--display) text-[clamp(2.75rem,5.9vw,5.25rem)] leading-[0.95] font-(--title-weight) tracking-[-0.085em]">Your code is free, your rent isn’t</h1>
              <Lead className="mt-6">Obole sells what surrounds open source software: support, access, answers. The price is written in the repo, the checkout page follows.</Lead>
              <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Connect a repo</Go><Go kind="bare" href="#fonctions">What can you sell?</Go></p>
            </div>
          </Till>
        </section>
        <Part name="extra" tone="card" inner="grid items-center gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-16">
          <div>
            <Title>People used to file the edges off coins</Title>
            <Lead className="mt-6">A little silver stayed in the money changer’s pocket, and nobody saw a thing. Mints ended up ridging the edge so that it showed. Our fees show the same way: the missing part is cut at their exact angle.</Lead>
          </div>
          <Clipped />
        </Part>
        <Spec
          title="What you can sell without closing anything"
          lead="The license stays put. People pay for time, comfort or peace of mind."
          items={[
            { title: "A supporter key", text: "Nothing more than the free version, except a name in the supporters file and a thank-you at startup." },
            { title: "Hosted access", text: "The same software, kept running by you. Obole opens the door on payment and closes it at the end." },
            { title: "Answers", text: "A separate queue, a deadline in writing. Everyone else’s questions stay public, and yours can too, if you prefer." },
            { title: "Ready-made binaries", text: "Signed, one per system. If you like compiling, compile. If you’re in a hurry, pay." },
            { title: "A proper invoice", text: "A quote, a purchase order number, thirty days: what a purchasing department needs to say yes." },
          ]}
        />
        <ProofLedger
          tone="tint"
          title="You can’t pay rent in stars"
          heads={["Project", "What it sells", "What that pays for"]}
          rows={[
            ["Weaver", "Signed binaries, €9 per month", "A part-time job, Thursdays and Fridays"],
            ["Little Cron", "A hosted version", "The server, and a round for the others"],
            ["Calamus", "Answers within 48 hours", "Two salaries"],
            ["Ogive", "A proper invoice", "A year without contract work"],
          ]}
          note="Sample projects: none of them exist."
        />
        <PlanSingle title="What Obole keeps" price="4.5%" per="and 25 cents per payment" lead="No subscription, no tiers. A month without sales costs nothing, a good year doesn’t change the rate." points={["Tax added, filed and remitted", "A payout every week, or whenever you ask", "License keys, and a way to check them"]} act="Connect a repo" />
        <FaqLines
          tone="card"
          title="Before you set down the hat"
          items={[
            ["Do I have to change my license?", "No. MIT, GPL or BSD, Obole sells alongside the code, never the code itself."],
            ["If I change the price, what do existing customers pay?", "The price they agreed to. Every published version keeps its subscribers, until you offer them something better."],
            ["What if someone copies my project?", "They’re allowed to, that’s the whole idea. They won’t have your answers or your signature."],
            ["Why a file rather than a dashboard?", "Because a price gets reviewed, discussed and rolled back like everything else: in a pull request."],
          ]}
        />
        <EndPoster title="Pass the hat" act={["Connect a repo", "#haut"]} />
      </main>
      <FootLine name="Obole" mark={mark} links={[["Try it", "#demo"], ["What to sell", "#fonctions"], ["The fees", "#tarifs"]]} note="Demo page. Obole, its projects and its rate are imaginary, no payment takes place and the card is fake. The obol of Athens really was worth a sixth of a drachma, and it did carry an owl on the reverse." />
    </div>
  );
}

const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * True if the system asks for less motion, or if the element lives under a
 * `data-motion="reduce"` container. Updates if either one changes.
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

/** What a site sets in one place: its colors, its typefaces, the shape of its corners and its titles. */
interface Look {
  /** The background, and the surface laid on it. */
  paper: string;
  card: string;
  /** The text, the secondary text, the hairlines. */
  ink: string;
  soft: string;
  line: string;
  /** The accent, and the text laid on it. */
  tint: string;
  onTint: string;
  /** Typeface of the titles, then of the text. */
  display: string;
  text: string;
  dark?: boolean;
  /** Corners of surfaces and buttons, in pixels. */
  round?: number;
  press?: number;
  /** Titles: weight, letter-spacing in em, line height, largest size in rem. */
  weight?: number;
  track?: number;
  lead?: number;
  size?: number;
  /** Content width and breathing room of the sections, in rem. */
  wide?: number;
  air?: number;
}

/** The luminance of an #rrggbb color, then the contrast between two: the formula of the WCAG standard. */
const lit = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(lit(a), lit(b)) + 0.05) / (Math.min(lit(a), lit(b)) + 0.05);
/** How much of the text color goes into the surface of a colored section. */
const SURFACE = 9;
/** `part` % of `a` into `b`, the way `color-mix(in srgb, …)` does it. */
const blend = (a: string, part: number, b: string) =>
  `#${[1, 3, 5].map((at) => Math.round((Number.parseInt(a.slice(at, at + 2), 16) * part + Number.parseInt(b.slice(at, at + 2), 16) * (100 - part)) / 100).toString(16).padStart(2, "0")).join("")}`;
/** The second text of a colored section: as soft as possible, yet readable even on its surfaces. Some pairs leave it almost no room. */
const softest = (ink: string, paper: string) => [80, 86, 92].map((part) => blend(ink, part, paper)).find((shade) => contrast(shade, blend(ink, SURFACE, paper)) >= 4.5) ?? ink;

/** The settings become CSS variables: the bricks have no color of their own. */
function dressed(look: Look): CSSProperties {
  // In an ink section, an accent too close to the ink would get lost: the background color replaces it.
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

/** A section can wear other colors than the page: the surface, the text turned background, or the accent. */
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
/** The page's colors keep a second name: a variable cannot be defined by itself. */
const SOURCES = { "--page-paper": "var(--paper)", "--page-ink": "var(--ink)", "--page-card": "var(--card)", "--page-tint": "var(--tint)", "--page-on-tint": "var(--on-tint)" } as CSSProperties;
const TONES: Record<Tone, CSSProperties | undefined> = {
  paper: undefined,
  card: { background: "var(--card)" },
  ink: { ...swap("--page-ink", "--page-paper", "--page-ink-soft", "--page-lamp", "--page-on-lamp"), background: "var(--paper)", color: "var(--ink)" },
  tint: { ...swap("--page-tint", "--page-on-tint", "--page-tint-soft", "--page-on-tint", "--page-tint"), background: "var(--paper)", color: "var(--ink)" },
};

/** The keyboard outline, the same everywhere: the text color. Without “outline-none”: it would turn this one off too. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

let holds = 0;
let before = { overflow: "", gutter: "" };

function hold() {
  holds++;
  if (holds > 1) return;
  const { style, clientWidth } = document.documentElement;
  before = { overflow: style.overflow, gutter: style.scrollbarGutter };
  // The scrollbar goes away, its place stays taken: nothing shifts.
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

/** Holds the page behind a dialog: it no longer scrolls as long as one of them is open. */
function usePageHold(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    hold();
    return release;
  }, [active]);
}

/** A section. Its name serves the sheet, which links to it, and the checks, which look for it. */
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
/** The text under a title: a reading width, the secondary color. */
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
/** A link that looks like a button. */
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
/** A line icon, the size of the text. Always decorative: the word is next to it. */
function Glyph({ name, className }: { name: keyof typeof DRAWN; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.25em] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={DRAWN[name]} />
    </svg>
  );
}

/** A continuous setting: its name, its readable value, and a slider the keyboard moves too. */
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

/** A small sign drawn from a name: two different names do not share one, and the same name keeps its own. */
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

/** A word, and the place on the page it leads to. */
type Way = readonly [string, string];
interface NavProps {
  name: string;
  /** The sign before the name. */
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

/** While open, a menu holds the page: it no longer scrolls behind it, and Tab goes around it. Following a link, pressing Escape or tapping outside closes it. */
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
    // A wider window swaps the menu for its links: once hidden, it must not hold anything back.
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

/** On a phone, the links tuck behind a button that the browser can open by itself. Held sideways, the screen is shorter than the list: the list scrolls. */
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

/* The bars share the sections' margin: the name lines up with the titles, at any width. */

/** The best-known bar: the name, the links, the action. It stays at the top. */
function NavBar({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper)">
      <nav aria-label="Main" className="relative mx-auto flex h-16 max-w-[calc(var(--wide)+6rem)] items-center gap-8 px-5 sm:px-8 lg:px-12">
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

/** The title takes the full width: the page ends louder than it began. */
function EndPoster({ title, act, tone, art }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <h2 className={join(HUGE, "text-[clamp(3rem,12.5vw,11rem)] leading-[0.92]")}>{title}</h2>
      <Go href={act[1]} className="mt-10 min-h-14! px-8! text-[1.125rem]!">{act[0]}</Go>
      {art}
    </Part>
  );
}

// --- Footers ----------------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** What is not true on this page. Always said. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** A single line. */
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

/** A question, and its answer. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

/** One question per row, the answer beside it: the honesty table. */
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
  /** What shows it: a real piece of the product, drawn by the site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** A spec sheet: the name on the left, what it does on the right. Nothing to illustrate, everything to read. */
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

/** A single price, said big. Nothing to compare. */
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
 * canvas-surface: the life cycle of a decorative canvas, in 2D or in WebGL2.
 *
 * - devicePixelRatio capped at 2;
 * - resolution lowered, down to half, if the machine stays under 24 frames per second, and restored if that changed nothing;
 * - no frame computed outside the viewport or in a hidden tab;
 * - drawn on demand: the scene only goes on if `draw` returns true;
 * - a lone picture is drawn twice: WebKit would otherwise show the previous one;
 * - resized frame: redrawn within the same frame, without flicker;
 * - colors read from the CSS tokens, whatever their format, and read again when the theme changes;
 * - shader compiled off the main thread, when the browser can do it: the page does not freeze on opening;
 * - WebGL context lost (sleep, driver restarted): the scene rebuilds itself as soon as it comes back;
 * - `destroy()` gives everything back to the browser, WebGL context included.
 */

type Rgba = [number, number, number, number];

interface Frame {
  /** Size of the buffer, in physical pixels. */
  width: number;
  height: number;
  /** What `bleed` adds at the bottom, included in `height`. */
  below: number;
  dpr: number;
  /** Seconds of actual rendering: the clock stops when the scene is paused. */
  time: number;
  delta: number;
  /** Colors requested in `colors`, in the same order, components from 0 to 1. */
  colors: Rgba[];
}

interface GlFrame extends Frame {
  gl: WebGL2RenderingContext;
  uniform: (name: string) => WebGLUniformLocation | null;
}

interface Surface {
  /** Requests a frame. No effect outside the viewport: it will be computed on return. */
  invalidate: () => void;
  destroy: () => void;
}

interface LoopOptions {
  /** Maximum density of the scene. 2 by default; less for a heavy shader whose shapes are soft. */
  maxDpr?: number;
  /** Lowest density: a shader has no antialiasing, it gets smoother by drawing finer than the screen. 1 by default. */
  minDpr?: number;
  /** Frames per second below which the resolution drops. 24 by default. */
  floor?: number;
  /** CSS variables to read, four at most, by name. */
  colors?: string[];
  /** CSS length drawn in addition below the host. None by default. */
  bleed?: string;
  /** Returns true to request the next frame. */
  draw: (frame: Frame) => boolean;
}

interface GlSurfaceOptions {
  fragment: string;
  maxDpr?: number;
  minDpr?: number;
  /** Frames per second below which the resolution drops. 24 by default. */
  floor?: number;
  colors?: string[];
  /** CSS length drawn in addition below the host. None by default. */
  bleed?: string;
  /** Creates the scene's own resources. Called again if the context comes back after a loss. The function returned frees them. */
  setup?: (gl: WebGL2RenderingContext) => (() => void) | undefined;
  /** Sets the uniforms. Returns true to request the next frame. */
  draw: (frame: GlFrame) => boolean;
  /** `true` at the first frame drawn: the fallback can leave, the canvas has taken its place. `false` if the browser takes the context back, or refuses the shader. */
  onLive?: (live: boolean) => void;
}

const MAX_DPR = 2;
/** Below this pace, the machine struggles. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Properties that accept a color without any visible effect on a canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/** Converts "rgb(1 2 3)", "rgba(1, 2, 3, .5)" or "color(srgb .1 .2 .3)" into 0-1 components. */
function parseColor(value: string): Rgba {
  const numbers = (value.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const scale = value.startsWith("color(") ? 1 : 255;
  // A color more vivid than the screen can show goes beyond 0 or 1.
  const part = (i: number) => Math.max(0, Math.min(1, (numbers[i] ?? 0) / scale));
  return [part(0), part(1), part(2), numbers[3] ?? 1];
}

/** What changes colors without a transition: a theme set on the page while transitions are off, or the system's. */
const readers = new Set<() => void>();
let unwatch: (() => void) | undefined;

/** A single watcher for the whole page, however many scenes there are. */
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
 * The canvas is created here, and not by React: a WebGL context given back to the browser
 * cannot be taken again on the same canvas (StrictMode mounts twice).
 */
function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  return canvas;
}

/** Keeps a canvas already created alive: size, pauses and pace. `mountCanvas2d` and `mountGlSurface` use it, and so can a 3D engine. */
function startLoop(host: HTMLElement, canvas: HTMLCanvasElement, options: LoopOptions): Surface {
  const tokens = (options.colors ?? []).slice(0, COLOR_SLOTS.length);
  const slots = COLOR_SLOTS.slice(0, tokens.length);
  // Mixing a color with itself returns it in sRGB, even when written in oklch: that is all the canvas can read.
  tokens.forEach((token, i) => canvas.style.setProperty(slots[i] ?? "", `color-mix(in srgb, var(${token}), var(${token}))`));
  // A tiny transition turns any theme change into an event.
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
  /** Duration beyond which a frame is slow, average duration of the latest ones, and the one before the first drop. */
  let limit = 1000 / (options.floor ?? FLOOR);
  let pace = 0;
  let before = 0;

  /** Actual density of the buffer: that of the screen, capped, then lowered if the machine cannot keep up. */
  const density = () => Math.min(Math.max(window.devicePixelRatio || 1, options.minDpr ?? 1), options.maxDpr ?? MAX_DPR, MAX_DPR) * quality;
  const fit = () => {
    const width = Math.round(size.width * density());
    const height = Math.round(size.height * density());
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  /** An isolated stutter does not count: it takes a slowness that lasts, more than a second. */
  const spare = (interval: number) => {
    pace += (interval - pace) * 0.1;
    slow = interval > limit ? slow + 1 : Math.max(0, slow - 2);
    if (slow < SLOW_COUNT) return;
    slow = 0;
    if (quality > MIN_QUALITY) {
      before ||= pace;
      quality = Math.max(MIN_QUALITY, quality - 0.25);
    } else {
      // Nothing gained: the screen runs at its own pace, or the slowness comes from elsewhere. Better to keep a sharp picture.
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
    // After a pause, the delta is capped: the scene resumes, it does not jump.
    const delta = last === 0 ? 1 / 60 : Math.max(0, Math.min((now - last) / 1000, 0.05));
    const alone = last === 0 && !repeat;
    if (last !== 0) spare(now - last);
    last = now;
    time += delta;
    wanted = options.draw({ width: canvas.width, height: canvas.height, below: Math.round(below * density()), dpr: density(), time, delta, colors });
    // Seen in WebKit: after a lone drawing, the screen keeps the previous picture until the next one.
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

  /** The observer answers one frame too late for the first one: look for ourselves. */
  const onScreen = () => {
    const box = host.getBoundingClientRect();
    return box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };
  const resize = new ResizeObserver((entries) => {
    // The canvas measures itself: it also covers the host's padding, and what `bleed` adds.
    const own = entries.find((entry) => entry.target === canvas)?.contentRect;
    if (own) size = { width: own.width, height: own.height };
    const sunk = below;
    below = options.bleed ? canvas.offsetHeight - host.clientHeight : 0;
    if (!fit() && below === sunk) return;
    if (!known) visible = onScreen();
    // Changing the size of a canvas erases it. Draw again right away: waiting for the next frame would make it flicker.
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
  // When the browser bar takes its place, the host gets shorter and `bleed` grows by the same amount: the canvas keeps its size, the scene does not.
  if (options.bleed) resize.observe(host);
  intersection.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("transitionend", onTheme);
  // In 2D, the browser gives the canvas back on its own, but empty.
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

/** Starts the compilation, without asking whether it worked: the answer would mean waiting. */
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
    gl.deleteShader(shader); // freed with the program
  }
  gl.linkProgram(program);
  return program;
}

/**
 * Mounts a full-frame fragment shader in `host`, which must be positioned.
 * Returns null if WebGL2 is unavailable: the caller keeps its static fallback.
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
    // Context lost on the way: `webglcontextrestored` will start everything over.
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
    // An extension dies with its context: ask for it again at every build.
    aside = gl.getExtension("KHR_parallel_shader_compile");
    program = link(gl, options.fragment);
    settle();
  };
  const onLost = (event: Event) => {
    // Without this, the browser never gives the context back.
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

/** The part to see before starting. Taller than the screen, a frame never fits enough of itself: covering half of it is enough. */
const enough = (el: Element, part: number) => Math.min(part, (window.innerHeight * 0.5) / Math.max(1, el.getBoundingClientRect().height));

/** A wait in milliseconds, then what happens. */
type Beat = readonly [number, () => void];
/** Touching one, even next to the frame, means taking over. */
const CONTROLS = ":is(button,input,select,textarea,label,summary)";
/**
 * A demo plays by itself once, when it reaches the screen. It stops at the person's first gesture, inside its
 * frame or on a control of the same section, waits while off screen, and does not start in reduced motion: the opening scene
 * must therefore make sense without it. Returns a way to stop it yourself, for a gesture it cannot see.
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
    // A finger on the screen pauses it. If it scrolls the page, the browser takes it back and the rest goes on; if it taps or drags, that is the end.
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
    // A slider laid over a chart follows the mouse that hovers over it: the mouse is already holding it.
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

/** The moment shown in reduced motion: the scene is already formed there. */
const FROZEN = 6.4;
/** A full-frame shader in `host`. It receives `uRes`, `uTime` and `uPointer`, from 0 to 1 starting at the bottom left corner; `pose` adds its own. */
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

/** What is read under each proof: these customers do not exist. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** A register: who uses it, and for what. Proof by use rather than by logo. */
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
