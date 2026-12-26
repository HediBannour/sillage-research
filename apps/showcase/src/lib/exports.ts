import theme from "@craft/theme.css?raw";
import tokens from "@craft/tokens.css?raw";
import { tokensJson, type Mode } from "~/lib/tokens";

/** Les variables du dépôt, prêtes à emporter : le fichier lui-même, puis les deux formes que d'autres outils attendent. */
export const cssFile = tokens;

const WHERE = 'À coller après @import "tailwindcss", dans Tailwind CSS v4. Ses tailles et ses polices prennent ces valeurs.';
/** Les deux fichiers en un : les variables, puis leur pont vers Tailwind. */
export const tailwindFile = `/* ${WHERE} */\n${tokens.trim()}\n\n${theme.trim()}\n`;

export const jsonFile = (mode: Mode) => tokensJson(tokens, mode);
