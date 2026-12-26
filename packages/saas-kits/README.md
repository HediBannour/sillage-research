# SaaS Kits

[English](README.en.md)

Des applications de départ, montées avec les composants du dépôt. Elles tournent telles quelles, sur des données d'exemple qui réagissent, et se branchent à votre serveur par un seul endroit.

| Dossier | Ce qu'il contient | Sa porte vers votre serveur |
| --- | --- | --- |
| `agent-control-room` | Tâches d'agents, trace, accords, budget, mémoire | `engine`, décrit par `Engine` dans `engine.ts` |
| `analytics-metrics` | Mesures, entonnoir, rétention, clients, filtres et export | `load`, décrit par `Load` dans `source.ts` |
| `collaborative-workspace` | Pages et tâches liées, palette, présence, annulation | `server`, décrit par `Server` dans `server.ts` |
| `customer-onboarding` | Premier jour d'un client : une phrase qui fait la page, le compte au bon moment, premiers pas | `host`, décrit par `Host` dans `host.ts` |
| `developer-platform` | Clés, journal en direct, usage, facture, documentation | `platform`, décrit par `Platform` dans `platform.ts` |
| `launch-landing` | Page de lancement : verre WebGL, récit au défilement, preuve, tarifs | `reserve`, décrit par `Reserve` dans `content.ts` |
| `workspace-settings` | Réglages d'un espace : membres et rôles, assistant, sécurité, factures, fermeture | `desk`, décrit par `Desk` dans `desk.ts` |

## Installer

```bash
npx shadcn@latest add <compte>/<dépôt>/kit-<nom>
```

La commande exacte est sur la page de chaque kit. Avec `en/kit-<nom>`, il arrive en anglais.

Les fichiers arrivent dans `components/sillage/kits/<nom>/`, les composants dans `components/sillage/`. Sous Next.js, une page suffit : `import App from "@/components/sillage/kits/<nom>/app"`.

## Brancher

1. `app.tsx` est le point d'entrée. Sans rien, il montre les données d'exemple ; `state` choisit une situation : compte vide, panne, hors ligne.
2. Écrivez la porte du kit : un objet ou une fonction, avec le type indiqué dans le tableau. Créez-la hors du composant, l'écran garde la première qu'il reçoit.
3. Une promesse refusée affiche son message et rien d'autre ne change à l'écran. Vos messages d'erreur sont donc lus par vos clients.
4. Supprimez `sample.ts`. Seul `app.tsx` l'importe : TypeScript vous montre les deux ou trois lignes à retirer.

Les étapes propres à chaque kit sont dans son `kit.json`, et sur sa page du site.

Les calculs sont dans des fichiers sans interface (`runs.ts`, `pages.ts`, `outbox.ts`, `billing.ts`, `people.ts`, `plan.ts`, `slots.ts`, `color.ts`), donc testables seuls.

## Vérifier

- `node scripts/check-kits.mjs` ouvre chaque kit dans toutes ses situations, sur ordinateur et sur téléphone, puis rejoue un parcours complet. `--langue=en` le fait en anglais.
- `node scripts/check-cases.mjs kit-regie kit-etabli kit-relais kit-cadence kit-etalon kit-reglages kit-reglages-membre kit-escale` les branche sur des serveurs qui échouent une fois, répondent tard et parlent sans prévenir.
- `scripts/tests/kits.test.mjs` vérifie les calculs, et que la mise en route ne cite que des noms qui existent.
