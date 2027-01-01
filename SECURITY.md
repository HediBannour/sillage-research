# Security

[Français](SECURITY.fr.md)

## Report a vulnerability

Open the **Security** tab of this repository, then “Report a vulnerability”. The message stays private, between you and the maintainers. Please don't describe the vulnerability in a public discussion before it is fixed.

Say what is affected, how to reproduce it, and what someone could do with it. An idea for a fix is welcome, never required. French or English.

## What is covered

| Part | What we care about first |
|---|---|
| `packages/ui`, `packages/saas-kits` | Text coming from a model or a person that gets executed, a link that leads where it shouldn't |
| `apps/showcase` | The published site and the headers that protect it |
| `packages/telemetry` | The counter: an address that is kept, a limit that is bypassed, a person who is recognized |
| `packages/mcp` | A file read outside the catalog, an answer that would make the agent act |
| `skills/` | A script or an instruction that would do more than its sheet says |
| `registry/` | A file installed on someone's machine that isn't the one in the repository |

## Supported versions

Only the `main` branch receives fixes.

**A copied piece does not update itself.** When a security fix touches a piece, [CHANGELOG.md](CHANGELOG.md) names it under “Sécurité” (the changelog is in French): take it again, with “Copy Code” or with the shadcn command and `--overwrite`.

<!-- fr: dd82ee6e2a0e -->
