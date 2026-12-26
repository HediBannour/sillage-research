# SaaS Kits

[Français](README.md)

Starter applications, built with the components of this repository. They run as they are, on sample data that reacts, and plug into your server in a single place.

| Folder | What it contains | Its door to your server |
| --- | --- | --- |
| `agent-control-room` | Agent tasks, trace, approvals, budget, memory | `engine`, described by `Engine` in `engine.ts` |
| `analytics-metrics` | Metrics, funnel, retention, customers, filters and export | `load`, described by `Load` in `source.ts` |
| `collaborative-workspace` | Linked pages and tasks, palette, presence, undo | `server`, described by `Server` in `server.ts` |
| `customer-onboarding` | A customer's first day: a sentence that makes the page, the account at the right time, first steps | `host`, described by `Host` in `host.ts` |
| `developer-platform` | Keys, live log, usage, invoice, documentation | `platform`, described by `Platform` in `platform.ts` |
| `launch-landing` | Launch page: WebGL glass, a story told by scrolling, proof, pricing | `reserve`, described by `Reserve` in `content.ts` |
| `workspace-settings` | Settings of a workspace: members and roles, assistant, security, invoices, closing | `desk`, described by `Desk` in `desk.ts` |

## Install

```bash
npx shadcn@latest add <account>/<repository>/en/kit-<name>
```

The exact command is on the page of each kit. Without `en/`, the kit arrives in French.

The files land in `components/sillage/kits/<name>/`, the components in `components/sillage/`. With Next.js, one page is enough: `import App from "@/components/sillage/kits/<name>/app"`.

## Plug it in

1. `app.tsx` is the entry point. With nothing else, it shows the sample data; `state` picks a situation: empty account, failure, offline.
2. Write the door of the kit: an object or a function, with the type given in the table. Create it outside the component, the screen keeps the first one it receives.
3. A rejected promise shows its message, and nothing else changes on screen. Your error messages are therefore read by your customers.
4. Delete `sample.ts`. Only `app.tsx` imports it: TypeScript shows you the two or three lines to remove.

The steps specific to each kit are in its `kit.json`, and on its page on the site.

The calculations live in files with no interface (`runs.ts`, `pages.ts`, `outbox.ts`, `billing.ts`, `people.ts`, `plan.ts`, `slots.ts`, `color.ts`), so they can be tested on their own.

## Verify

- `node scripts/check-kits.mjs` opens each kit in all its situations, on a computer and on a phone, then replays a full journey. `--langue=en` does it in English.
- `node scripts/check-cases.mjs kit-regie kit-etabli kit-relais kit-cadence kit-etalon kit-reglages kit-reglages-membre kit-escale` plugs them into servers that fail once, answer late and speak without warning.
- `scripts/tests/kits.test.mjs` verifies the calculations, and that the setup steps only quote names that exist.

<!-- fr: 903a7b9acbc6 -->
