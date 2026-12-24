# Design system

Read this before changing any UI. Tokens live in `src/styles/tokens.css`.

## The idea

A quiet, well-lit workshop. The work is the subject; the site stays out of its way.

Two things are taken from the craft itself:

- **Milk paint.** Chair makers have painted chairs in milk paint for centuries, in a small set of chalky colours. The palette comes from there, not from the usual cream paper and terracotta of craft websites.
- **Shop drawings.** Until there are photos, each piece is shown as a measured line drawing, and the hero is a drawing whose dimension lines measure the piece on load. Lists of facts are ruled like a cut list.

## Colour

| Token | Value | Use |
|---|---|---|
| `--ground` | `#eceee8` | Page background (whitewashed pine) |
| `--panel` | `#f8f9f5` | Drawing and photo frames, form fields |
| `--ink` | `#1c2623` | Text, rules, outlines (soot) |
| `--ink-soft` | `#485550` | Secondary text |
| `--paint` | `#2c5a5e` | Links, primary buttons, dimension lines |
| `--mustard` | `#d6a531` | Fill only: the mark, focus ring, button on the paint band. Text on it is ink, never white. |
| `--barn` | `#8a3f30` | Errors and the sample tag only |
| `--wood-*` | five tones | Fills inside shop drawings only |

## Type

- **Besley** (variable slab serif) for headings. It descends from nineteenth-century wood type.
- **Hanken Grotesk** (variable) for everything else, including captions and numbers. Use tabular figures for dimensions. No monospace.
- Fluid scale `--step--1` to `--step-4`. Body text is capped at `--measure` (62ch).

## Layout

- Left-aligned. Content sits in `.wrap` (max 76rem).
- Sections are `.band` blocks separated by a thin rule (`.band--ruled`), not boxes.
- Two-column sections use a narrow heading column and a wide content column from 56rem up.
- Hierarchy comes from type and space. Frames are for images and drawings only.

## Do not use

All-caps labels, small labels above headings, middle-dot separators, arrows on links, gradients, drop shadows, rounded shadowed cards, scroll-triggered animation, monospace type.

## Motion

One piece of load motion on the whole site: the hero's dimension lines. Everything else moves only in response to the visitor. All motion is off under `prefers-reduced-motion`.

## Provisional

The ring mark and wordmark (`src/components/Wordmark.astro`, `public/favicon.svg`) are stand-ins until there is a real logo.
