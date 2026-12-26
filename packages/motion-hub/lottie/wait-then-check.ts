import check from "./check.json";

/** Un seul fichier, deux moments : une boucle tant que l'on attend, puis la coche quand c'est vraiment fini. */
export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  // La version « light » ne contient que le rendu SVG : c'est assez, et deux fois plus léger que le lecteur complet.
  const { default: lottie } = await import("lottie-web/build/player/lottie_light");
  host.innerHTML = `<div style="display:grid;gap:1.25rem;justify-items:center;margin:auto"><div data-icon style="width:7.5rem;height:7.5rem"></div><p role="status">Envoi du dossier…</p><button type="button" style="min-height:2.5rem;padding-inline:1rem;border:1px solid color-mix(in oklab,currentColor 25%,transparent);border-radius:8px;font-size:.875rem;font-weight:500;color:inherit">Le serveur répond</button></div>`;
  const player = lottie.loadAnimation({ container: host.querySelector("[data-icon]") as HTMLElement, renderer: "svg", loop: true, autoplay: false, animationData: structuredClone(check) });
  const say = host.querySelector("p") as HTMLElement;
  const button = host.querySelector("button") as HTMLButtonElement;
  const wait = () => {
    player.loop = true;
    say.textContent = "Envoi du dossier…";
    button.textContent = "Le serveur répond";
    if (still) player.goToAndStop(0, true);
    else player.playSegments([0, 50], true);
  };
  const finish = () => {
    player.loop = false;
    say.textContent = "Dossier reçu.";
    button.textContent = "Recommencer";
    // Sans « true », le segment attend la fin du tour en cours : l'anneau ne saute pas.
    if (still) player.goToAndStop(99, true);
    else player.playSegments([50, 99], false);
  };
  let done = false;
  button.onclick = () => {
    done = !done;
    if (done) finish();
    else wait();
  };
  wait();
  return () => {
    player.destroy();
    host.replaceChildren();
  };
}
