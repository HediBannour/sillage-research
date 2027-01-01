# Pour un agent qui travaille dans ce dépôt

Sillage Research est un catalogue de pièces à copier : composants React, transitions CSS, démos, sites SaaS, pages, kits, moteurs et skills. Le site qui les montre est dans `apps/showcase`. Pour **prendre** une pièce plutôt que d'en modifier une, lire [`llms.txt`](llms.txt).

## Démarrer

```bash
pnpm install
pnpm dev      # le site, sur http://localhost:4173 (pnpm dev:en pour l'anglais)
pnpm check    # tous les contrôles sans navigateur
```

## Où sont les choses

| Dossier | Ce qu'il contient |
|---|---|
| `packages/ui/<famille>/<nom>.tsx` | Un composant. Sa fiche est à côté : `<nom>.meta.json` |
| `packages/ui/lib`, `packages/ui/hooks` | Ce que plusieurs composants partagent |
| `packages/ui/labels.en.ts` | Les textes d'interface des composants, en anglais |
| `en/` | L'anglais de tout le reste : un dictionnaire par sujet, les documents du site, les skills |
| `packages/saas-sites/<nom>/page.tsx` | Un site SaaS du hero au pied de page. Sa fiche est à côté : `site.json`. Les briques communes sont dans `kit/` |
| `packages/pages/<nom>/page.tsx` | Une page entière, avec sa propre palette. Sa fiche est à côté : `page.json` |
| `apps/showcase/src/demos/<nom>.demo.tsx` | La scène, les réglages et l'exemple copié |
| `apps/showcase/cases`, `scripts/cases` | Les situations limites, et ce qu'on y attend |
| `craft/` | Les variables, les règles de mouvement, ce qui est refusé, les transitions |
| `skills/<domaine>/<nom>/` | `SKILL.md` et `eval.json` |
| `scripts/` | Le générateur du catalogue et les contrôles |

## Ce qui ne se modifie pas à la main

`registry.json`, `registry/`, `llms.txt`, `llms-full.txt`, `THIRD_PARTY_LICENSES.md`, `docs/SAAS_100_PLAN.md`, `packages/ui/index.ts`, `en/llms.txt`, les `README` des familles dans les deux langues, les scripts et les fichiers d'exemple de `en/skills/`, et dans les deux README de la racine ce qui est entre deux balises. `pnpm catalog` les écrit. Après avoir touché une pièce, une fiche ou un skill, le lancer.

## Les règles qui surprennent

- **Aucune dépendance dans `packages/ui`.** React, `../lib`, `../hooks`, rien d'autre.
- **Aucun texte affiché hors de `LABELS`.** Son anglais va dans `labels.en.ts`, sinon `pnpm catalog` s'arrête.
- **Tout existe en deux langues.** Un texte français ajouté ou retouché attend son anglais, commentaires compris : `pnpm english` dit dans quel fichier l'écrire.
- **Aucune couleur, durée ou courbe en dur.** Tout vient de `craft/tokens.css`. Ce que la personne choisit est en `mark`, ce qu'elle lit en `ink`.
- **Le `className` de l'utilisateur gagne.** Une taille de départ s'écrit `[:where(&)]:w-80`.
- **Rien d'inventé.** Pas de statistique sans source, pas de témoignage, pas de « Lorem ipsum ». Une donnée d'exemple se voit comme telle.
- **Commentaires en français, courts, sur le pourquoi.** Code, props et noms de fichiers en anglais.

La liste complète est dans [`CONTRIBUTING.fr.md`](CONTRIBUTING.fr.md). Ce qui ferait rejeter une interface est dans [`craft/anti-slop.md`](craft/anti-slop.md).

## Vérifier

| Vous avez touché | Lancez |
|---|---|
| Un composant | `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm check:copies <nom>`, `pnpm check:cases <scène>`, puis, le site servi, `pnpm check:alive <famille>` |
| Une couleur ou une variable | `pnpm check:tokens` |
| Un skill | `pnpm check:skills` |
| Un site de `packages/saas-sites` | `pnpm typecheck`, `pnpm test`, `pnpm build`, puis, le site servi, `node scripts/check-sites.mjs --only=<nom>`, et la même avec `--lecture`. Une brique du `kit` touche les cent |
| Une page de `packages/pages` | `pnpm typecheck`, `pnpm build`, puis, le site servi, `node scripts/check-futures.mjs --only=<nom>`, et la même avec `--safari` |
| Un texte, une fiche, un document | `pnpm check:english`, `pnpm check:typo` |
| Le site | `pnpm build`, `pnpm check:pages`, puis `pnpm check:all` avec Chrome |

Un contrôle qui n'a pas tourné n'est pas vert : dire lequel, et pourquoi. Ne pas affaiblir un test pour qu'il passe.

## Ce qui demande l'accord d'une personne

Publier, pousser, déployer, ajouter une dépendance, accepter une licence autre que MIT, ISC, BSD ou Apache 2.0, relancer `node scripts/bench.mjs` : il consomme un abonnement.
