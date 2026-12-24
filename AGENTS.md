# AGENTS.md

Guidance for AI coding agents (and people) working in this repo. Keep it current: when you change how something works, update this file in the same change.

## What this is

The website for **Heart of the Woods Works**, a one-person woodworking and DIY craft business (boxes, chairs, side tables, built to commission). It is a DBA of Heart of the Woods, LLC. The parent company's site, heartofthewoods.net, is an unrelated hypnotherapy practice; the only link between the two is the footer line "A Heart of the Woods, LLC company".

The site is a working brochure with two jobs: show finished pieces, and turn interest into commission inquiries. Target domain: `works.heartofthewoods.net`.

## Stack

- Astro 7, static output, TypeScript, no UI framework. Small vanilla scripts only.
- Cloudflare Workers with static assets (`wrangler.jsonc`). The Worker in `worker/` handles `/api/*`; everything else is served from `dist/`.
- Content collections: one Markdown file per piece in `src/content/projects/`.
- Fonts self-hosted via Fontsource (Besley, Hanken Grotesk).

## Commands

```sh
make serve       # install deps if needed, then start the dev server (picks Node 22 from nvm)
make help        # other make targets: build, check, preview, stop, clean
npm run dev       # Astro dev server, http://localhost:4321
npm run build     # static build into dist/
npm run check     # astro check, then type-check the Worker
npm run og        # regenerate public/og.png and public/logo.png
npm run preview   # build, then wrangler dev (site plus Worker, as deployed)
npm run deploy    # build, then wrangler deploy. Only when the owner asks.
```

Node 22 is required. On the owner's machine the shell wraps `node`/`npm` in a broken nvm lazy loader. If commands fail with `_nvm_lazy_load`, prefix them with:

```sh
unset -f node npm npx pnpm 2>/dev/null; export PATH=$HOME/.nvm/versions/node/v22.23.1/bin:$PATH
```

## Where things live

| Path | What |
|---|---|
| `src/site.ts` | Business facts (name, URL, contact email, maker, categories). Change facts here, not in pages. |
| `src/styles/tokens.css` | Colour, type and spacing tokens. The only place colours and fonts are defined. |
| `src/styles/global.css` | Base styles and shared classes (`.wrap`, `.band`, `.head`, `.btn`, `.specs`, `.tag-sample`). |
| `src/layouts/Base.astro` | Page shell: head, meta, header, footer. |
| `src/components/ShopDrawing.astro` | SVG line drawings shown when a piece has no photo, and in the hero. |
| `src/content.config.ts` | Schema for pieces. |
| `src/content/projects/*.md` | The pieces. `src/assets/projects/<slug>/` holds their photos. |
| `src/pages/` | `index`, `work/`, `commissions`, `about`, `404`. |
| `src/inquiry.ts` | Form field limits, budget ranges and validation. Shared by the page script and the Worker, so change rules here only. |
| `src/components/InquiryForm.astro`, `src/scripts/inquiry-form.ts` | The commission form and its client behaviour. |
| `worker/` | `POST /api/inquiry`: validates, checks honeypot, Origin and Turnstile, then emails the owner via the `EMAIL` send_email binding (Cloudflare Email Service). |
| `wrangler.jsonc` | Worker config. Vars: `INQUIRY_FROM`. Secrets: `INQUIRY_TO`, `TURNSTILE_SECRET`. Build-time: `PUBLIC_TURNSTILE_SITE_KEY` in `.env`. |
| `src/integrations/placeholder-warning.mjs` | Build warning listing pieces still marked as samples. |
| `src/components/StructuredData.astro` | JSON-LD (Organization), built only from `src/site.ts`. |
| `scripts/make-og.mjs` | Generates the share image and logo PNG. |
| `public/_headers` | Security and cache headers for static assets. Does not apply to Worker responses. |
| `docs/design.md` | The design system and the reasons behind it. Read before any UI work. |
| `docs/decisions.md` | Decisions made so far and what is still open. |

## Rules

- **Nothing invented.** No made-up testimonials, prices, lead times, client names, biography or location. Where real content is missing, leave a `TODO(owner)` comment. Find them all with `grep -rn "TODO(owner)" src`.
- **Samples stay labelled.** Entries with `placeholder: true` show a "Sample" tag and trigger a build warning. Never remove the tag from an entry that has no real photos.
- **Follow `docs/design.md`.** Use the tokens. No new colours or fonts without updating that file.
- **Copy:** plain, sentence case, first person singular. Buttons say what happens. Errors say what is wrong and how to fix it.
- **Accessibility floor:** one `h1` per page, keyboard operable, visible focus, WCAG AA contrast, no horizontal scroll at 360px, motion off under `prefers-reduced-motion`. Pages work without JavaScript.
- **Owner TODOs** in `.astro` templates use `{/* TODO(owner): ... */}`, not HTML comments, which Astro would ship to the public page.
- **Sizes** are written `W × D × H in` so the drawing can label width and height.
- **Secrets** go in Wrangler secrets or `.dev.vars` (gitignored), never in the repo.
- **Do not deploy, commit or push unless the owner asks.**

## Checking your work

1. `npm run build` and `npm run check` pass.
2. Look at the pages you touched at 390px and 1440px wide.
3. For form or Worker changes, run `npm run preview` and post to `/api/inquiry`.

## Known gaps

- Real email delivery and the Turnstile widget have only been tested against Wrangler's local simulator.
- No rate limiting on `/api/inquiry` beyond the honeypot, Origin check and Turnstile.
- Headless Chrome will not render narrower than 500px. To check phone widths, load the page in a 390px-wide iframe.
