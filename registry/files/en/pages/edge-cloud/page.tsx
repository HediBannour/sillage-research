"use client";

import "@fontsource-variable/saira/index.css";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { isLand, landDots, onSphere } from "@/lib/sillage/land";
import { between, clamp, isLying, ramp, useBeats } from "@/lib/sillage/pages/beats";
import { useFilm, type Take } from "@/lib/sillage/pages/film";

const PALETTE = { "--blue": "#0d2fbf", "--deep": "#0a2394", "--white": "#f3f6ff", "--mark": "#ffe45c" } as CSSProperties;

type Vector = [number, number, number];
interface City {
  name: string;
  lat: number;
  lon: number;
}
/** Forty cities, in the order they open: each one fills the largest gap left. */
const CITIES: readonly City[] = (
  [
    ["Virginia", 39.04, -77.49], ["Singapore", 1.35, 103.82], ["Frankfurt", 50.11, 8.68], ["São Paulo", -23.55, -46.63], ["Johannesburg", -26.2, 28.05],
    ["Tokyo", 35.68, 139.69], ["Sydney", -33.87, 151.21], ["Los Angeles", 34.05, -118.24], ["Mumbai", 19.08, 72.88], ["Lagos", 6.52, 3.38],
    ["Dubai", 25.2, 55.27], ["Almaty", 43.24, 76.89], ["Lima", -12.05, -77.04], ["Nairobi", -1.29, 36.82], ["Seattle", 47.61, -122.33],
    ["Stockholm", 59.33, 18.07], ["Hong Kong", 22.32, 114.17], ["Mexico City", 19.43, -99.13], ["Dakar", 14.72, -17.47], ["Perth", -31.95, 115.86],
    ["Buenos Aires", -34.6, -58.38], ["Istanbul", 41.01, 28.98], ["Paris", 48.86, 2.35], ["Seoul", 37.57, 126.98], ["Chicago", 41.88, -87.63],
    ["Cairo", 30.04, 31.24], ["Auckland", -36.85, 174.76], ["Bogotá", 4.71, -74.07], ["Delhi", 28.61, 77.21], ["Cape Town", -33.92, 18.42],
    ["Manila", 14.6, 120.98], ["Dallas", 32.78, -96.8], ["Madrid", 40.42, -3.7], ["Jakarta", -6.21, 106.85], ["Warsaw", 52.23, 21.01],
    ["Santiago", -33.45, -70.67], ["Toronto", 43.65, -79.38], ["Casablanca", 33.57, -7.59], ["Chennai", 13.08, 80.27], ["London", 51.51, -0.13],
  ] as const
).map(([name, lat, lon]) => ({ name, lat, lon }));
const HUBS = CITIES.map(({ lat, lon }) => onSphere(lat, lon));
const cityOf = (name: string): City => CITIES.find((city) => city.name === name) ?? { name, lat: 0, lon: 0 };
const PARIS = cityOf("Paris");
const CHOICES = ["Paris", "Dakar", "São Paulo", "Mumbai", "Tokyo", "Sydney"] as const;

/** An angle on the Earth, in milliseconds: light travels 204,190 kilometers per second in the glass of a fiber. */
const TRIP = (6371 / 204_190) * 1000;
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const delay = (a: Vector, b: Vector) => Math.acos(clamp(dot(a, b), -1, 1)) * TRIP;

/** The land, to within three degrees, without Antarctica: enough to measure a share of the planet. */
let ground: Vector[] | undefined;
function shareWithin(count: number, limit: number) {
  if (!ground) {
    const dots = landDots(3);
    ground = Array.from({ length: dots.length / 3 }, (_, i) => [dots[i * 3] ?? 0, dots[i * 3 + 1] ?? 0, dots[i * 3 + 2] ?? 0]);
  }
  const hubs = HUBS.slice(0, count);
  const reach = Math.cos(limit / 2 / TRIP);
  return ground.filter((spot) => hubs.some((hub) => dot(hub, spot) > reach)).length / ground.length;
}

