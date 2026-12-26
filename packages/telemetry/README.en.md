# Live counter

[Français](README.md)

Who is here, where, right now: a Cloudflare Worker and a Durable Object, designed for the free plan. The site shows `Demo Mode` for as long as nothing is connected.

## What is counted

| Shown | What it really is |
| --- | --- |
| Online now | The tabs that are open and visible. A tab hidden for two minutes no longer counts. |
| Visitors this month | The browsers that came at least once since the 1st of the month, in universal time. |
| Since launch | The sum of the months. Someone who came three months in a row counts three times. |

These are orders of magnitude, not a certified audience measurement. A private window counts again on every visit, and a malicious script can inflate the total: nothing identifies visitors, so nothing makes it possible to deduplicate them for certain. Twenty connections per minute and per address slow a script down; several addresses get past it.

## What is kept

- Per month: one number.
- Per month and per city: the country, the city, a position rounded to the degree (about a hundred kilometers) and a number. Erased after thirteen months.
- A city is only named, and an arrival only shown there on the globe, from three visitors in the month.

The IP address is never written, neither in the database nor in the logs of this code. The Worker reads the city in `request.cf`, then sends the object that writes a brand new request, with none of the visitor's headers. On the device, a single value: the month of the last visit counted. With “Do Not Track” or Global Privacy Control, the page reads the totals and stays out of the count.

Cloudflare, like any host, sees the addresses go by. And depending on your country, even an anonymous counter may call for a notice or for consent: check before you publish.

## Try it on your machine

No account needed. The first start downloads `wrangler`.

```bash
pnpm --filter @sillage/telemetry dev
```

Then, in a second terminal, the site connected to it:

```bash
VITE_TELEMETRY_URL=http://localhost:8787 pnpm dev:en
```

To verify the Worker from end to end, with forty fake browsers:

```bash
pnpm --filter @sillage/telemetry check
```

## Put it online, for free

You need a free Cloudflare account. No bank card is asked for in what follows.

**1. The site.** Put it online first: the commands are in [Publish your copy](../../docs/guides/publier.en.md).

**2. The counter.** In `packages/telemetry/wrangler.toml`, `ALLOWED_ORIGINS` allows <https://sillageresearch.com>. A copy of the project puts the address of its own site there, without a trailing slash. Then:

```bash
cd packages/telemetry && npx wrangler@4 deploy
```

The command gives the address of the Worker, for example `https://sillage-pulse.your-account.workers.dev`.

**3. Connect them.** The site reads the address when it is built:

```bash
cd ../..
VITE_TELEMETRY_URL=https://sillage-pulse.your-account.workers.dev pnpm build
npx wrangler@4 pages deploy apps/showcase/dist --project-name sillage-research
```

The `Demo Mode` badge disappears.

If the site is published from GitHub on every push, that address goes in a variable of the Pages project, `VITE_TELEMETRY_URL`. The Worker itself is published separately, with the command of step 2.

## What the free plan allows

Limits published by Cloudflare, read in December 2026. They change: [official page](https://developers.cloudflare.com/durable-objects/platform/pricing/).

| Daily limit | What this counter uses |
| --- | --- |
| 100,000 requests | One per page opened. The announcements sent to browsers don't count. |
| 100,000 rows written | Four at most per visitor and per month. |
| 5 million rows read | About ten per page opened, plus 160 every thirty seconds at most for the cities shown. |
| 13,000 GB-s of compute | Next to nothing: the object sleeps between two arrivals, and answers `ping` without waking up. |

Beyond that, the counter stops until midnight in universal time and the site carries on without it. The free plan doesn't bill for overage. The limit per address changes nothing here: a refused connection also counts as a request.

## The files

| | |
| --- | --- |
| `src/worker.ts` | The entry point, and the `Pulse` object that holds the connections and the database |
| `src/rules.ts` | The rules: months, origins, rounding of positions |
| `src/client.ts` | The browser side, with no library |
| `src/protocol.ts` | The messages exchanged |
| `check.mjs` | The tests, on your machine |

<!-- fr: e48b57afb721 -->
