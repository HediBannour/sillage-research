/** A cover that becomes a thumbnail as you scroll. The animation is tied to scrolling, not to time. */
export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  const { animate, scroll } = await import("motion");
  const lines = ["The path starts behind the last house.", "Allow two hours to the hut, keeping the sun at your back.", "At the pass, the view opens onto the three valleys. Water is ten minutes away, on the north side.", "Come back down before four in the afternoon: the shade comes fast, and the trail freezes."];
  host.innerHTML = `
    <div tabindex="0" role="region" aria-label="Story to scroll through" style="height:100%;overflow-y:auto;overscroll-behavior:contain">
      <div data-cover style="position:sticky;top:0;height:62%;overflow:hidden;transform-origin:0 0;background:linear-gradient(#0b1018,#235a87);z-index:1">
        <svg viewBox="0 0 64 30" preserveAspectRatio="xMidYMax slice" style="position:absolute;inset:0;width:100%;height:100%" aria-hidden="true">
          <circle cx="47" cy="8" r="3" fill="#fff0da"/><path fill="#7fbde8" d="m0 18 8-7 6 5 11-12 9 9 6-4 9 9 7-5 8 6v11H0z"/><path fill="#0f2233" d="m0 26 14-7 12 6 13-6 11 6 14-4v9H0z"/>
        </svg>
      </div>
      <div style="padding:2rem 1.5rem 40%;display:grid;gap:1.1rem;font-size:1.05rem;line-height:1.6">
        <h3 style="font-size:1.6rem;line-height:1.15;font-weight:500;letter-spacing:-.03em">The hut of the three valleys</h3>
        ${lines.map((line) => `<p>${line}</p>`).join("")}
      </div>
    </div>`;
  const box = host.firstElementChild as HTMLElement;
  const cover = box.querySelector("[data-cover]") as HTMLElement;
  if (still) return () => host.replaceChildren();
  // “0 px → 220 px”: the thumbnail is ready long before the end of the text.
  const shrink = animate(cover, { scale: [1, 0.3], borderRadius: ["0px", "28px"], x: [0, 18], y: [0, 18] }, { ease: "linear" });
  const stop = scroll(shrink, { container: box, offset: [0, "220px"] });
  return () => {
    stop();
    host.replaceChildren();
  };
}
