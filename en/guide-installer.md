# Install a piece

One file to copy, or one command: both paths lead to the same result, in a React 19 project with Tailwind CSS v4.

## Choose your path

| | Copy the file | Run the command |
| --- | --- | --- |
| You need | React 19 and Tailwind CSS v4 | The same, and a `components.json` |
| You get | A single file, with its variables | A `components/sillage/` folder, its helpers, and the variables in your stylesheet |
| Best for | One or two pieces | Several pieces, a set, a kit |

## Copy the file

1. On the piece's page, adjust it, then press **Copy Code**.
2. Paste everything into a new file, for example `components/border-beam.tsx`.
3. Import it. The example, with your settings, is written at the top of the file.

## Run the command

```bash
npx shadcn@latest init   # once, if the project has no components.json
npx shadcn@latest add HediBannour/sillage-research/en/border-beam
```

The command reads the repository on GitHub: it takes Git, and nothing else. To pin a version, add it at the end: `en/border-beam#v0.1.0`.

| You add | It lands in |
| --- | --- |
| A component, an effect, a chart | `components/sillage/<family>/` |
| What several pieces share | `lib/sillage/` and `hooks/sillage/` |
| A transition | `sillage/transitions/<name>.css`, to import once |
| A kit | `components/sillage/kits/<name>/` |
| A skill | `.claude/skills/<name>/` |
| The variables used | Your stylesheet, in `@layer base` |

The folders follow the aliases of your `components.json`. Nothing lands outside a `sillage` folder, except a skill: none of your files is replaced.

## Your colors

In a shadcn project, one line is enough: the pieces take its colors and its corner radius.

```bash
npx shadcn@latest add HediBannour/sillage-research/en/sillage-shadcn
```

Elsewhere, set your color in your stylesheet. Your rules always win over those of the pieces, and a later install leaves them alone.

```css
:root {
  --sr-mark: #1f5f4a;      /* what the person chooses, holds or starts */
  --sr-on-mark: #ffffff;   /* what is written on it */
}
.dark {
  --sr-mark: #7fd0b0;
  --sr-on-mark: #06120d;
}
```

The site's “Your brand” panel works out these four values from one color, and adjusts it when it would not be readable.

## Light and dark

In your project, a piece is light by default and dark under the `.dark` class, like shadcn. For a single area, `data-mode="dark"` or `data-mode="light"` on any container. In every case, `color-scheme` follows, and so do the browser's fields and scrollbars.

## Size, position and attributes

`className` goes to the root and wins over the original size: `className="w-full max-w-md"` is enough. `style`, `ref`, `id`, `data-*` and `aria-*` go there too.

## Your words

Interface texts are in English at the `en/<name>` address, the one every command on this site uses. For French, install `<name>` on its own, or choose “French” above the code before copying. A skill follows the same rule: under `en/<name>` its method is in English, in the same folder. For any other language, the `labels` prop replaces the texts one by one, and `locale` sets numbers and dates.

## With Next.js

Each file starts with `"use client"`: a server page can render it directly. A function, such as `onChange`, must come from a client component: Next.js cannot send it from the server.

## Update

A copied piece does not change by itself. The repository's changelog says which ones to take again, and why.

```bash
npx shadcn@latest add HediBannour/sillage-research/en/border-beam --diff        # what would change
npx shadcn@latest add HediBannour/sillage-research/en/border-beam --overwrite   # do it, your own edits included
```

## When it doesn't work

| You see | Why | What to do |
| --- | --- | --- |
| A piece with no styling | The project is on Tailwind v3 | Move to v4: the classes use its syntax |
| “Module not found: @/components…” | The `@` alias does not exist | Declare it in `tsconfig.json` and in the build tool |
| An invisible effect | Its parent has neither height nor position | `relative` and a height on the parent |
| Nothing moves | The system asks for less motion | That is intended: the information stays, the animation stops |
| The command does not know the address | An old CLI, or no Git | Write `shadcn@latest`, install Git |
| A cramped kit | It is made for the whole page | Show it alone, not inside a layout |

```prompt
Install a Sillage Research piece in this project, without breaking anything.

1. Read package.json: it takes React 19 and Tailwind CSS v4. Otherwise, stop and say what is missing. Do not upgrade any version without my approval.
2. If there is a components.json, install with the command: npx shadcn@latest add HediBannour/sillage-research/en/<name>. Otherwise, ask me whether I would rather copy the file.
3. If the project already has shadcn colors, also add en/sillage-shadcn. Otherwise, offer to set --sr-mark and --sr-on-mark on :root, in my stylesheet. Do not edit the installed files for that.
4. Place the piece where I ask you to, with my real data. Do not invent any name, number or testimonial.
5. Check in a real browser: light, dark, 320 px wide, keyboard only. Say what you could not check.
```

<!-- fr: 227b506175ce -->
