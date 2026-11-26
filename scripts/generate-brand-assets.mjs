#!/usr/bin/env node
/**
 * Generates every Jeep PS Tracker brand derivative from the two authoritative SVGs.
 *
 * The supplied logo is single-colour vector artwork. This script never redraws or warps it:
 * it only copies the source, swaps the one fill colour for a white variant, rasterises at the
 * target size (aspect ratio preserved) and adds the documented solid navy container or
 * transparent safe-zone padding required by each platform. See docs/BRANDING.md.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = resolve(root, 'assets/logo-source');
const NAVY = '#1E3A6E';
const BLACK_FILL = 'fill="#000000"';
const WHITE_FILL = 'fill="#FFFFFF"';

const fullSvg = await readFile(resolve(sourceDir, 'logo-full.svg'), 'utf8');
const iconSvg = await readFile(resolve(sourceDir, 'logo-icon.svg'), 'utf8');

function white(svg) {
  if (!svg.includes(BLACK_FILL)) throw new Error('Expected the single black logo fill');
  return svg.replaceAll(BLACK_FILL, WHITE_FILL);
}

function svgGroup(svg) {
  const match = svg.match(/<g[^>]*fill="#000000"[^>]*>[\s\S]*<\/g>/);
  if (!match) throw new Error('Could not find the logo path group');
  return match[0].replace(BLACK_FILL, WHITE_FILL);
}

const fullWhiteSvg = white(fullSvg);
const iconWhiteSvg = white(iconSvg);

async function ensure(path) {
  await mkdir(dirname(path), { recursive: true });
}

async function write(path, data) {
  await ensure(path);
  await writeFile(path, data);
}

async function render(svg, size, background = { r: 0, g: 0, b: 0, alpha: 0 }) {
  return sharp(Buffer.from(svg))
    .resize(size, size, { fit: 'contain', background })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** Compose a transparent logo over a square background, optionally scaling the artwork. */
async function compose(svg, size, backgroundColor, scale = 1, opaque = true) {
  const innerSize = Math.round(size * scale);
  const logo = await render(svg, innerSize);
  let image = sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: backgroundColor,
    },
  }).composite([{ input: logo, gravity: 'center' }]);

  // App-store and PWA icons must not carry a transparency channel.
  if (opaque) image = image.removeAlpha();
  return image.png({ compressionLevel: 9 }).toBuffer();
}

/** Build a navy rounded tile from the icon's original path data for the favicon. */
function faviconSvg(icon) {
  const group = svgGroup(icon);
  const scale = 64 / 2048;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="${NAVY}"/>
  <g transform="scale(${scale})">${group}</g>
</svg>
`;
}

/** Pack PNG frames into a PNG-compressed ICO (supported by every modern browser). */
function buildIco(frames) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(frames.length, 4);

  const entries = Buffer.alloc(16 * frames.length);
  let offset = header.length + entries.length;

  frames.forEach(({ size, data }, index) => {
    const entry = 16 * index;
    entries.writeUInt8(size >= 256 ? 0 : size, entry);
    entries.writeUInt8(size >= 256 ? 0 : size, entry + 1);
    entries.writeUInt8(0, entry + 2);
    entries.writeUInt8(0, entry + 3);
    entries.writeUInt16LE(1, entry + 4);
    entries.writeUInt16LE(32, entry + 6);
    entries.writeUInt32LE(data.length, entry + 8);
    entries.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });

  return Buffer.concat([header, entries, ...frames.map((frame) => frame.data)]);
}

const adminPublic = resolve(root, 'admin/public');
const mobileAssets = resolve(root, 'mobile/assets');
const docsAssets = resolve(root, 'docs/assets/brand');
const brandDir = resolve(adminPublic, 'brand');

// Shared vectors -------------------------------------------------------------------------------
await write(resolve(docsAssets, 'logo-full.svg'), fullSvg);
await write(resolve(docsAssets, 'logo-full-white.svg'), fullWhiteSvg);
await write(resolve(docsAssets, 'logo-icon.svg'), iconSvg);

// Admin vectors --------------------------------------------------------------------------------
await write(resolve(brandDir, 'logo-full.svg'), fullSvg);
await write(resolve(brandDir, 'logo-full-white.svg'), fullWhiteSvg);
await write(resolve(brandDir, 'logo-icon.svg'), iconSvg);
await write(resolve(brandDir, 'logo-icon-white.svg'), iconWhiteSvg);

// Admin favicons / PWA -------------------------------------------------------------------------
const favicon = faviconSvg(iconSvg);
await write(resolve(adminPublic, 'favicon.svg'), favicon);

const icoFrames = [];
for (const size of [16, 32, 48]) {
  icoFrames.push({ size, data: await render(favicon, size) });
}
await write(resolve(adminPublic, 'favicon.ico'), buildIco(icoFrames));

await write(
  resolve(adminPublic, 'apple-touch-icon.png'),
  await compose(iconWhiteSvg, 180, NAVY),
);
await write(resolve(adminPublic, 'pwa-192.png'), await compose(iconWhiteSvg, 192, NAVY));
await write(resolve(adminPublic, 'pwa-512.png'), await compose(iconWhiteSvg, 512, NAVY));
await write(resolve(adminPublic, 'maskable-512.png'), await compose(iconWhiteSvg, 512, NAVY));

const manifest = {
  name: 'Jeep PS Tracker – Admin',
  short_name: 'Jeep PS Tracker',
  description: 'Operations console for real-time jeepney tracking, routes, drivers and SOS response.',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  background_color: NAVY,
  theme_color: NAVY,
  icons: [
    { src: '/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
await write(resolve(adminPublic, 'site.webmanifest'), `${JSON.stringify(manifest, null, 2)}\n`);

// Mobile app assets ----------------------------------------------------------------------------
await write(resolve(mobileAssets, 'icon.png'), await compose(iconWhiteSvg, 1024, NAVY));
await write(
  resolve(mobileAssets, 'adaptive-icon.png'),
  await compose(iconWhiteSvg, 1024, { r: 0, g: 0, b: 0, alpha: 0 }, 0.92, false),
);
await write(
  resolve(mobileAssets, 'splash-icon.png'),
  await render(fullWhiteSvg, 1024),
);
await write(
  resolve(mobileAssets, 'notification-icon.png'),
  await render(iconWhiteSvg, 96),
);
await write(resolve(mobileAssets, 'favicon.png'), await render(favicon, 48));

// In-app mobile PNG variants (React Native cannot render SVG without an extra dependency).
await write(
  resolve(mobileAssets, 'brand/logo-full-black.png'),
  await render(fullSvg, 1024),
);
await write(
  resolve(mobileAssets, 'brand/logo-full-white.png'),
  await render(fullWhiteSvg, 1024),
);
await write(
  resolve(mobileAssets, 'brand/logo-icon-black.png'),
  await render(iconSvg, 512),
);
await write(
  resolve(mobileAssets, 'brand/logo-icon-white.png'),
  await render(iconWhiteSvg, 512),
);

process.stdout.write('Brand assets generated in admin/public, mobile/assets and docs/assets/brand.\n');
