/**
 * Standalone-safe theme controller for Gravitic Portals.
 * Harmonizes with Math/js/theme.js (`mathx-theme` / `themechange`) when present
 * while preserving standalone ThemeCAD palette resolution for Three.js visuals.
 */

import { themes, applyTheme } from '../../themes.js';
import { createThemeSync } from '../color/themeSync.js';
import { buildScenePalette } from '../color/scenePalette.js';
import { parseOklchToOklab, oklabToLinearSrgb, oklabToSrgb } from '../color/oklab.js';

const themeById = new Map(themes.map((t) => [t.id, t]));
const listeners = new Set();

let currentThemeId = themes[0].id;
let currentPalette = buildScenePalette(themes[0]);

function readLiveCssColor(propName) {
  if (typeof document === 'undefined' || typeof getComputedStyle !== 'function') return null;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(propName).trim();
  if (!raw || (!raw.startsWith('oklch(') && !raw.startsWith('oklab('))) return null;
  const lab = parseOklchToOklab(raw);
  return {
    lab,
    lin: oklabToLinearSrgb(lab),
    srgb: oklabToSrgb(lab),
  };
}

function buildPaletteFor(entry, meta) {
  const palette = buildScenePalette(entry);
  if (meta?.preserveDom) {
    const liveCanvas = readLiveCssColor('--color-canvas');
    if (liveCanvas) palette.canvas = liveCanvas;
    const liveBrand = readLiveCssColor('--color-brand');
    if (liveBrand) palette.brand = liveBrand;
  }
  return palette;
}

export const themeSync = createThemeSync({
  gameId: 'gravitic-portals',
  themes,
  legacyStorageKeys: [],
  onApply(themeId, meta) {
    if (!meta?.preserveDom) {
      applyTheme(themeId);
    }
    const entry = themeById.get(themeId) || themes[0];
    currentThemeId = entry.id;
    currentPalette = buildPaletteFor(entry, meta);
    for (const fn of listeners) {
      fn(currentPalette, entry, meta);
    }
  },
});

export function getScenePalette() {
  return currentPalette;
}

export function getCurrentThemeId() {
  return currentThemeId;
}

export function onPaletteChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export { themes };
