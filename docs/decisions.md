# Decisions and open items

Newest first. Add a dated line when something is decided.

## Decided

- 2026-12-24: Agent guidance lives in `AGENTS.md`; `CLAUDE.md` only imports it.
- 2026-12-24: Design direction is milk-paint colours and shop drawings, not cream paper and serif. See `docs/design.md`.
- 2026-12-24: No photos yet. Pieces are clearly labelled samples drawn as SVG. No stock photos of other people's work.
- 2026-12-24: Inquiries go through a form that emails the owner from a Cloudflare Worker, with an email-link fallback.
- 2026-12-24: Works has its own identity. The parent company appears only in the footer line and on the about page.
- 2026-12-24: Domain is `works.heartofthewoods.net`.
- 2026-12-24: Astro static site on Cloudflare Workers static assets.

## Open (needs the owner)

- Confirm the contact address in `src/site.ts` exists.
- One-time Cloudflare setup for the domain, email sending and Turnstile. See README.
- Real photos and real pieces to replace the samples.
- Own words for the maker note, about page, pricing and lead times (`grep -rn "TODO(owner)" src`).
- Final logo.
- First deploy. Nothing has been deployed, committed or pushed yet.
