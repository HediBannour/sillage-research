# MCP server

[Français](README.md)

It gives the catalog to Claude, ChatGPT, Codex, Cursor or any MCP client. Free, with no account and no key. Five tools, all read-only: none of them writes to your project.

| Tool | What it returns |
| --- | --- |
| `catalog_overview` | The families, how many pieces each one holds, the rules they share |
| `search_catalog` | The pieces that answer a need, described in French or in English |
| `get_item` | One piece: its sheet (`sheet`), its code with its style variables (`code`) or its instructions (`prompt`) |
| `get_saas_site` | A whole SaaS site: the breakdown of what makes it work (`breakdown`), its instructions (`prompt`) or the page in a single file (`code`) |
| `get_prompt` | The instructions of a piece or a site, ready to hand to an agent |

They all take `lang: "en"`, except `catalog_overview`: sheets, interface texts and code comments arrive in English.

A set (`set-assistant`, `set-dashboard`…) brings together the pieces of one screen: `search_catalog` with `family: "sets"` lists them. `family: "saas"` lists the sites.

A file too long for one answer comes in several: each one says at which line to resume, with `from`.

The search is the one of the site: `search.mjs`, the same file for both. It brings French and English together, corrects a typo, and says when a word finds nothing.

## Through the address of the site

The site answers by itself, on `/en/mcp` in English and on `/mcp` in French. Nothing to install.

**Claude Code**. `--scope user` makes it available in all your projects: without it, the server would only exist in this folder.

```bash
claude mcp add --transport http sillage --scope user https://sillageresearch.com/en/mcp
```

**Codex**, and the ChatGPT desktop app, which reads the same setting

```bash
codex mcp add sillage --url https://sillageresearch.com/en/mcp
```

**Cursor**, in `.cursor/mcp.json`

```json
{ "mcpServers": { "sillage": { "url": "https://sillageresearch.com/en/mcp" } } }
```

**Claude** and **ChatGPT**, in a browser: add a connector with this address, without signing in. The steps are on the `/en/mcp` page of the site, the one that opens when you go there with a browser.

It keeps no request, no address and no log. It receives the words searched for and the names of the pieces taken, never your code.

In development, `pnpm dev:en` answers there too: `http://localhost:4173/en/mcp`.

## From a copy of the repository

The same server, on your machine and without a network. At the root, after `pnpm install`. It reads `registry/`, right next to it: a piece you add shows up after `pnpm catalog`, without restarting the server.

**Claude Code**

```bash
claude mcp add --scope user sillage -- node "$PWD/packages/mcp/server.mjs" --lang en
```

**Codex**

```bash
codex mcp add sillage -- node "$PWD/packages/mcp/server.mjs" --lang en
```

**Cursor**, in `.cursor/mcp.json`, with the real path:

```json
{
  "mcpServers": {
    "sillage": {
      "command": "node",
      "args": ["/path/to/sillage-research/packages/mcp/server.mjs", "--lang", "en"]
    }
  }
}
```

`--lang en` makes it speak English, instructions included; setting `SILLAGE_LANG=en` does the same. To read a published registry rather than the one on disk, add `--registry https://your-site/registry` or set `SILLAGE_REGISTRY`.

## Try it

> Look in sillage for a way to have a person approve an action, then add it to the refunds page.

The tests talk to the real server: `node --test scripts/tests/mcp.test.mjs scripts/tests/site-mcp.test.mjs`. `pnpm --filter @sillage/mcp check` also starts the built site in the Cloudflare engine, on your machine and without an account, then talks to it as an agent would.

## The files

| File | Role |
| --- | --- |
| `tools.mjs` | The five tools, shared by both entrances |
| `site.mjs` | The entrance of the site: one address per language, and the web pages allowed in |
| `server.mjs`, `disk.mjs` | The entrance on a machine, which reads the disk |
| `search.mjs`, `catalog.mjs`, `words.mjs` | The search, the reading of the registry, the texts in both languages |

## Dependencies

`@modelcontextprotocol/server` (Apache-2.0) and `zod` (MIT). Nothing else.

<!-- fr: 67e4409d8177 -->
