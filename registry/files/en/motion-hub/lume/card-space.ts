/** One poster, at three moments. Three attempts, the second one circled; the same one, with its dimension; the printed sheet, between its crop marks. */
const SKETCH = '<path d="M4 31q17-1 35 0 1 24 0 49-18 1-35 0-1-25 0-49M10 66h22M10 72h13M14 47a8 8 0 1 0 16 0 8 8 0 1 0-16 0M50 31q17 1 35 0 1 25 0 49-17-1-35 0 1-24 0-49M56 38h19M56 44h11M58 66a11 11 0 1 0 22 0 11 11 0 1 0-22 0M96 31q18 1 35 0-1 24 0 49-18 1-35 0 1-25 0-49M97 74l33-37M101 40h9M43 58C42 34 53 22 69 23s25 14 23 35-12 31-25 29-23-12-22-32"/>';
const SCALE = '<path d="M35 6h70v98H35zM47 20h38M47 32h22M58 78a22 22 0 1 0 44 0 22 22 0 1 0-44 0M20 6h8M20 104h8M24 6v98"/>';
const PRINT = `<path d="M29 2v5M24 7h-6M105 2v5M110 7h6M29 109v-5M24 104h-6M105 109v-5M110 104h6"/><path fill="currentColor" d="M29 10h76v91H29z"/><g stroke="var(--sr-paper,Canvas)" stroke-width="4"><path d="M41 24h40M41 36h22"/><circle cx="80" cy="76" r="17" fill="var(--sr-paper,Canvas)"/></g>`;
/** Real HTML cards in a 3D space. The text stays selectable, the links stay links. */
const CARDS = [
  { title: "Sketch", text: "Three directions, in pencil.", art: SKETCH, x: -150, z: -90, turn: 24 },
  { title: "Mock-up", text: "The second direction, to scale.", art: SCALE, x: 0, z: 40, turn: 0 },
  { title: "Print", text: "Proof approved on the 12th.", art: PRINT, x: 150, z: -90, turn: -24 },
];

export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  const { defineElements } = await import("lume");
  defineElements();
  host.innerHTML = `
    <lume-scene perspective="900" style="width:100%;height:100%">
      <lume-element3d data-room align-point="0.5 0.5" mount-point="0.5 0.5" size="0 0">
        ${CARDS.map((c) => `
        <lume-element3d size="170 220" mount-point="0.5 0.5" position="${c.x} 0 ${c.z}" rotation="0 ${c.turn} 0">
          <article style="box-sizing:border-box;display:flex;flex-direction:column;justify-content:flex-end;width:100%;height:100%;padding:1.1rem;border:1px solid color-mix(in oklab,currentColor 22%,transparent);border-radius:12px;background:color-mix(in oklab,currentColor 8%,var(--sr-paper,Canvas))">
            <svg viewBox="0 0 134 110" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" style="width:100%;margin-bottom:auto">${c.art}</svg>
            <h3 style="font-size:1.25rem;font-weight:500;letter-spacing:-.02em">${c.title}</h3><p style="margin-top:.3rem;font-size:.875rem;opacity:.7">${c.text}</p>
          </article>
        </lume-element3d>`).join("")}
      </lume-element3d>
    </lume-scene>`;
  const room = host.querySelector("[data-room]") as HTMLElement & { rotation: unknown };
  const goal = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  let frame = 0;
  // The loop stops when the room has caught up with the pointer: nothing runs for nothing.
  const follow = () => {
    now.x += (goal.x - now.x) * 0.12;
    now.y += (goal.y - now.y) * 0.12;
    room.setAttribute("rotation", `${now.x.toFixed(2)} ${now.y.toFixed(2)} 0`);
    frame = Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) > 0.05 ? requestAnimationFrame(follow) : 0;
  };
  host.onpointermove = (e) => {
    if (still) return;
    const box = host.getBoundingClientRect();
    goal.y = ((e.clientX - box.left) / box.width - 0.5) * -26;
    goal.x = ((e.clientY - box.top) / box.height - 0.5) * 16;
    frame ||= requestAnimationFrame(follow);
  };
  return () => {
    cancelAnimationFrame(frame);
    host.onpointermove = null;
    host.replaceChildren();
  };
}
