// Generates the social share image and the raster logo:
//   public/og.png    1200 x 630, used by Base.astro as the default og:image
//   public/logo.png  512 x 512, used by StructuredData.astro
//
// Run from the project root:  node scripts/make-og.mjs
//
// The image is composed as SVG and rendered with sharp (installed with Astro).
// sharp cannot load the site's woff2 fonts, so the text is converted to outlines
// with fontkitten (also installed with Astro). The fonts are variable and
// fontkitten cannot instance a woff2 at another weight, so the regular weight is
// drawn and thickened with a thin stroke to stand in for the semibold used on the
// site. If fontkitten is not available the script falls back to system fonts.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = (p) => path.join(root, 'public', p);

// Keep in step with src/styles/tokens.css and src/site.ts.
const c = {
  ground: '#eceee8',
  panel: '#f8f9f5',
  ink: '#1c2623',
  inkSoft: '#485550',
  paint: '#2c5a5e',
  mustard: '#d6a531',
  cherry: '#b06a49',
};
const text = {
  name: ['Heart of the Woods', 'Works'],
  line: ['Boxes, chairs and side tables,', 'made one at a time.'],
  url: 'works.heartofthewoods.net',
};

// ---------- type ----------

async function loadFont(file) {
  try {
    const { create } = await import('fontkitten');
    return create(readFileSync(path.join(root, 'node_modules/@fontsource-variable', file)));
  } catch (err) {
    console.warn(`Could not outline ${file} (${err.message}). Using a system font instead.`);
    return null;
  }
}
const besley = await loadFont('besley/files/besley-latin-wght-normal.woff2');
const hanken = await loadFont('hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2');
const fallback = new Map([
  [besley, 'Rockwell, Georgia, serif'],
  [hanken, 'Helvetica Neue, Helvetica, Arial, sans-serif'],
]);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** Width of a string in px at the given size. tracking is in em. */
function measure(font, str, size, tracking = 0) {
  if (!font) return str.length * size * 0.52;
  const s = size / font.unitsPerEm;
  return font.glyphsForString(str).reduce((w, g) => w + g.advanceWidth * s + tracking * size, 0) - tracking * size;
}

/**
 * A line of text as SVG. x, y is the baseline start (or middle with anchor: 'middle').
 * bold is extra stroke in px, used to fake a heavier weight.
 */
function line(font, str, x, y, size, { fill = c.ink, tracking = 0, bold = 0, anchor = 'start', family } = {}) {
  if (!font) {
    const weight = bold ? 700 : 400;
    return `<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${esc(str)}</text>`;
  }
  const s = size / font.unitsPerEm;
  let pen = anchor === 'middle' ? x - measure(font, str, size, tracking) / 2 : x;
  let d = '';
  for (const g of font.glyphsForString(str)) {
    const glyph = g.path.scale(s, -s).translate(pen, y).toSVG();
    if (glyph) d += glyph;
    pen += g.advanceWidth * s + tracking * size;
  }
  const stroke = bold ? ` stroke="${fill}" stroke-width="${bold}" stroke-linejoin="round"` : '';
  return `<path d="${d}" fill="${fill}"${stroke}/>`;
}
const t = (font, str, x, y, size, opts = {}) => line(font, str, x, y, size, { family: fallback.get(font), ...opts });

// ---------- drawings ----------

/** Mix two hex colours, like CSS color-mix(in srgb, a p%, b). */
function mix(a, b, p) {
  const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
  const [ca, cb] = [h(a), h(b)];
  return '#' + ca.map((v, i) => Math.round(v * p + cb[i] * (1 - p)).toString(16).padStart(2, '0')).join('');
}

// The end-grain ring mark from src/components/Wordmark.astro, in a 40 x 40 box.
const mark = (strokeWidth = 1.6) => `
  <g fill="none" stroke="${c.ink}" stroke-width="${strokeWidth}" stroke-linecap="round">
    <circle cx="20" cy="20" r="18" fill="${c.mustard}"/>
    <circle cx="19" cy="20.5" r="13"/>
    <circle cx="18.2" cy="21" r="8.2"/>
    <circle cx="17.6" cy="21.4" r="3.6"/>
    <path d="M17.6 21.4 L33 9"/>
  </g>`;

