# AstroStudium

An Astro theme for study notes: lectures, exercises, homework series and labs on one site. The design is its own: a digital textbook with short URLs and one overview page per module.

## Features

- **Reads like a textbook.** Serif reading text, calm colors, light and dark mode, formulas with KaTeX, printable articles.
- **Short URLs.** An article inside a module gets `/<module>/<article>/` no matter how deep its folder is. Old URLs redirect. Folders without text of their own redirect to the matching spot on the module page.
- **One page per module.** The module page lists everything the module offers (Skript, Übung, Hausaufgaben, Praktikum, documents) with topics and descriptions. A slim contents column on articles shows the same list, a table of contents on the right follows the headings.
- **Start page** with search, the newest documents (pages with a `datum`) and all modules grouped by area.
- **Boxes with fixed meanings and colors** that match the LaTeX scripts of eskopp/Skripte (see Boxes).
- Previous and next links, related topics, breadcrumbs, skip link and keyboard friendly menus.
- Full text search with [Pagefind](https://pagefind.app), built automatically.

## Requirements

Astro 7 and Node 22 or newer.

## Install

```bash
npm install --allow-git=all astro github:eskopp/AstroStudium
```

Recent npm versions (seen with npm 12) block Git dependencies by default, so the `--allow-git=all` flag is needed. To make it permanent for a project, add `allow-git=all` to its `.npmrc`. The package is not on the npm registry yet.

## Setup

`astro.config.mjs`:

```js
import { defineConfig } from 'astro/config';
import astrostudium from 'astrostudium';

export default defineConfig({
  integrations: [
    astrostudium({
      name: 'My Studies',
      menu: [
        {
          label: 'Studies',
          children: [
            { label: 'Physics', href: '/physik/' },
            { label: 'Mathematics', href: '/mathematik/' },
          ],
        },
        { label: 'Labs', href: '/praktika/' },
      ],
    }),
  ],
});
```

`src/content.config.ts`:

```ts
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { docsSchema } from 'astrostudium/content';

const docs = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/docs' }),
  schema: docsSchema,
});

export const collections = { docs };
```

The integration adds the start page and all content routes, the styles, math and callout support and the search index. Put a `favicon.svg` into `public/`.

## Content structure

All content lives in `src/content/docs`. Folders are levels of the navigation. Every folder needs an `index.md` with a title.

```
src/content/docs/
  physik/                    area, shown in the header menu
    index.md
    mechanik/                module, one overview page
      index.md
      skript/                category "Skript"
        index.md
        bezugssysteme/
          index.md
          inertialsysteme.md
      uebung/                category "Übung"
        index.md
        blatt-1.md
      hausaufgaben/          category "Hausaufgaben"
      praktikum/             category "Praktikum"
```

Frontmatter:

```yaml
---
title: Inertial systems       # required
description: Short summary    # optional, shown on overview tiles
weight: 1                     # optional, lower comes first, default 100
tiles: false                  # optional, hide the tiles with the subpages (default true)
datum: 2026-12-09             # optional, date of a lecture or document, the newest pages with a date appear on the start page
related:                      # optional, pages shown under "Verwandte Themen"
  - /physik/mechanik/galilei/
abgabe: 2026-11-22            # optional, due date, shown on the tile as "Abgabe 22.11.2026"
status: offen                 # optional, offen | in-arbeit | abgegeben, shown as a colored tag on the tile
aliases:                      # optional, old URLs that redirect to this page
  - /old/path/
---
```

### Short URLs: modules directly under the root

By default the URL follows the folders (`/physik/mechanik/`). A module can instead live directly under the site root and still belong to an area:

```
src/content/docs/
  physik/
    index.md                 area page, lists its modules
  mech1/                     module with a short URL: /mech1/
    index.md
    skript/
      index.md
```

```yaml
---
title: Mechanics 1
bereich: physik               # slug of the area page this module belongs to
---
```

The module is then listed under that area on the start page, the breadcrumbs read Start › Physik › Mechanics 1 › ..., and the start page lists it under that area. Modules without `bereich` keep working as before, both kinds can be mixed. To undo it, move the folder back under the area and remove `bereich`.

An `index.md` (or `index.mdx`) directly in `src/content/docs` becomes the start page. Without it, the start page shows the site name and the tiles of all areas. In MDX you can show your own cards with the same component the theme uses for the subpages:

```mdx
import Tiles from 'astrostudium/tiles';

<Tiles nodes={[{ title: 'Physics 1', href: '/physics-1/', description: 'Optional text' }]} />
```

A module without these folders works too. It then shows its pages as plain tiles.

## Options

| Option | Default | Meaning |
| --- | --- | --- |
| `name` | `'AstroStudium'` | Site name in the header and page titles |
| `menu` | unset | Extra links in the header next to the automatic module list. Items have `label` and `href` |
| `logo` | `''` | Path of a logo image in `public/`, shown left of the name |
| `editUrl` | `''` | Base URL of the "edit this page" link, for example `https://github.com/me/repo/edit/main/`. The file path is appended |
| `moduleKinds` | `['skript', 'uebung', 'hausaufgaben', 'praktikum']` | Folder names inside a module that become sections, in this order |
| `seriesFolders` | `['uebung', 'hausaufgaben', 'praktikum', 'unterlagen']` | Folders whose pages keep the full path in the URL, for numbered series such as exercise sheets |
| `flatUrls` | `true` | Short URLs `/<module>/<article>/`. Two articles of one module must not share a file name, the build stops and names both |
| `footerLinks` | `[]` | Links in the footer, for example the privacy notice |

The category heading is the `title` of the folder's `index.md`.

## Boxes

```md
> [!WICHTIG] Title
> Text with a formula $x^2$.
```

The types and colors are those of the LaTeX scripts, so a page and its PDF look related:

| Type | Color | Meaning | GitHub style name |
| --- | --- | --- | --- |
| `MERKE` | blue | rule, definition, key statement | `NOTE` |
| `ERGAENZUNG` | green | addition, example, model answer | `TIP` |
| `ACHTUNG` | red | typical mistakes | `CAUTION` |
| `WICHTIG` | violet | highlighted by the lecturer | `IMPORTANT` |
| `UNSICHER` | orange | not certain | `WARNING` |
| `SELBSTTEST` | cyan | self test | |
| `VERTIEFUNG` | gray | optional deepening, remark | |

The title after the type is optional, the default is the name used in the scripts. All colors keep a contrast of at least 4.5 : 1 in both modes.

## Sitemap

Old URLs are redirect pages. After the build the theme removes them from `sitemap-0.xml` of `@astrojs/sitemap`. List `sitemap()` before `astrostudium()` in `integrations`, so the sitemap exists when the theme cleans it.

## Search

`astro build` creates the [Pagefind](https://pagefind.app) index in `dist/pagefind`. Header and start page have a search field: results drop down under the input with the page path, the title and excerpts with highlighted matches. Press `Ctrl K` to focus it, use the arrow keys to move through the results and `Esc` to close. On small screens a search icon opens the input in its own row.

The search works in the built site (`astro preview`), not in `astro dev`.

## Markdown processor

The integration sets `markdown.processor` to `unified` from `@astrojs/markdown-remark` to run its remark and rehype plugins. If you set your own processor, add `remark-math`, `rehype-katex` and the callout plugin yourself or remove yours.

## Development

This repository is the theme and a demo site at once. The demo content in `src/content/docs` is placeholder text.

```bash
npm install
npm run dev      # http://localhost:4321
npm run build
```

- `integration/`: the Astro integration, the callout plugin and the content schema
- `theme/`: layouts, components, styles and the injected pages

## License

MIT
