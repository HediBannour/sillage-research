# Serveur MCP

[English](README.en.md)

Il donne le catalogue à Claude, ChatGPT, Codex, Cursor ou tout client MCP. Gratuit, sans compte ni clé. Cinq outils, tous en lecture : aucun n'écrit dans votre projet.

| Outil | Ce qu'il rend |
| --- | --- |
| `catalog_overview` | Les familles, leur nombre de pièces, les règles communes |
| `search_catalog` | Les pièces qui répondent à un besoin, décrit en français ou en anglais |
| `get_item` | Une pièce : sa fiche (`sheet`), son code avec ses variables de style (`code`) ou sa consigne (`prompt`) |
| `get_saas_site` | Un site SaaS entier : l'analyse de ce qui le fait tenir (`breakdown`), sa consigne (`prompt`) ou la page en un seul fichier (`code`) |
| `get_prompt` | La consigne d'une pièce ou d'un site, prête à confier à un agent |

Tous prennent `lang: "en"`, sauf `catalog_overview` : fiches, textes d'interface et commentaires du code arrivent en anglais.

Un ensemble (`set-assistant`, `set-dashboard`…) réunit les pièces d'un même écran : `search_catalog` avec `family: "sets"` les liste. `family: "saas"` liste les sites.

Un fichier trop long pour une réponse arrive en plusieurs fois : chacune dit à quelle ligne reprendre, avec `from`.

La recherche est celle du site : `search.mjs`, le même fichier pour les deux. Elle rapproche le français et l'anglais, corrige une faute de frappe, et dit quand un mot ne donne rien.

## Par l'adresse du site

Le site répond lui-même, sur `/mcp` en français et sur `/en/mcp` en anglais. Rien à installer.

**Claude Code**. `--scope user` le rend disponible dans tous vos projets : sans lui, il n'existerait que dans ce dossier.

```bash
claude mcp add --transport http sillage --scope user https://sillageresearch.com/mcp
```

**Codex**, et l'application ChatGPT de bureau, qui lit le même réglage

```bash
codex mcp add sillage --url https://sillageresearch.com/mcp
```

**Cursor**, dans `.cursor/mcp.json`

```json
{ "mcpServers": { "sillage": { "url": "https://sillageresearch.com/mcp" } } }
```

**Claude** et **ChatGPT**, dans un navigateur : ajouter un connecteur avec cette adresse, sans connexion. Les étapes sont sur la page `/mcp` du site, celle qui s'ouvre quand on y va avec un navigateur.

Il ne garde ni demande, ni adresse, ni journal. Il reçoit les mots cherchés et le nom des pièces prises, jamais votre code.

En développement, `pnpm dev` y répond aussi : `http://localhost:4173/mcp`.

## Depuis une copie du dépôt

Le même serveur, sur votre machine et sans réseau. À la racine, après `pnpm install`. Il lit `registry/`, à côté de lui : une pièce ajoutée se voit après `pnpm catalog`, sans le relancer.

**Claude Code**

```bash
claude mcp add --scope user sillage -- node "$PWD/packages/mcp/server.mjs"
```

**Codex**

```bash
codex mcp add sillage -- node "$PWD/packages/mcp/server.mjs"
```

**Cursor**, dans `.cursor/mcp.json`, avec le vrai chemin :

```json
{
  "mcpServers": {
    "sillage": {
      "command": "node",
      "args": ["/chemin/vers/sillage-research/packages/mcp/server.mjs"]
    }
  }
}
```

Pour qu'il parle anglais, consignes comprises, ajouter `--lang en` ou définir `SILLAGE_LANG=en`. Pour lire un registre publié plutôt que celui du disque, ajouter `--registry https://votre-site/registry` ou définir `SILLAGE_REGISTRY`.

## Essayer

> Cherche dans sillage de quoi faire valider une action par une personne, puis ajoute-le à la page des remboursements.

Les vérifications parlent au vrai serveur : `node --test scripts/tests/mcp.test.mjs scripts/tests/site-mcp.test.mjs`. `pnpm --filter @sillage/mcp check` lance en plus le site construit dans le moteur de Cloudflare, sur votre machine et sans compte, puis lui parle comme un agent.

## Les fichiers

| Fichier | Rôle |
| --- | --- |
| `tools.mjs` | Les cinq outils, communs aux deux entrées |
| `site.mjs` | L'entrée du site : une adresse par langue, et les pages web admises |
| `server.mjs`, `disk.mjs` | L'entrée sur une machine, qui lit le disque |
| `search.mjs`, `catalog.mjs`, `words.mjs` | La recherche, la lecture du registre, les textes dans les deux langues |

## Dépendances

`@modelcontextprotocol/server` (Apache-2.0) et `zod` (MIT). Rien d'autre.
