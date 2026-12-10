/**
 * Builds a WebGL/Three.js-ready scene palette from a ThemeCAD theme entry.
 * Keeps all 3D scene colors synchronized with the active CSS theme tokens.
 */

import { parseOklchToOklab, oklabToLinearSrgb, oklabToSrgb } from './oklab.js';

function entry(tokenStr) {
  const lab = parseOklchToOklab(tokenStr);
  return {
    lab,
    lin: oklabToLinearSrgb(lab),
    srgb: oklabToSrgb(lab),
  };
}

/**
 * Convert a ThemeCAD theme manifest entry into pre-parsed OKLab, linear-sRGB,
 * and sRGB color channels for Three.js materials, vertex buffers, and textures.
 */
export function buildScenePalette(theme) {
  const t = theme.tokens;
  return {
    id: theme.id,
    scheme: theme.colorScheme || 'dark',
    canvas: entry(t['--color-canvas']),
    gridMajor: entry(t['--color-grid-major']),
    gridMinor: entry(t['--color-grid-minor']),
    portalA: entry(t['--color-portal-a']),
    portalB: entry(t['--color-portal-b']),
    portalRim: entry(t['--color-portal-rim']),
    stream: entry(t['--color-stream']),
    brand: entry(t['--color-brand']),
    accent: entry(t['--color-accent']),
    warning: entry(t['--color-warning']),
    danger: entry(t['--color-danger']),
  };
}
