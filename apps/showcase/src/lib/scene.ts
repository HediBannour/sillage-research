/** Les images du site, faites pour lui. */
export const PLATES = [
  { id: "caldeira", src: "/plates/caldeira.webp", alt: "Une roche noire fendue de lave orange", name: "Caldeira" },
  { id: "massif", src: "/plates/massif.webp", alt: "Un massif montagneux en gris, éclairé de côté", name: "Massif" },
  { id: "banquise", src: "/plates/banquise.webp", alt: "Une banquise bleue vue du ciel, du noir au blanc", name: "Banquise" },
];

/** Le code copié s'affiche sans fichier ni site tiers\u00a0: ses images sont écrites dedans. */
export const IMAGE_NOTE = "// Remplacez cette image par la vôtre. Venue d’un autre site, elle doit autoriser sa lecture (CORS).";
const RIDGES = `<path fill="#0b1018" d="M0 0h64v48H0z"/><circle cx="47" cy="12" r="4.5" fill="#fff0da"/>
  <path fill="#7fbde8" d="m0 27 8-7 6 5 11-14 9 11 6-4 9 9 7-5 8 6v21H0z"/>
  <path fill="#235a87" d="m0 34 11-9 8 6 10-7 9 8 10-6 16 9v13H0z"/>
  <path fill="#0f2233" d="m0 41 14-7 12 6 13-6 11 6 14-4v12H0z"/>`;
export const SCENE = `const IMAGE = "data:image/svg+xml," + encodeURIComponent(\`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="960" viewBox="0 0 64 48">
  ${RIDGES}
</svg>\`);`;

/** Trois vues du même paysage, à trois heures : de quoi remplir une galerie d'exemple. */
export const PHOTOS = `const ridges = (sky: string, sun: string, far: string, middle: string, near: string) =>
  "data:image/svg+xml," + encodeURIComponent(\`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="960" viewBox="0 0 64 48">
  <path fill="\${sky}" d="M0 0h64v48H0z"/><circle cx="47" cy="12" r="4.5" fill="\${sun}"/>
  <path fill="\${far}" d="m0 27 8-7 6 5 11-14 9 11 6-4 9 9 7-5 8 6v21H0z"/>
  <path fill="\${middle}" d="m0 34 11-9 8 6 10-7 9 8 10-6 16 9v13H0z"/>
  <path fill="\${near}" d="m0 41 14-7 12 6 13-6 11 6 14-4v12H0z"/>
</svg>\`);

const PHOTOS = [
  { id: "nuit", src: ridges("#0b1018", "#fff0da", "#7fbde8", "#235a87", "#0f2233"), alt: "Trois lignes de crête bleues, la nuit" },
  { id: "aube", src: ridges("#2a1410", "#ffb14a", "#ff8a5c", "#8c3a22", "#2b120c"), alt: "Les mêmes crêtes à l'aube, en orange" },
  { id: "brume", src: ridges("#d9d9dc", "#ffffff", "#a9a9b0", "#6d6d75", "#2a2a2f"), alt: "Les mêmes crêtes dans la brume, en gris" },
];`;
