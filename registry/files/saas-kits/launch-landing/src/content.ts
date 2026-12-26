import type { BillingPeriod, PricingPlan } from "@/components/sillage/interactions/pricing-switcher";
import type { StoryStep } from "@/components/sillage/interactions/scroll-story";
import { meanGap, RESIDUE } from "./color";

/** Tous les mots de la page sont ici, prix compris. Les autres fichiers n'en contiennent aucun. */
const PRICE = "149 €";

export const PAGE = {
  brand: "Étalon",
  nav: "Sur cette page",
  title: "Votre écran ment un peu",
  lead: "Étalon mesure de combien, puis corrige. Une minute, posé sur la vitre.",
  /** Ces quatre sections forment aussi le menu. */
  sections: {
    principle: { short: "Principe", title: "Comment il s’y prend" },
    proof: {
      short: "Preuve",
      title: "Le même fichier, sur le même écran",
      text: "À gauche, un écran de bureau sorti de sa boîte\u00a0: trop froid, les rouges éteints. À droite, le même après une mesure. L’image est dessinée par cette page, avec l’écart mesuré plus haut.",
    },
    pricing: {
      short: "Tarifs",
      title: "Le capteur, puis l’application",
      text: `Le capteur s’achète une fois, ${PRICE}. L’application qui corrige se prend au mois ou à l’année, et celle qui mesure est gratuite.`,
    },
    questions: { short: "Questions", title: "Avant de vous décider" },
  },
  sides: ["Votre écran", "Avec Étalon"],
  gap: "Écart moyen",
  closing: "Envoyez à l’impression ce que vous avez vraiment vu.",
  legal: "Étalon est un produit fictif, écrit pour ce modèle de page.",
} as const;

/** Ce que disent les boutons et la fenêtre, selon que l'on vend ou que l'on prévient. */
export interface Offer {
  call: string;
  note: string;
  title: string;
  /** `plan` : le nom de l'offre choisie dans la grille, s'il y en a une. */
  text: (plan: string | null) => string;
  send: string;
  sent: (email: string) => string;
}
export const OFFERS: Record<"open" | "soldout", Offer> = {
  open: {
    call: `Réserver, ${PRICE}`,
    note: "Livré en mars 2027. Débité à l’expédition.",
    title: "Réserver un capteur",
    text: (plan) => `${PRICE}, débités à l’expédition, en mars 2027.${plan ? ` Avec l’application ${plan}.` : ""}`,
    send: "Réserver",
    sent: (email) => `Un seul message partira vers ${email}, le jour où votre capteur sera prêt.`,
  },
  soldout: {
    call: "Être prévenu du prochain lot",
    note: "Premier lot épuisé en trois jours.",
    title: "Être prévenu du prochain lot",
    text: () => "Le premier lot est parti en trois jours. Le deuxième est prévu pour juin 2027.",
    send: "Me prévenir",
    sent: (email) => `Un seul message partira vers ${email}, le jour où le deuxième lot ouvrira.`,
  },
};
export const FORM = { email: "Adresse e-mail", example: "vous@exemple.fr", sending: "Envoi…", done: "C’est noté", failed: "L’envoi a échoué. Rien n’est parti, réessayez." };

const number = (v: number) => v.toLocaleString("fr-FR", { maximumFractionDigits: 1 });

export const STORY: StoryStep[] = [
  { id: "place", title: "Posez-le sur la vitre", text: "Chaque carré montre deux couleurs\u00a0: en haut celle du fichier, en bas celle que votre écran affiche." },
  { id: "read", title: "Il lit vingt-quatre couleurs", text: `Une minute, sans rien toucher. L’écart moyen de cet écran\u00a0: ${number(meanGap(0))}. Au-delà de 3, un client voit la différence sur papier.` },
  { id: "correct", title: "Il redresse les trois courbes", text: "Rouge, vert et bleu ne répondent pas pareil. La correction est écrite dans l’ordinateur, pas dans vos images." },
  { id: "show", title: "Les deux couleurs n’en font plus qu’une", text: `Écart restant\u00a0: ${number(meanGap(RESIDUE))}. Ce que vous validez à l’écran est ce qui sortira de la presse.` },
];

export const PLANS: PricingPlan[] = [
  { id: "notebook", name: "Carnet", audience: "Pour savoir où en est votre écran.", monthly: 0, yearly: 0, action: "Commencer", features: ["Mesure de l’écart", "Un écran", "Rappel tous les trois mois"] },
  { id: "studio", name: "Studio", audience: "Pour qui livre des images à d’autres.", monthly: 9, yearly: 7, action: "Choisir Studio", features: ["Correction écrite dans le système", "Trois écrans", "Épreuve de votre imprimeur", "Historique des mesures"] },
  { id: "fleet", name: "Parc", audience: "Pour une équipe devant des écrans différents.", monthly: 39, yearly: 31, action: "Choisir Parc", features: ["Trente écrans", "Même rendu d’un poste à l’autre", "Alerte quand un écran dérive", "Réponse sous un jour"] },
];

export const QUESTIONS = [
  { id: "screens", title: "Avec quels écrans fonctionne-t-il\u00a0?", content: "Les écrans d’ordinateur à dalle LCD ou OLED, sous macOS 13, Windows 11 et Linux. Pas les téléphones\u00a0: leur système refuse qu’on touche à leurs couleurs." },
  { id: "files", title: "Mes fichiers sont-ils modifiés\u00a0?", content: "Non. La correction vit dans le profil de l’écran. Retirez-la, et vos images s’affichent comme avant." },
  { id: "often", title: "À quelle fréquence faut-il recommencer\u00a0?", content: "Tous les trois mois. Un écran s’use et jaunit, assez lentement pour que l’on ne s’en aperçoive pas." },
  { id: "stop", title: "Et si j’arrête l’abonnement\u00a0?", content: "La dernière correction reste en place. Le capteur mesure toujours, seule la mise à jour s’arrête." },
  { id: "returns", title: "Puis-je le rendre\u00a0?", content: "Pendant trente jours, port compris, même ouvert. Au-delà, il est garanti cinq ans." },
];

export interface Reservation {
  email: string;
  /** L'offre choisie dans la grille, et sa facturation. Nulle si la personne vient d'un autre bouton. */
  plan: { id: string; period: BillingPeriod } | null;
  /** Vrai quand le lot est épuisé : c'est une demande d'alerte, pas une vente. */
  waiting: boolean;
}
/** Vers votre service d'envoi. Rejetez la promesse si rien n'est parti : son message s'affiche sous le champ. */
export type Reserve = (asked: Reservation) => Promise<void>;