// The side table from src/components/ShopDrawing.astro (kind "tables", variant 0)
// with its dimension lines, in a 400 x 400 box.
function sideTable(wood) {
  const W = 220, top = 130, tl = 200 - W / 2, L = tl, R = tl + W, T = top, B = 320;
  const piece = `fill="${wood}" stroke="${c.ink}" stroke-width="1.6" stroke-linejoin="round"`;
  return `
  <line x1="40" y1="320" x2="360" y2="320" stroke="${c.ink}" stroke-opacity="0.55" stroke-width="1"/>
  <g ${piece}>
    <rect x="${tl + 26}" y="250" width="${W - 52}" height="8"/>
    <polygon points="${tl + 18},${top + 14} ${tl + 38},${top + 14} ${tl + 30},320 ${tl + 21},320"/>
    <polygon points="${tl + W - 38},${top + 14} ${tl + W - 18},${top + 14} ${tl + W - 21},320 ${tl + W - 30},320"/>
    <rect x="${tl + 18}" y="${top + 14}" width="${W - 36}" height="30"/>
    <rect x="${tl + 56}" y="${top + 20}" width="${W - 112}" height="18" fill="${mix(wood, c.ink, 0.92)}"/>
    <circle cx="200" cy="${top + 29}" r="3" fill="${c.ink}"/>
    <rect x="${tl}" y="${top}" width="${W}" height="14" fill="${mix(wood, '#ffffff', 0.86)}"/>
  </g>
  <g fill="none" stroke="${c.paint}" stroke-width="1.2">
    <path d="M${L} ${T - 34} H${R} M${L} ${T - 42} V${T - 26} M${R} ${T - 42} V${T - 26}"/>
    <path d="M${R + 34} ${T} V${B} M${R + 26} ${T} H${R + 42} M${R + 26} ${B} H${R + 42}"/>
  </g>
  ${t(hanken, '18 in', (L + R) / 2, T - 46, 14, { fill: c.paint, anchor: 'middle', bold: 0.3 })}
  <g transform="rotate(90 ${R + 52} ${(T + B) / 2})">
    ${t(hanken, '24 in', R + 52, (T + B) / 2, 14, { fill: c.paint, anchor: 'middle', bold: 0.3 })}
  </g>`;
}

// ---------- og.png ----------

const W = 1200, H = 630, M = 72;
const panel = { x: 696, y: M, w: W - M - 696, h: H - 2 * M };
const colW = panel.x - 48 - M;

// Largest name size that keeps "Heart of the Woods" inside the left column.
const tracking = -0.012;
let nameSize = 72;
while (measure(besley, text.name[0], nameSize, tracking) > colW && nameSize > 40) nameSize -= 1;
const nameBold = nameSize * 0.03;
const y1 = 250, y2 = y1 + Math.round(nameSize * 1.1);
const ruleY = y2 + 40;

const scale = panel.w / 400;
// The drawing's ink runs from y = 84 to y = 320 in its own box; centre that in the panel.
const drawY = panel.y + panel.h / 2 - ((84 + 320) / 2) * scale;

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${c.ground}"/>
  <g transform="translate(${M} ${M}) scale(1.9)">${mark()}</g>
  ${t(besley, text.name[0], M, y1, nameSize, { tracking, bold: nameBold })}
  ${t(besley, text.name[1], M, y2, nameSize, { tracking, bold: nameBold })}
  <line x1="${M}" y1="${ruleY}" x2="${M + colW}" y2="${ruleY}" stroke="${c.ink}" stroke-opacity="0.55" stroke-width="1.5"/>
  ${t(hanken, text.line[0], M, ruleY + 54, 31, { fill: c.inkSoft })}
  ${t(hanken, text.line[1], M, ruleY + 96, 31, { fill: c.inkSoft })}
  ${t(hanken, text.url, M, H - M - 2, 23, { fill: c.paint, bold: 0.5 })}
  <rect x="${panel.x}" y="${panel.y}" width="${panel.w}" height="${panel.h}" rx="3" fill="${c.panel}" stroke="${c.ink}" stroke-opacity="0.2"/>
  <g transform="translate(${panel.x} ${drawY}) scale(${scale})">${sideTable(c.cherry)}</g>
</svg>`;

await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toFile(out('og.png'));

// ---------- logo.png ----------

const logo = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${c.ground}"/>
  <g transform="translate(56 56) scale(10)">${mark(1.8)}</g>
</svg>`;
await sharp(Buffer.from(logo)).png({ compressionLevel: 9 }).toFile(out('logo.png'));

for (const f of ['og.png', 'logo.png']) {
  const m = await sharp(out(f)).metadata();
  console.log(`public/${f}  ${m.width} x ${m.height}`);
}
