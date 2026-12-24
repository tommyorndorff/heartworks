# Heart of the Woods Works

The website for Heart of the Woods Works, a one-person woodworking workshop that builds boxes, chairs and side tables to commission. Heart of the Woods Works is a trade name of Heart of the Woods, LLC.

The site is a brochure with two jobs: show finished pieces, and take commission inquiries. It will live at `works.heartofthewoods.net`.

## What this is

- An [Astro](https://astro.build) 7 site, built to static HTML. No UI framework.
- Hosted on Cloudflare Workers with static assets. A small Worker in `worker/` handles the inquiry form at `/api/inquiry`. Everything else is served as files from `dist/`.
- One Markdown file per piece in `src/content/projects/`. Pieces without photos are shown as line drawings and tagged "Sample".

`AGENTS.md` has the working rules for anyone (or any AI agent) changing the site. `docs/design.md` explains the design system. `docs/decisions.md` lists what has been decided and what is still open.

## Requirements

- Node.js 22.22.0 or newer. That is what Astro 7 asks for in its `engines` field (`node_modules/astro/package.json`). This project's own `package.json` says `>=22`.
- npm 9.6.5 or newer.
- A Cloudflare account, for deploying only.

This machine has Node 22.23.1, which meets the requirement, and builds run without an engine warning. If Astro ever prints a warning about an unsupported Node version, upgrade Node before trusting the build.

Install dependencies once:

```sh
npm install
```

## Local development

```sh
make serve        # quickest start: installs dependencies if needed, then runs the dev server
make help         # the other make targets (build, check, preview, stop, clean)
npm run dev       # Astro dev server with live reload, http://localhost:4321
npm run build     # build the static site into dist/
npm run preview   # build, then run wrangler dev: the site plus the Worker, as deployed
npm run check     # astro check: types and the content schema
```

`npm run dev` serves the pages only. The inquiry form needs the Worker, so use `npm run preview` to try the form.

## Project layout

| Path | What it is |
|---|---|
| `src/site.ts` | Facts about the business: name, URL, contact email, maker, parent company, categories. |
| `src/pages/` | The pages: `index`, `work/` (gallery and one page per piece), `commissions` (process, FAQ, inquiry form), `about`, `404`. |
| `src/layouts/Base.astro` | The page shell: head, meta tags, header, footer. |
| `src/components/` | Shared parts. `ShopDrawing.astro` and `Workbench.astro` are the line drawings. `StructuredData.astro` is the JSON-LD for search engines. |
| `src/styles/tokens.css` | Colours, type sizes and spacing. The only place colours and fonts are defined. |
| `src/styles/global.css` | Base styles and shared classes. |
| `src/content.config.ts` | The schema every piece must follow. |
| `src/content/projects/` | The pieces, one Markdown file each. |
| `src/assets/projects/` | Photos of the pieces, one folder per piece. |
| `src/integrations/placeholder-warning.mjs` | Prints the build warning about pieces still marked as samples. |
| `public/` | Files copied to the site as they are: `favicon.svg`, `og.png`, `logo.png`, `robots.txt`, `_headers`. |
| `scripts/make-og.mjs` | Regenerates `public/og.png` and `public/logo.png`. |
| `worker/` | The Worker behind `/api/inquiry`. |
| `wrangler.jsonc` | Cloudflare configuration. |

### The share image

`public/og.png` is the picture shown when a link to the site is shared. `public/logo.png` is the ring mark as a square image. Both are generated. After changing the name, the tagline or the logo, edit `scripts/make-og.mjs` and run:

```sh
node scripts/make-og.mjs
```

### Response headers

`public/_headers` sets security headers on every page and a one-year cache on the hashed files under `/_astro/`. Cloudflare reads it at deploy time. It does not apply to responses from the Worker.

## Add a piece

1. Pick a slug: lowercase words joined by hyphens, for example `walnut-keepsake-box`. It becomes the address, `/work/walnut-keepsake-box`.

2. Put the photos in `src/assets/projects/<slug>/`. JPEG or PNG at full size is fine. Astro resizes and converts them when it builds.

3. Create `src/content/projects/<slug>.md`:

   ```md
   ---
   title: Walnut keepsake box
   category: boxes
   summary: A small lidded box with hand-cut dovetails and a lift-off lid.
   wood: Walnut
   finish: Oil and wax
   dimensions: 10 × 6 × 4 in
   year: 2027
   status: sold
   featured: true
   order: 1
   cover: ../../assets/projects/walnut-keepsake-box/cover.jpg
   coverAlt: Walnut box with the lid off, seen from the front corner
   images:
     - src: ../../assets/projects/walnut-keepsake-box/dovetails.jpg
       alt: Close view of the dovetails at one corner
     - src: ../../assets/projects/walnut-keepsake-box/inside.jpg
       alt: The inside of the box, lined with pale maple
   ---

   A paragraph or two about the piece: who it was for, what was tricky, what you would point out in person.
   ```

4. Run `npm run dev` and look at `/work` and the new page. Run `npm run check` to catch a mistyped field.

### Frontmatter fields

| Field | Required | Notes |
|---|---|---|
| `title` | yes | The name of the piece. |
| `category` | yes | One of `boxes`, `chairs`, `tables`, `other`. |
| `summary` | yes | One sentence, 160 characters at most. Shown on the gallery card. |
| `wood` | yes | Free text, for example `Cherry`. |
| `finish` | no | Free text, for example `Oil and wax`. |
| `dimensions` | no | Free text, shown as written, for example `18 × 18 × 24 in`. |
| `year` | no | A whole number. |
| `status` | no | One of `sold`, `available`, `commission`, `sample`. Defaults to `sample`. |
| `featured` | no | `true` puts the piece in "Recent work" on the home page, which shows the first three. Defaults to `false`. |
| `order` | no | A number. Lower comes first. Defaults to `100`. |
| `cover` | no | Path to the main photo, relative to the Markdown file. |
| `coverAlt` | no | Alt text for the cover photo. Write one whenever there is a cover. |
| `images` | no | More photos. Each needs `src` (relative path) and `alt`. |
| `placeholder` | no | `true` marks the entry as a stand-in and shows the "Sample" tag. Defaults to `false`. |
| `drawing` | no | `tone` (`maple`, `ash`, `oak`, `cherry`, `walnut`) and `variant` (`0`, `1` or `2`) for the line drawing. Used only when there is no cover photo. |

Image paths are relative to the Markdown file, so from `src/content/projects/` they start with `../../assets/projects/`. A wrong path fails the build with a message naming the file.

Alt text says what is in the photo for someone who cannot see it. Describe the piece and the view. Skip "photo of".

## Replace a sample with a real piece

The eight pieces in `src/content/projects/` are samples. Each has `placeholder: true` and `status: sample`, and shows a drawing with a "Sample" tag. Every build ends with a warning that lists the samples still in place.

To turn one into a real piece:

1. Add the photos to `src/assets/projects/<slug>/`.
2. In the Markdown file, add `cover`, `coverAlt` and, if you have more photos, `images`.
3. Set `placeholder: false` (or delete the line).
4. Set `status` to `sold`, `available` or `commission`.
5. Correct `wood`, `finish`, `dimensions` and `year`, and rewrite the text below the frontmatter. The `drawing` block can go.

If a sample will never be built, delete its Markdown file. To rename a piece's address, rename the file and its photo folder.

## Edit site facts and copy

Business facts are in `src/site.ts`: the name, the site URL, the contact email, your name as the maker, and the parent company. Pages read from there, so change a fact once.

Copy lives in the page files under `src/pages/` and in a few components. Every spot that is waiting for real content from you is marked. List them all with:

```sh
grep -rn "TODO(owner)" src
```

## Deploy to Cloudflare

Nothing has been deployed yet.

1. Log in once:

   ```sh
   npx wrangler login
   ```

2. Build and deploy:

   ```sh
   npm run deploy
   ```

   This runs `astro build`, then `wrangler deploy`. The first deploy creates a Worker named `heartworks` and prints a `workers.dev` address where you can check the site.

3. Add the custom domain. `heartofthewoods.net` must be a zone in the same Cloudflare account. In `wrangler.jsonc`, uncomment the `routes` block:

   ```jsonc
   "routes": [
     { "pattern": "works.heartofthewoods.net", "custom_domain": true }
   ],
   ```

   Run `npm run deploy` again. Cloudflare creates the DNS record and the certificate. You can do the same in the dashboard instead: open the Worker, then Settings, Domains & Routes, Add, Custom Domain.

### Email and Turnstile setup

The inquiry form posts to `/api/inquiry`, and the Worker emails you through Cloudflare Email Service. Until step 3 is done the form answers "not configured" and offers the visitor a prefilled email link, so nothing is lost.

1. **Onboard the domain.** `heartofthewoods.net` must be in your Cloudflare account and on Cloudflare DNS. In the dashboard go to Compute > Email Service > Email Sending > Onboard Domain and pick it. Cloudflare adds the SPF, DKIM and bounce records.
2. **Check the sender.** `INQUIRY_FROM` in `wrangler.jsonc` is `inquiries@heartofthewoods.net`. The mailbox does not need to exist, because replies go to the visitor through Reply-To. Change it if you onboard a different domain.
3. **Set the recipient.** On the Workers Free plan the address must first be added and verified as a destination address in Email Service. Then:

   ```sh
   npx wrangler secret put INQUIRY_TO
   ```

4. **Optional: lock the binding.** Uncomment `allowed_destination_addresses` in `wrangler.jsonc` and set it to the same address.
5. **Optional: Turnstile.** Do both halves together. A secret without a site key refuses every inquiry.
   - Create a widget for `works.heartofthewoods.net` in the Cloudflare dashboard.
   - Put the site key in `.env` as `PUBLIC_TURNSTILE_SITE_KEY` (see `.env.example`) and rebuild.
   - Run `npx wrangler secret put TURNSTILE_SECRET` with the secret key.

After deploying, send yourself a test inquiry from the live form. Real delivery and the Turnstile widget have only been tested against Wrangler's local simulator, not on Cloudflare.

Locally, `npm run preview` does not send anything. Wrangler logs the message and writes the body under `.wrangler/tmp/email/`. Copy `.dev.vars.example` to `.dev.vars` to set `INQUIRY_TO` for local runs.

## Before going live

- [ ] The contact address in `src/site.ts` exists and reaches you.
- [ ] Email and Turnstile are set up, and a test inquiry from the live form arrives.
- [ ] Samples are replaced with real pieces or deleted. The build prints no sample warning.
- [ ] Every `TODO(owner)` is dealt with: `grep -rn "TODO(owner)" src` prints nothing.
- [ ] The about page has your own story and a real photo.
- [ ] The final logo is in place: `src/components/Wordmark.astro`, `public/favicon.svg`, and `scripts/make-og.mjs` re-run.
- [ ] `npm run check` and `npm run build` pass.
- [ ] The custom domain loads over HTTPS, and an address that does not exist shows the 404 page.
