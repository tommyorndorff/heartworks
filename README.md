# Heart of the Woods Works

The website for Heart of the Woods Works, a woodworking and DIY craft business under Heart of the Woods, LLC. For now it is a single splash page. It will live at `works.heartofthewoods.net`.

The earlier full site (gallery, commission form, Worker) is on the branch `archive/brochure-v1`.

## Run it

```sh
make serve    # installs dependencies if needed, then serves http://localhost:4321
make stop     # stop a dev server left running
make help     # build, check, preview, clean
```

Node 22.22 or newer is required. The Makefile uses the newest Node 22+ from `~/.nvm` if there is one.

## Edit it

- Business facts, including the contact email: `src/site.ts`
- The page: `src/pages/index.astro`
- Colours, fonts and layout: `src/styles/global.css`

Spots waiting for your own words are marked. List them with:

```sh
grep -rn "TODO(owner)" src
```

## Deploy to Cloudflare

The site deploys to Cloudflare Pages as the project `heart-of-the-woods-works`.

```sh
make deploy   # builds, then runs wrangler pages deploy
```

The first time, run `npx wrangler login`. To use `works.heartofthewoods.net`, add it under the Pages project's Custom domains in the Cloudflare dashboard.

## Before going live

- [ ] The contact address in `src/site.ts` exists and reaches you.
- [ ] The note on the page is in your own words.
- [ ] `make check` and `make build` pass.
