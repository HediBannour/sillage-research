#!/usr/bin/env node
/**
 * Fluidité des scènes sur la vraie carte graphique de la machine.
 * Usage : node scripts/check-gpu.mjs [scène …]   (serveur lancé, BASE pour changer d'adresse)
 * Mesure le temps de calcul d'une image par la carte (EXT_disjoint_timer_query) et le rythme réel à l'écran.
 */
import { launch } from "./browser.mjs";

const base = process.env.BASE ?? "http://localhost:4173";
const SCENES = {
  "relief-globe": "?spin=12",
  "thinking-orb": "?state=thinking&size=240",
  "signal-grid": "",
  "mosaic-reveal": "",
  "border-beam": "",
  "voice-sonar": "?state=speaking",
  "voice-glow": "?simulate=true",
  "liquid-gooey": "?drops=10",
  "brushed-metal": "",
  "liquid-chrome-sphere": "?speed=2&fluidity=1",
  "optical-glass-prism": "?speed=2&shape=gem&ior=2",
  "aurora-ribbon-shader": "?speed=2",
  "magnetic-field-lines": "?flow=2",
};
const wanted = process.argv.slice(2);
const browser = await launch({ gpu: true });
const probe = () => {
  window.__gpu = { ms: [], name: "" };
  const proto = WebGL2RenderingContext.prototype;
  const draw = proto.drawArrays;
  const waiting = new Map();
  proto.drawArrays = function (...args) {
    const timer = (this.__timer ??= this.getExtension("EXT_disjoint_timer_query_webgl2"));
    const info = this.getExtension("WEBGL_debug_renderer_info");
    if (info) window.__gpu.name = this.getParameter(info.UNMASKED_RENDERER_WEBGL);
    if (!timer || waiting.get(this)) return draw.apply(this, args);
    const query = this.createQuery();
    waiting.set(this, true);
    this.beginQuery(timer.TIME_ELAPSED_EXT, query);
    draw.apply(this, args);
    this.endQuery(timer.TIME_ELAPSED_EXT);
    const read = () => {
      if (this.isContextLost()) return;
      if (!this.getQueryParameter(query, this.QUERY_RESULT_AVAILABLE)) return void setTimeout(read, 4);
      if (!this.getParameter(timer.GPU_DISJOINT_EXT)) window.__gpu.ms.push(this.getQueryParameter(query, this.QUERY_RESULT) / 1e6);
      this.deleteQuery(query);
      waiting.delete(this);
    };
    setTimeout(read, 4);
  };
};
let slow = 0;
let shown = false;
for (const [name, query] of Object.entries(SCENES)) {
  if (wanted.length && !wanted.includes(name)) continue;
  for (const [label, width, height, scale] of [["bureau", 1440, 900, 1], ["écran dense", 1440, 900, 2]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    await page.addInitScript(probe);
    const answer = await page.goto(`${base}/preview/components/${name}${query}`, { waitUntil: "load", timeout: 15000 });
    if (!answer?.ok()) continue;
    await page.waitForTimeout(700);
    const gaps = await page.evaluate(async () => {
      window.__gpu.ms.length = 0;
      const list = [];
      let last = performance.now();
      const end = last + 2500;
      while (last < end) {
        const now = await new Promise(requestAnimationFrame);
        list.push(now - last);
        last = now;
      }
      return list.slice(2).sort((a, b) => a - b);
    });
    const { ms, name: card } = await page.evaluate(() => window.__gpu);
    if (!shown && card) console.log(`Carte : ${card}`);
    shown ||= Boolean(card);
    const at = (list, q) => list[Math.min(list.length - 1, Math.floor(list.length * q))] ?? 0;
    ms.sort((a, b) => a - b);
    const cost = ms.length ? `carte ${at(ms, 0.5).toFixed(2)} ms, 95e centile ${at(ms, 0.95).toFixed(2)} ms` : "pas de shader en cours";
    const late = at(gaps, 0.95);
    // Une image dispose de 16,7 ms. La scène ne doit pas en prendre plus de la moitié.
    const ok = at(ms, 0.95) < 8.3;
    if (!ok) slow++;
    console.log(`${ok ? "VERT " : "ROUGE"} ${name.padEnd(14)} ${label.padEnd(12)} ${cost} ; ${(1000 / at(gaps, 0.5)).toFixed(0)} images/s, 95e centile ${late.toFixed(1)} ms`);
    await page.close();
  }
}
await browser.close();
process.exit(slow ? 1 : 0);
