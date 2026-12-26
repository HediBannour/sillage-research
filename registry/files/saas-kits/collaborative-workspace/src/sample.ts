import type { PresencePerson } from "@/components/sillage/interactions/presence-stack";
import type { Block, Page } from "./pages";
import type { Server } from "./server";

// Contenu d'exemple : une équipe fictive prépare un festival. À supprimer une fois vos pages et votre serveur branchés.
const text = (id: string, content: string): Block => ({ id, kind: "text", text: content });
const title = (id: string, content: string): Block => ({ id, kind: "title", text: content });
const task = (id: string, content: string, who?: string, done = false): Block => ({ id, kind: "task", text: content, who, done });

export const PAGES: Page[] = [
  {
    id: "opening",
    folder: "Festival",
    title: "Soirée d’ouverture",
    blocks: [
      text("o1", "Le quai ferme à la circulation à 17 h. Tout ce qui arrive en camion doit donc être déchargé avant, y compris les gradins."),
      title("o2", "Avant le 10 janvier"),
      task("o3", "Confirmer l’heure de fermeture avec la mairie", "Inès", true),
      task("o4", "Demander un deuxième devis pour les gradins", "Tom"),
      task("o5", "Relire le contrat de la compagnie du Ressac", "Inès"),
      title("o6", "Si la pluie s’invite"),
      text("o7", "La halle nous prête 300 places debout. On décide la veille à midi, pas plus tard\u00a0: c’est le temps qu’il faut pour déplacer la régie."),
      task("o8", "Écrire le message d’annulation, prêt à partir", "Aya"),
    ],
  },
  {
    id: "companies",
    folder: "Festival",
    title: "Accueil des compagnies",
    blocks: [
      text("c1", "Six compagnies, quarante-deux personnes, trois régimes alimentaires."),
      task("c2", "Réserver les chambres du 3 au 6 juin", "Aya"),
      task("c3", "Envoyer le plan d’accès aux camions", "Tom"),
    ],
  },
  {
    id: "budget",
    folder: "Festival",
    title: "Budget",
    blocks: [text("b1", "La subvention couvre la technique. La billetterie paie les artistes, et rien d’autre."), task("b2", "Clore les factures de l’édition précédente", "Inès", true)],
  },
  {
    id: "meeting",
    folder: "Équipe",
    title: "Compte rendu du 14 décembre",
    blocks: [
      title("r1", "Décidé"),
      text("r2", "Une seule scène cette année, mais deux passages par compagnie."),
      title("r3", "Reste à trancher"),
      text("r4", "Prix libre le dimanche\u00a0: Tom chiffre les deux options."),
      task("r5", "Comparer prix libre et tarif unique à 8 €", "Tom"),
    ],
  },
];

export const PEOPLE: PresencePerson[] = [
  { id: "ines", name: "Inès Morvan", doing: "Lit Soirée d’ouverture" },
  { id: "tom", name: "Tom Achard", doing: "Dans Budget" },
  { id: "reviewer", name: "Relecteur", doing: "Vérifie l’orthographe", agent: true },
];

/** Un serveur d'exemple : il accepte tout, et une collègue y termine une tâche au bout de quelques secondes. */
export const sampleServer = (pages: readonly Page[]): Server => ({
  send: () => new Promise((done) => setTimeout(done, 400)),
  listen(tell) {
    if (!pages.length) return () => undefined;
    const done = (value: boolean) => ({ do: "tick" as const, page: "opening", block: "o5", done: value });
    const timer = setTimeout(() => tell({ change: done(true), title: "Inès a terminé une tâche", detail: "Relire le contrat de la compagnie du Ressac", undo: { label: "Rouvrir", change: done(false) } }), 7_000);
    return () => clearTimeout(timer);
  },
});
