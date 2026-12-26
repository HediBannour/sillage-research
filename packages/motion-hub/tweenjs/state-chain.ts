import source from "tweenjs/lib/tweenjs.min.js?url";

interface Chain {
  to(props: Record<string, number>, duration?: number, ease?: unknown): Chain;
  set(props: Record<string, string>): Chain;
  wait(duration: number): Chain;
  call(done: () => void): Chain;
}
interface CreateJs {
  Tween: { get(target: object, options?: { override?: boolean; onChange?: () => void }): Chain; removeTweens(target: object): void };
  Ticker: { timingMode: string; framerate: number; RAF: string; TIMEOUT: string };
  Ease: Record<string, unknown>;
}

let loading: Promise<CreateJs> | null = null;
const load = () =>
  (loading ??= new Promise((done, fail) => {
    const tag = Object.assign(document.createElement("script"), { src: source, onerror: fail });
    tag.onload = () => done((window as unknown as { createjs: CreateJs }).createjs);
    document.head.append(tag);
  }));

const STEPS = ["Paiement accepté", "Reçu envoyé", "Place réservée"];

/** Une suite d'états : chaque étape attend la fin de la précédente, sans promesses ni minuteries. */
export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  const { Tween, Ticker, Ease } = await load();
  Ticker.timingMode = Ticker.RAF;
  host.innerHTML = `<div style="display:grid;gap:1.5rem;width:min(20rem,100%);margin:auto">
    <ol style="display:grid;gap:.9rem">${STEPS.map((s) => `<li style="display:flex;align-items:center;gap:.8rem"><svg viewBox="0 0 20 20" width="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="8.5" opacity=".25"/><path pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" d="m6 10.4 2.7 2.6L14 7.4"/></svg><span>${s}</span></li>`).join("")}</ol>
    <button type="button" style="justify-self:start;min-height:2.5rem;padding-inline:1rem;border:1px solid color-mix(in oklab,currentColor 25%,transparent);border-radius:8px;font-size:.875rem;font-weight:500;color:inherit">Payer</button></div>`;
  const rows = [...host.querySelectorAll("li")];
  const button = host.querySelector("button") as HTMLButtonElement;
  const state = { a: 0, b: 0, c: 0 };
  const paint = () =>
    [state.a, state.b, state.c].forEach((v, i) => {
      rows[i]?.querySelector("path")?.setAttribute("stroke-dashoffset", String(1 - v));
      rows[i]?.style.setProperty("opacity", String(0.45 + v * 0.55));
    });
  paint();
  button.onclick = () => {
    const time = still ? 0 : 420;
    button.disabled = true;
    Object.assign(state, { a: 0, b: 0, c: 0 });
    Tween.get(state, { override: true, onChange: paint })
      .to({ a: 1 }, time, Ease.quadOut)
      .wait(time / 2)
      .to({ b: 1 }, time, Ease.quadOut)
      .wait(time / 2)
      .to({ c: 1 }, time, Ease.quadOut)
      .call(() => {
        paint();
        button.disabled = false;
        button.textContent = "Rejouer";
      });
  };
  return () => {
    Tween.removeTweens(state);
    // L'horloge est commune à toute la page : au ralenti, elle ne coûte plus rien.
    Ticker.timingMode = Ticker.TIMEOUT;
    Ticker.framerate = 10;
    host.replaceChildren();
  };
}
