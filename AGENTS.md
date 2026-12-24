# AGENTS.md

Guidance for AI coding agents (and people) working in this repo. Keep it current: when you change how something works, update this file in the same change.

## What this is

The website for **Heart of the Woods Works**, a one-person woodworking and DIY craft business (boxes, chairs, side tables, built to commission). It is a DBA of Heart of the Woods, LLC. The parent company's site, heartofthewoods.net, is a hypnotherapy practice; its source is at `~/Projects/heartofthewoods/` on the owner's machine.

Right now the site is a **single splash page**: the name, one line about what the workshop makes, and an email button. Target domain: `works.heartofthewoods.net`.

## History you should know

- The first version was a full brochure site (gallery, piece pages, commission form, Cloudflare Worker that emailed inquiries). The owner rejected its look, in particular the SVG line drawings used in place of photos. It is kept on the branch `archive/brochure-v1` for reference only.
- **No SVG illustrations, drawn placeholders or generated artwork** standing in for photos. Use real photos or nothing. The one exception is the logo, which the owner asked for.
- The logo (`src/components/Logo.astro`) is the end of a log: a bark edge, uneven growth rings, and "H. W. Works" set in the heartwood. The rings are generated in the component's frontmatter. Two earlier drafts were rejected: a log lying on water lines ("no flow"), and a stone in a river (too close to the Tom Morgan Rodsmiths mark the owner showed as a style reference). Do not bring back a river scene.
- The splash page borrows the parent site's palette and fonts (deep pine, gold, Fraunces and Karla) so the two read as one family.

## Stack

- Astro 7, static output. No UI framework, no client JavaScript.
- Cloudflare Pages, project `heart-of-the-woods-works` (`wrangler.jsonc`), the same setup as the parent site. No Worker or Functions code.
- Fonts self-hosted via Fontsource (Fraunces, Karla).

## Commands

```sh
make serve       # install deps if needed, then start the dev server (picks Node 22 from nvm)
make help        # other targets: build, check, preview, stop, clean
make deploy      # build, then wrangler pages deploy. Only when the owner asks.
```

Node 22.22 or newer is required. The Makefile picks the newest Node 22+ from `~/.nvm` by itself.

The owner's `~/.zshrc` used to wrap `node`/`npm`/`npx` in lazy-load functions that recursed (`_nvm_lazy_load: command not found`) in shells that copy the environment. That was fixed on 2026-12-24: node now comes straight from PATH. A session started before the fix may still have the old wrappers; if so, prefix commands with:

```sh
unset -f node npm npx pnpm 2>/dev/null; export PATH=$HOME/.nvm/versions/node/v22.23.1/bin:$PATH
```

## Where things live

| Path | What |
|---|---|
| `src/site.ts` | Business facts (name, URL, contact email, parent). Change facts here, not in pages. |
| `src/styles/global.css` | All styles and colour tokens. |
| `src/layouts/Base.astro` | Page shell: head, meta, footer. |
| `src/pages/index.astro` | The splash page. |
| `src/components/Logo.astro` | The seal logo, inline SVG in `currentColor`. Uses the page's Fraunces font, so it is not a standalone file yet. |
| `src/pages/404.astro` | Not-found page. |
| `public/` | Favicon (copied from the parent site), `robots.txt`, `_headers`. |
| `docs/decisions.md` | Decisions made so far and what is still open. |

## Rules

- **Nothing invented.** No made-up testimonials, prices, lead times, biography or location. Where real content is missing, leave a `{/* TODO(owner): ... */}` comment (not an HTML comment, which Astro would publish). Find them with `grep -rn "TODO(owner)" src`.
- **Keep it simple.** Ask before adding pages, forms or scripts back.
- **Copy:** plain, sentence case, first person singular.
- **Accessibility floor:** one `h1` per page, visible focus, WCAG AA contrast, no horizontal scroll at 360px.
- **Do not deploy, commit or push unless the owner asks.**

## Checking your work

1. `make build` and `make check` pass.
2. Look at the page at 390px and 1440px wide. Headless Chrome will not render narrower than 500px; load the page in a 390px-wide iframe instead.
