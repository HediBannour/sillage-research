import { catalog } from "~/lib/catalog";
import { BASE } from "~/lib/lang";
import { MCP_URL } from "~/lib/mcp";

export interface Answer {
  question: string;
  /** Se suffit à elle-même : un moteur la cite sans la page autour. La première phrase répond. */
  answer: string;
  /** Où aller ensuite. */
  more?: { label: string; href: string };
}

const { counts } = catalog;

/** Les questions de l'accueil. La page les affiche, et scripts/build-pages.mjs les redit aux moteurs : un seul texte pour les deux. */
export const faq: readonly Answer[] = [
  {
    question: "Qu’est-ce que Sillage Research\u00a0?",
    answer: `Une collection gratuite et open source pour construire des interfaces\u00a0: ${counts.components} composants React, ${counts.transitions} transitions CSS, ${counts.demos} démos commentées, ${counts.saas} sites SaaS complets, ${counts.pages} pages web entières, ${counts.kits} kits SaaS, ${counts.engines} moteurs comparés et ${counts.skills} skills pour agents IA. Chaque pièce se copie en code ou en prompt, ou se prend par un serveur MCP.`,
  },
  {
    question: "Est-ce gratuit, même pour un projet vendu\u00a0?",
    answer: "Oui. Tout le code du dépôt est sous licence MIT\u00a0: vous pouvez le modifier, le vendre et le republier, en gardant la notice de licence. Les moteurs cités gardent la leur\u00a0; un seul, Remotion, devient payant au-delà de trois salariés.",
    more: { label: "La licence", href: "/LICENSE.txt" },
  },
  {
    question: "Est-ce une alternative aux bibliothèques d’interface payantes\u00a0?",
    answer: "Oui, une alternative 100\u00a0% gratuite et open source, sous licence MIT, avec un serveur MCP intégré. Magic UI Pro, Aceternity UI Pro et Motion+ coûtent de 199 à 399\u00a0$ en une fois, prix relevés le 23 décembre 2026, et les deux premiers interdisent de redistribuer leur code source. En échange, Sillage Research n’a ni équipe de support, ni tutoriels.",
    more: { label: "Le comparatif", href: `${BASE}/#compare` },
  },
  {
    question: "Comment le brancher à Claude, ChatGPT, Codex ou Cursor\u00a0?",
    answer: `Ajoutez l’adresse ${MCP_URL} comme serveur MCP dans votre outil. Dans Claude Code, une commande suffit\u00a0: claude mcp add --transport http sillage --scope user ${MCP_URL}. Votre agent cherche alors une pièce et prend son code lui-même.`,
    more: { label: "Les étapes, outil par outil", href: `${BASE}/mcp` },
  },
  {
    question: "Faut-il un compte ou une clé API\u00a0?",
    answer: "Non. Le site, les fiches à installer et le serveur MCP répondent sans compte, sans clé et sans abonnement. Le serveur est en lecture seule et ne garde aucune demande.",
  },
  {
    question: "Avec quoi les composants fonctionnent-ils\u00a0?",
    answer: `React 19 et Tailwind CSS v4, dans Next.js comme dans Vite. Presque aucun composant ne demande d’autre paquet, et les transitions sont du CSS seul. Navigateurs\u00a0: ${catalog.browsers}.`,
    more: { label: "Le guide d’installation", href: `${BASE}/guides/installer` },
  },
  {
    question: "Les pages en 3D ralentissent-elles un site\u00a0?",
    answer: "Une scène ne se charge que lorsqu’on l’affiche, s’arrête dès qu’elle quitte l’écran, et ne dessine jamais plus de deux pixels par point. Si la personne demande moins de mouvement, elle reste immobile. Chacune a été mesurée à 50 images par seconde au moins, sur la puce graphique d’un ordinateur portable.",
  },
  {
    question: "Un agent IA peut-il lire tout le catalogue\u00a0?",
    answer: "Oui. Le fichier llms.txt décrit chaque pièce en une ligne, et llms-full.txt donne leurs fiches complètes. Le même catalogue existe en français et en anglais.",
    more: { label: "llms.txt", href: `${BASE}/llms.txt` },
  },
];
