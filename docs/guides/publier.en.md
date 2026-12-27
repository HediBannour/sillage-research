# Publish your copy

[Français](publier.md)

From the copy on your machine to the public repository, then to the site online. Two free accounts are enough: GitHub, and a file host. Cloudflare Pages is used as the example.

## 1. Say where the repository is

```bash
pnpm catalog --repo your-account/sillage-research
```

The address is written in `sillage.config.json`, then in every install command. Do it before the first push: while it is missing, the GitHub checks stop on it.

## 2. Say who publishes

The lines of `publisher`, in `sillage.config.json`, fill the “Legal and data” page: name, address, contact, X account (`xHandle`, without the at sign), host. The contact and the X account also show at the bottom of every page. What is mandatory depends on the country, and on whether you publish as a professional. To stay anonymous, where the law allows it, set `anonymous` to `true` and leave the name and address empty: the page says so.

In the same file, `agentLogos` decides on the Claude and ChatGPT logos of the “Try MCP” button. They are trademarks: [Anthropic](https://www.anthropic.com/legal/trademark-guidelines) and [OpenAI](https://openai.com/brand/) ask for their approval before anyone shows them. Without that approval, set `false`: the button keeps its words. The GitHub logo is allowed for a link to your repository.

## 3. Set up GitHub

| Where | What | Why |
|---|---|---|
| Settings, Advanced Security | Enable “Private vulnerability reporting” | `SECURITY.md` and the code of conduct send people there |
| Issues, Labels | Create the label `navigateur` | Put on a pull request, it starts the trials in a real Chrome |
| Settings, Social preview | Upload `docs/images/social.jpg` | The image shown when someone shares the repository |
| Next to “About” | The address of the site and the topics: `react`, `tailwindcss`, `shadcn`, `ai-agents`, `mcp` | That is how people find the repository |

## 4. Put the site online

The site is made of files, one per page: no server to look after.

```bash
pnpm catalog --site https://sillageresearch.com   # the public address, without a trailing slash
pnpm build
npx wrangler@4 login
npx wrangler@4 pages project create sillage-research --production-branch main
npx wrangler@4 pages deploy apps/showcase/dist --project-name sillage-research
```

Run by an AI agent, the `pages project create` command heads for Workers and stops on an error. Have it add `--force`, for that command only.

The last command gives the address of the site. If Cloudflare picked another one, run `pnpm catalog --site` again with the right one, then `pnpm build` and `pages deploy`: the installable sheets, the sitemap and the share images carry this address.

To publish on every push, connect the repository from the dashboard: Workers & Pages, Create, Pages, Connect to Git. Command `pnpm build`, folder `apps/showcase/dist`, nothing else: the Node version is read from `.nvmrc`. The three possible settings are in [`.env.example`](../../.env.example), all optional.

With another host, check two things. `/effects/border-beam` must return the file `effects/border-beam.html`, and an unknown address must return `404.html` with the status 404. Only Cloudflare reads the `_headers` file: its security and cache rules have to be copied over.

### The MCP server of the site

`pnpm build` adds two files to `dist`: `_worker.js`, which answers agents on `/mcp` and `/en/mcp`, and `_routes.json`, which only wakes it for those two addresses. There is nothing to set. The free plan accepts 100,000 requests a day; the other pages are plain files and do not count.

To keep a single machine from using them all up, the free plan offers one rate limiting rule. In the dashboard of the domain, “Security rules”, “Create rule”, “Rate limiting rules”: address containing `/mcp`, twenty requests per IP in ten seconds, then block. The domain has to be on Cloudflare.

On a host that only serves files, the site works without this server. The `/mcp` page says so, and the one in [`packages/mcp`](../../packages/mcp/README.en.md) still runs on a machine.

### Search and AI crawlers

The site's `robots.txt` lets them all in, names those of the main agents, and points them to `sitemap.xml` and `llms.txt`. Cloudflare can stop them before that: in the dashboard of the domain, “Security”, “Settings”, “Bot traffic”, “AI Crawler and Agent access policies”, check that Search, Agents and Training are on Allow. Leave “Enable Bot Preference Sync” off: turned on with a blocking rule, it writes its own refusals at the top of the file.

## 5. Check, once online

- [ ] `npx shadcn@latest registry validate your-account/sillage-research` answers “Registry is valid”.
- [ ] In an empty project, `npx shadcn@latest add your-account/sillage-research/en/border-beam` installs the piece.
- [ ] A link pasted in a messaging app shows a title and an image.
- [ ] On the `/en/mcp` page, “Search” returns an answer; then the Claude Code command shown next to it works.
- [ ] A made-up address leads to “Page not found”.
- [ ] The “Legal and data” page says who publishes.
- [ ] `/robots.txt` is the one from the repository, with no line added at the top.
- [ ] In Search Console, `sitemap.xml` is read, in both languages.

## 6. Number a version

In [CHANGELOG.md](../../CHANGELOG.md), give a number to what is listed under “À venir” (coming next), then set the tag of the same name, `v0.1.0` for example. People can then install a precise version: `border-beam#v0.1.0`.

## 7. Count visits, if you want to

The “Live” section shows `Demo Mode` and sample figures while no counter is connected. For real figures, with no cookie and no IP address stored, follow [`packages/telemetry`](../../packages/telemetry/README.en.md).

<!-- fr: 5dbe5aa10d99 -->