/** The world in azimuthal equidistant projection: everything at the same distance from the center is on the same circle. */
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes, uMid;
uniform vec3 uCenter, uEast, uNorth;
uniform vec3 uHubs[40];
uniform float uSize, uDpr, uCount, uCells, uWave, uWaveOn, uTrip, uCalm;
uniform sampler2D uLand;
out vec4 color;
const float PI = 3.14159265;
const vec3 BLUE = vec3(0.051, 0.184, 0.749), DEEP = vec3(0.039, 0.137, 0.58), WHITE = vec3(0.953, 0.965, 1.0), MARK = vec3(1.0, 0.894, 0.361);

/* A line of a given width in pixels, d pixels away from its axis. */
float line(float d, float w) { return 1.0 - smoothstep(w * 0.5 - 0.5, w * 0.5 + 0.7, abs(d)); }
float every(float x, float unit) { return (abs(fract(x / unit + 0.5) - 0.5)) * unit; }

void main() {
  vec2 at = gl_FragCoord.xy, s = (at - uMid) / uSize;
  /* The paper of the plan: a grid with a 24-pixel step, one line in five drawn stronger. */
  vec2 g = abs(fract(at / uDpr / 24.0 + 0.5) - 0.5) * 24.0, h = abs(fract(at / uDpr / 120.0 + 0.5) - 0.5) * 120.0;
  vec3 c = BLUE + WHITE * (0.035 * line(min(g.x, g.y) * uDpr, uDpr) + 0.045 * line(min(h.x, h.y) * uDpr, uDpr));
  float r = length(s), away = r * PI, px = PI / uSize;
  if (r > 1.0 + 3.0 / uSize) { color = vec4(c, 1.0); return; }
  float inside = 1.0 - smoothstep(1.0 - 1.0 / uSize, 1.0 + 1.0 / uSize, r);
  c = mix(c, mix(c, DEEP, 0.55), inside);
  vec2 dir = r > 1e-5 ? s / r : vec2(0, 1);
  vec3 p = sin(away) * (dir.x * uEast + dir.y * uNorth) + cos(away) * uCenter;
  float lat = asin(clamp(p.y, -1.0, 1.0)) * 57.29578, lon = atan(p.x, p.z) * 57.29578;

  /* Every visitor is served by the closest city. */
  float near = 9.0, next = 9.0;
  if (uCells > 0.0 || uWaveOn > 0.0) for (int i = 0; i < 40; i++) {
    if (float(i) >= uCount) break;
    float d = acos(clamp(dot(p, uHubs[i]), -1.0, 1.0));
    if (d < near) { next = near; near = d; } else if (d < next) next = d;
  }
  float wait = near * uTrip * 2.0;
  if (uCells > 0.0) {
    c = mix(c, mix(DEEP * 0.82, vec3(0.42, 0.56, 1.0), exp(-wait / 26.0)), uCells * inside * 0.92);
    c = mix(c, WHITE, uCells * inside * 0.55 * line((next - near) / px * 0.5, uDpr));
  }

  /* The land, as dots set at equal distances. Far from the center, the projection stretches them: that is the projection showing itself. */
  float land = 0.0, lit = 0.0;
  const float STEP = 1.5;
  float row = floor((90.0 - lat) / STEP);
  for (float k = -1.0; k <= 1.0; k++) {
    float y = 90.0 - (row + k + 0.5) * STEP, n = max(1.0, floor(360.0 / STEP * cos(radians(y)) + 0.5));
    float x = (floor((lon + 180.0) / 360.0 * n) + 0.5) / n * 360.0 - 180.0;
    if (abs(y) > 89.0 || texture(uLand, vec2((x + 180.0) / 360.0, (90.0 - y) / 180.0)).r < 0.5) continue;
    float a = radians(y), b = radians(x), e = max(px * 0.9, 0.0008);
    float d = acos(clamp(dot(p, vec3(cos(a) * sin(b), sin(a), cos(a) * cos(b))), -1.0, 1.0));
    land = max(land, 1.0 - smoothstep(0.0098 - e, 0.0098 + e, d));
  }
  float passed = uWaveOn * smoothstep(0.0, 0.05, uWave - away);
  vec3 dots = mix(WHITE, MARK, uWaveOn * exp(-max(uWave - away, 0.0) * 5.0) * passed);
  c = mix(c, dots, land * inside * mix(0.86, mix(0.34, 1.0, passed), uWaveOn));

  /* The grid of the map, then the circles: ten milliseconds of round trip between two lines, fifty between two bold ones. */
  float wide = max(cos(radians(lat)), 0.02);
  float grid = min(every(lat, 30.0) / 57.29578, every(lon, 30.0) / 57.29578 * wide) / px;
  c = mix(c, WHITE, 0.13 * inside * line(grid, uDpr) * (1.0 - uCells * 0.6));
  /* Under a text, the lines fade out. */
  float ms = away * uTrip * 2.0, scale = uSize / (PI * uTrip * 2.0), rings = (1.0 - uCells) * smoothstep(uCalm - 90.0, uCalm + 20.0, at.x / uDpr);
  c = mix(c, WHITE, inside * rings * 0.2 * line(every(ms, 10.0) * scale, uDpr) * step(4.0, ms));
  c = mix(c, WHITE, inside * rings * 0.85 * line(every(ms, 50.0) * scale, 1.5 * uDpr) * step(20.0, ms));
  c = mix(c, WHITE, uCells * inside * 0.34 * line(every(wait, 20.0) / (uTrip * 2.0) / px, uDpr) * step(6.0, wait));
  c = mix(c, WHITE, line((r - 1.0) * uSize, 2.0 * uDpr));
  c = mix(c, WHITE, 0.4 * rings * inside * line(min(abs(s.x), abs(s.y)) * uSize, uDpr) * step(10.0 * uDpr, r * uSize));
  c = mix(c, MARK, uWaveOn * inside * line((away - uWave) / px, 3.0 * uDpr));

  /* The open cities, and the center. */
  if (uCells > 0.0) {
    c = mix(c, WHITE, uCells * inside * (1.0 - smoothstep(3.4, 4.6, near / px / uDpr)));
    c = mix(c, BLUE, uCells * inside * (1.0 - smoothstep(1.4, 2.4, near / px / uDpr)));
  }
  float heart = r * uSize / uDpr;
  c = mix(c, MARK, (1.0 - uCells) * (1.0 - smoothstep(5.0, 6.2, heart)));
  c = mix(c, MARK, (1.0 - uCells) * line(heart - 12.0, 1.6));
  color = vec4(c, 1.0);
}`;

/** The land mask becomes a small texture: 240 cells by 120. */
function upload(gl: WebGL2RenderingContext) {
  const data = new Uint8Array(240 * 120);
  for (let y = 0; y < 120; y++) for (let x = 0; x < 240; x++) data[y * 240 + x] = isLand(89.25 - y * 1.5, -179.25 + x * 1.5) ? 255 : 0;
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 240, 120, 0, gl.RED, gl.UNSIGNED_BYTE, data);
  for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return () => gl.deleteTexture(texture);
}

/** East and north, seen from a point of the sphere. */
function compass(c: Vector): { east: Vector; north: Vector } {
  const wide = Math.hypot(c[0], c[2]) || 1e-6;
  const east: Vector = [c[2] / wide, 0, -c[0] / wide];
  return { east, north: [c[1] * east[2] - c[2] * east[1], c[2] * east[0] - c[0] * east[2], c[0] * east[1] - c[1] * east[0]] };
}

const whole = (value: number) => Math.round(value).toLocaleString("en-US");
const degrees = ({ lat, lon }: City) => `${Math.abs(lat).toFixed(1)}° ${lat < 0 ? "S" : "N"}, ${Math.abs(lon).toFixed(1)}° ${lon < 0 ? "W" : "E"}`;

const TITLE = "max-w-[9em] text-[clamp(2.125rem,min(10.2vw,6svh),2.5rem)] [@media(max-height:30rem)]:landscape:text-[clamp(1.625rem,8.4svh,2.125rem)] leading-[0.98] font-semibold tracking-[-0.035em] lg:text-[clamp(2.5rem,4.9vw,4.75rem)]";
const TEXT = "mt-[clamp(0.75rem,2.2svh,1.25rem)] max-w-[26rem] max-lg:landscape:max-w-[min(26rem,44vw)] lg:max-w-[min(26rem,29vw)] text-[clamp(1.0625rem,2.4svh,1.1875rem)] leading-[1.45] [@media(max-height:30rem)]:landscape:mt-2 [@media(max-height:30rem)]:landscape:leading-[1.35]";
const RESULT = "mt-1 block text-[2.5rem] leading-none font-semibold tracking-[-0.03em] text-(--mark) tabular-nums [@media(max-height:30rem)]:landscape:ms-1.5 [@media(max-height:30rem)]:landscape:inline [@media(max-height:30rem)]:landscape:text-[1.625rem]";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--mark)";
const PLACE = "sticky top-0 flex h-svh flex-col justify-end px-5 pb-[clamp(1.25rem,4.5svh,2.5rem)] max-lg:landscape:justify-center max-lg:landscape:pb-0 sm:px-10 lg:justify-center lg:px-16 lg:pb-0";
const BUTTON = `inline-flex min-h-12 items-center px-5 text-[1.125rem] font-semibold transition-colors duration-150 ${FOCUS}`;

/** The page of a host as close as possible to visitors. The world is drawn in milliseconds, around the point you choose. */
export function EdgeCloud() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const marks = useRef<(HTMLElement | null)[]>([]);
  const names = useRef<(HTMLElement | null)[]>([]);
  const rooms = useRef<number[]>([]);
  const view = useRef<{ center: Vector; place: { x: number; y: number; size: number }; wave: number }>({ center: onSphere(PARIS.lat, PARIS.lon), place: { x: 0, y: 0, size: 1 }, wave: 0 });
  const [city, setCity] = useState<City>(PARIS);
  const [count, setCount] = useState(1);
  const { read } = useBeats(root);
  const home = onSphere(city.lat, city.lon);
  const share = useMemo(() => shareWithin(count, 20), [count]);

  // On a narrow screen, the map takes the room each text leaves above it.
  useEffect(() => {
    const beats = [...(root.current?.querySelectorAll<HTMLElement>("[data-room]") ?? [])];
    const watch = new ResizeObserver(() => {
      rooms.current = beats.map((el, i) => (i === 0 ? el.offsetTop + el.offsetHeight : el.offsetTop));
    });
    for (const el of [root.current, ...beats.flatMap((beat) => [...(beat.parentElement?.children ?? [])])]) if (el) watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const draw = ({ gl, uniform, width, height, dpr, delta, at, still }: Take) => {
    const [w, h] = [width / dpr, height / dpr];
    const lying = isLying(w, h);
    const tall = w < 1024 && !lying;
    const now = view.current;
    const goal = onSphere(city.lat, city.lon);
    // The center glides over the sphere: the whole map is redrawn around it.
    const ease = still ? 1 : 1 - Math.exp(-delta * 3.2);
    const moved = now.center.map((v, i) => v + ((goal[i] ?? 0) - v) * ease) as Vector;
    const long = Math.hypot(...moved);
    if (long > 0.05) now.center = moved.map((v) => v / long) as Vector;
    else now.center = [0, 1, 0];
    const { east, north } = compass(now.center);

    const room = (i: number) => rooms.current[i] ?? h / 2;
    const fit = (i: number) => Math.min(w * 0.475, 330, room(i) / 2 - 10);
    const wide = Math.min(w * 0.66, 460);
    const size = tall ? between([wide, fit(1), fit(2), fit(3), wide], at) : Math.min(h * between(lying ? [0.46, 0.47, 0.47, 0.47, 0.5] : [0.74, 0.47, 0.47, 0.47, 0.66], at), w * between(lying ? [0.26, 0.228, 0.228, 0.228, 0.25] : [0.46, 0.3, 0.3, 0.3, 0.42], at));
    const x = w * (tall ? 0.5 : between(lying ? [0.805, 0.762, 0.762, 0.762, 0.785] : [0.74, 0.68, 0.68, 0.68, 0.76], at));
    const y = tall ? between([room(0) + 18 + wide, room(1) / 2, room(2) / 2, room(3) / 2, room(4) - 14 - wide], at) : h * between([lying ? 0.6 : 0.55, 0.5, 0.5, 0.5, 0.54], at);
    now.place = { x, y, size };
    const cells = ramp(1.45, 1.9, at) * (1 - ramp(2.2, 2.6, at));
    const sending = ramp(2.6, 2.95, at) * (1 - ramp(3.25, 3.6, at));
    now.wave = still ? 2.2 : sending > 0.4 ? (now.wave + delta * 0.62) % 4.3 : 0;

    gl.uniform2f(uniform("uMid"), x * dpr, height - y * dpr);
    gl.uniform3f(uniform("uCenter"), ...now.center);
    gl.uniform3f(uniform("uEast"), ...east);
    gl.uniform3f(uniform("uNorth"), ...north);
    gl.uniform3fv(uniform("uHubs"), HUBS.flat());
    gl.uniform1f(uniform("uSize"), size * dpr);
    gl.uniform1f(uniform("uDpr"), dpr);
    gl.uniform1f(uniform("uTrip"), TRIP);
    gl.uniform1f(uniform("uCount"), count);
    gl.uniform1f(uniform("uCells"), cells);
    gl.uniform1f(uniform("uWaveOn"), sending);
    gl.uniform1f(uniform("uWave"), now.wave);
    gl.uniform1f(uniform("uCalm"), tall ? -90 : 500 * (1 - ramp(0.3, 0.6, at) + ramp(3.4, 3.7, at)) - 90);
    gl.uniform1i(uniform("uLand"), 0);

    // Two names never overlap: the first one placed keeps its spot.
    const taken: { x: number; y: number; wide: number }[] = [];
    [50, 100, 150].forEach((ms, i) => {
      const el = marks.current[i];
      const top = now.place.y - (ms / 2 / TRIP / Math.PI) * now.place.size;
      if (el) el.style.cssText = `left:${now.place.x}px;top:${top}px;opacity:${1 - cells}`;
      if (cells < 0.5) taken.push({ x: now.place.x - 48, y: top, wide: 84 });
    });
    HUBS.forEach((hub, i) => {
      const el = names.current[i];
      if (!el) return;
      const far = Math.acos(clamp(dot(hub, now.center), -1, 1));
      const [e, n] = [dot(hub, east), dot(hub, north)];
      const flat = Math.hypot(e, n) || 1;
      const reach = (far / Math.PI) * now.place.size;
      const spot = { x: now.place.x + (e / flat) * reach, y: now.place.y - (n / flat) * reach, wide: 24 + 8.6 * (CITIES[i]?.name.length ?? 0) };
      const free = far < 2.6 && spot.x + spot.wide < w && taken.every((o) => Math.abs(o.y - spot.y) > 25 || spot.x > o.x + o.wide || spot.x + spot.wide < o.x);
      const shown = free ? Math.max(i < count ? cells : 0, sending * ramp(0, 0.06, now.wave - far)) : 0;
      if (free && (sending > 0 || i < count)) taken.push(spot);
      el.style.cssText = `left:${spot.x}px;top:${spot.y}px;opacity:${shown}`;
    });
    return !still;
  };
  const status = useFilm(stage, { fragment: FRAGMENT, setup: upload, read, draw });

  const pick = (e: MouseEvent<HTMLDivElement>) => {
    const box = stage.current?.getBoundingClientRect();
    if (!box) return;
    const { center, place } = view.current;
    const [dx, dy] = [(e.clientX - box.left - place.x) / place.size, (place.y - e.clientY + box.top) / place.size];
    const r = Math.hypot(dx, dy);
    if (r > 0.98 || r === 0) return;
    const { east, north } = compass(center);
    const point = center.map((v, i) => Math.cos(r * Math.PI) * v + (Math.sin(r * Math.PI) / r) * (dx * (east[i] ?? 0) + dy * (north[i] ?? 0)));
    setCity({ name: "", lat: (Math.asin(clamp(point[1] ?? 0, -1, 1)) * 180) / Math.PI, lon: (Math.atan2(point[0] ?? 0, point[2] ?? 1) * 180) / Math.PI });
  };

  const paris = HUBS[22] ?? home;
  const from = city.name || "this point";
  const arrivals = ["London", "Dakar", "Virginia", "Mumbai", "Tokyo", "Sydney"].map((name) => ({ name, ms: delay(home, onSphere(cityOf(name).lat, cityOf(name).lon)) })).filter(({ ms }) => ms > 0.5);
  return (
    <div ref={root} style={PALETTE} className="relative bg-(--blue) font-[Saira_Variable,Saira,sans-serif] text-(--white) text-balance antialiased selection:bg-(--mark) selection:text-(--deep)">
      {/* The stage stops with the last section: the footer does not push the text up over it. */}
      <div>
        <div className="pointer-events-none sticky top-0 h-lvh overflow-hidden">
          <div ref={stage} aria-hidden="true" className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-700 ${status === "ready" ? "" : "opacity-0"}`} />
          <div aria-hidden="true" className={status === "ready" ? "" : "hidden"}>
            {[50, 100, 150].map((ms, i) => <p key={ms} ref={(el) => void (marks.current[i] = el)} className="absolute -translate-1/2 bg-(--deep) px-1.5 text-[1rem] font-medium whitespace-nowrap tabular-nums">{ms} ms</p>)}
            {CITIES.map(({ name }, i) => <p key={name} ref={(el) => void (names.current[i] = el)} style={{ opacity: 0 }} className="absolute translate-x-2.5 -translate-y-1/2 bg-(--deep) px-1 text-[1rem] leading-snug font-medium whitespace-nowrap">{name}</p>)}
          </div>
        </div>
        <main className="relative -mt-[100lvh]">
          <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 py-5 sm:px-10 lg:px-16">
            <a href="#map" className={`text-[1.625rem] font-bold tracking-[-0.04em] ${FOCUS}`}>Selvage</a>
            <a href="#start" className={`${BUTTON} bg-(--white) text-(--blue) hover:bg-(--mark)`}>Deploy</a>
          </header>
          <section id="map" data-beat className="flex min-h-svh flex-col px-5 pt-28 pb-24 sm:px-10 lg:justify-center lg:px-16 lg:py-0">
            <h1 className="max-w-[6.2em] text-[15.4vw] leading-[0.88] font-semibold tracking-[-0.045em] sm:text-[clamp(3.75rem,8.6vw,8.75rem)] max-lg:landscape:text-[min(8.2vw,19svh)]">Light is too slow</h1>
            <p data-room className={`${TEXT} [@media(max-height:30rem)]:landscape:mt-4!`}>Inside a fiber, it takes {whole(delay(paris, HUBS[6] ?? paris))}&nbsp;milliseconds to go from Paris to Sydney, and as many to come back. So we bring your code closer.</p>
          </section>
          <section data-beat className="min-h-[190svh]">
            <div className={PLACE}>
              <div onClick={pick} className="absolute inset-x-0 top-0 h-[52svh] cursor-crosshair max-lg:landscape:inset-y-0 max-lg:landscape:left-[50%] max-lg:landscape:h-auto lg:inset-y-0 lg:left-[42%] lg:h-auto" />
              <h2 data-room className={TITLE}>The world seen from your place</h2>
              <p className={TEXT}>Each bold line adds 50&nbsp;ms of round trip. Touch the map: it redraws itself around that point.</p>
              <div className="mt-[clamp(1rem,2.6svh,1.5rem)] [@media(max-height:30rem)]:landscape:mt-3 flex max-w-[27rem] flex-wrap gap-2 max-lg:landscape:max-w-[min(27rem,46vw)] lg:max-w-[min(27rem,30vw)]">
                {CHOICES.map((name) => (
                  <button key={name} type="button" aria-pressed={city.name === name} onClick={() => setCity(cityOf(name))} className={`min-h-11 border border-(--white) px-3.5 text-[1.0625rem] font-medium transition-colors duration-150 hover:bg-(--deep) aria-pressed:bg-(--white) aria-pressed:text-(--blue) ${FOCUS}`}>{name}</button>
                ))}
              </div>
              <p aria-live="polite" className={`${TEXT} tabular-nums`}>
                From {city.name || degrees(city)} to a server in Virginia: <strong className={RESULT}>{whole(delay(home, HUBS[0] ?? home) * 2)}&nbsp;ms</strong>
              </p>
            </div>
          </section>
          <section data-beat className="min-h-[190svh]">
            <div className={PLACE}>
              <h2 data-room className={`${TITLE} lg:max-w-[7.2em]`}>So we add more doors</h2>
              <p className={TEXT}>A visitor comes in through the closest city. Open more of them, and watch the cells tighten.</p>
              <label className="mt-6 [@media(max-height:30rem)]:landscape:mt-3 grid max-w-[24rem] max-lg:landscape:max-w-[min(24rem,44vw)] lg:max-w-[min(24rem,26.7vw)] grid-cols-[minmax(0,1fr)_auto] items-baseline text-[1.1875rem] font-medium">
                Open cities <span className="tabular-nums">{count}</span> <input type="range" min={1} max={40} value={count} onChange={(e) => setCount(e.target.valueAsNumber)} className={`col-span-2 mt-1 h-9 w-full accent-(--mark) ${FOCUS}`} />
              </label>
              <p aria-live="polite" className={TEXT}>
                Land within 20&nbsp;ms, there and back <strong className={RESULT}>{whole(share * 100)}%</strong>
              </p>
            </div>
          </section>
          <section data-beat className="min-h-[190svh]">
            <div className={PLACE}>
              <h2 data-room className={TITLE}>One command, forty cities</h2>
              <p className={TEXT}>Your code leaves {from} and settles everywhere in a single trip. Here is when it arrives, at best:</p>
              <dl className="mt-[clamp(0.75rem,2.6svh,1.5rem)] grid max-w-[24rem] max-lg:landscape:max-w-[min(24rem,44vw)] lg:max-w-[min(24rem,26.7vw)] grid-cols-[minmax(0,1fr)_auto] gap-y-[clamp(0rem,0.7svh,0.375rem)] text-[clamp(1.0625rem,2.4svh,1.1875rem)] tabular-nums">
                {arrivals.map(({ name, ms }) => (
                  <div key={name} className="contents">
                    <dt>{name}</dt>
                    <dd className="text-right font-semibold">{whole(ms)} ms</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
          <section id="start" data-beat className={`${PLACE} relative! min-h-svh`}>
            <h2 data-room className={`${TITLE} lg:text-[clamp(2.5rem,6.4vw,6.25rem)]!`}>Deploy next door to everyone</h2>
            <p className={TEXT}>Free up to one hundred thousand requests a day. Your project keeps its code, its domain and its language.</p>
            <p className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 max-lg:landscape:max-w-[44vw]">
              <a href="mailto:bonjour@lisiere.example" className={`${BUTTON} min-h-13! bg-(--mark) text-(--deep) hover:bg-(--white)`}>Create a project</a>
              <code className="text-[1.125rem] font-[inherit] font-medium">npx selvage deploy</code>
            </p>
          </section>
        </main>
      </div>
      <footer className="relative border-t border-(--white) bg-(--blue) px-5 py-8 text-[1rem] leading-normal sm:px-10 lg:px-16">Demonstration page. The host, the plan and the open cities are invented. The durations are computed: real distance, at the speed of light in glass. A real network takes detours.</footer>
    </div>
  );
}
