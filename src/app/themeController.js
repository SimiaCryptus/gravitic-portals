/**
 * Standalone-safe theme controller for Gravitic Portals.
 * Runs independently of WebGL/Three.js so theme persistence and
 * <cognotik-game-bar> synchronization work immediately on load.
 */

import { themes, applyTheme } from '../../themes.js';
import { createThemeSync } from '../color/themeSync.js';
import { buildScenePalette } from '../color/scenePalette.js';

const themeById = new Map(themes.map((t) => [t.id, t]));
const listeners = new Set();

let currentThemeId = themes[0].id;
let currentPalette = buildScenePalette(themes[0]);

export const themeSync = createThemeSync({
  gameId: 'gravitic-portals',
  themes,
  legacyStorageKeys: [],
  onApply(themeId, meta) {
    applyTheme(themeId);
    const entry = themeById.get(themeId) || themes[0];
    currentThemeId = entry.id;
    currentPalette = buildScenePalette(entry);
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
