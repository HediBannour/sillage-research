export const PAGES = {
  space: "Général",
  people: "Membres",
  assistant: "Assistant",
  alerts: "Alertes",
  safety: "Sécurité",
  plan: "Offre et factures",
  close: "Quitter",
};
export type PageId = keyof typeof PAGES;

/**
 * Chaque réglage a son adresse, `#page/nom` : la recherche y mène, et votre support peut l'envoyer.
 * `words` : les mots des gens. Qui veut résilier doit trouver du premier coup.
 */
export const SETTINGS: readonly { id: `${PageId}/${string}`; label: string; words: string }[] = [
  { id: "space/name", label: "Nom de l’espace", words: "renommer, titre" },
  { id: "space/address", label: "Adresse de l’espace", words: "lien, url, domaine" },
  { id: "space/logo", label: "Logo", words: "photo, image, icône" },
  { id: "space/color", label: "Couleur", words: "marque, thème, charte" },
  { id: "people/invite", label: "Inviter quelqu’un", words: "ajouter, équipe, collègue" },
  { id: "people/list", label: "Rôles et droits", words: "permission, administrateur, retirer, membre" },
  { id: "assistant/tools", label: "Outils de l’assistant", words: "connexion, intégration, brancher" },
  { id: "assistant/memory", label: "Ce que l’assistant retient", words: "mémoire, oublier, données" },
  { id: "alerts/events", label: "Alertes, par mail ou dans l’application", words: "notification, message, prévenir" },
  { id: "alerts/quiet", label: "Silence la nuit", words: "ne pas déranger, horaire, soir" },
  { id: "safety/two-step", label: "Entrée en deux étapes", words: "double authentification, 2fa, mfa, mot de passe" },
  { id: "safety/devices", label: "Appareils ouverts", words: "session, déconnecter, téléphone perdu" },
  { id: "plan/bill", label: "Prochaine facture", words: "prix, abonnement, carte, paiement" },
  { id: "plan/invoices", label: "Factures passées", words: "reçu, pdf, comptabilité" },
  { id: "close/export", label: "Emporter une copie", words: "export, archive, sauvegarde, données" },
  { id: "close/transfer", label: "Transmettre l’espace", words: "propriétaire, donner, partir" },
  { id: "close/end", label: "Fermer l’espace", words: "supprimer, résilier, annuler, désabonner, arrêter" },
];

/** `#people/invite` : la page, puis le réglage à montrer. Une adresse inconnue ouvre la première page. */
export function placeOf(hash: string): { page: PageId; setting: string | null } {
  const page = hash.split("/")[0] ?? "";
  if (!Object.hasOwn(PAGES, page)) return { page: "space", setting: null };
  return { page: page as PageId, setting: SETTINGS.some((s) => s.id === hash) ? hash : null };
}
