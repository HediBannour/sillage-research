/** Un plan de salle : les tables se déplacent, s'alignent sur la trame et disent leur nombre de places. */
const STEP = 24;
/** Places de départ, en fraction de la salle : le plan tient sur un téléphone comme sur un écran large. */
const TABLES = [
  { x: 0.14, y: 0.24, seats: 4 },
  { x: 0.42, y: 0.2, seats: 6 },
  { x: 0.86, y: 0.26, seats: 2 },
  { x: 0.24, y: 0.64, seats: 8 },
  { x: 0.58, y: 0.58, seats: 4 },
  { x: 0.82, y: 0.68, seats: 6 },
];
const snap = (v: number) => Math.round(v / STEP) * STEP;

export async function mount(host: HTMLElement): Promise<() => void> {
  const { default: Konva } = await import("konva");
  const { color: ink, fontFamily } = getComputedStyle(host);
  const tables = TABLES.map((t) => ({ ...t }));
  Konva.pixelRatio = Math.min(devicePixelRatio, 2);
  const stage = new Konva.Stage({ container: host as HTMLDivElement, width: host.clientWidth, height: host.clientHeight });
  const [floor, room] = [new Konva.Layer({ listening: false }), new Konva.Layer()];
  stage.add(floor, room);
  for (let x = STEP; x < stage.width(); x += STEP)
    for (let y = STEP; y < stage.height(); y += STEP) floor.add(new Konva.Circle({ x, y, radius: 0.8, fill: ink, opacity: 0.25 }));

  const total = new Konva.Text({ x: 16, y: stage.height() - 30, fill: ink, opacity: 0.7, fontSize: 14, fontFamily, width: stage.width() - 32 });
  const count = () => total.text(`${tables.reduce((sum, t) => sum + t.seats, 0)} places, ${tables.length} tables. Glissez une table, double-cliquez pour ajouter deux places.`);
  tables.forEach((table) => {
    const group = new Konva.Group({ x: snap(table.x * stage.width()), y: snap(table.y * stage.height()), draggable: true });
    const draw = () => {
      group.destroyChildren();
      const radius = 14 + table.seats * 2.4;
      for (let i = 0; i < table.seats; i++) {
        const angle = (i / table.seats) * Math.PI * 2;
        group.add(new Konva.Circle({ x: Math.cos(angle) * (radius + 9), y: Math.sin(angle) * (radius + 9), radius: 4.5, fill: ink, opacity: 0.45 }));
      }
      group.add(new Konva.Circle({ radius, stroke: ink, strokeWidth: 1.5, fill: "rgba(128,128,136,.22)" }));
      group.add(new Konva.Text({ text: String(table.seats), fill: ink, fontSize: 15, fontFamily, width: 40, height: 40, x: -20, y: -20, align: "center", verticalAlign: "middle" }));
    };
    draw();
    // À la fin seulement : pendant le geste, la table suit la main sans accrocher.
    group.on("dragend", () => group.to({ x: snap(group.x()), y: snap(group.y()), duration: 0.14 }));
    group.on("dragstart", () => group.moveToTop());
    group.on("dblclick dbltap", () => {
      table.seats = table.seats >= 10 ? 2 : table.seats + 2;
      draw();
      count();
    });
    group.on("mouseenter", () => (stage.container().style.cursor = "grab"));
    group.on("mouseleave", () => (stage.container().style.cursor = ""));
    room.add(group);
  });
  count();
  room.add(total);
  return () => stage.destroy();
}
