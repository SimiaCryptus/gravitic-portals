# Gravitic Portals: Narrated Demo Series Plan

> **Purpose:** Curriculum and episode map connecting [`recipes.json`](recipes.json), [`03-phenomena-catalog.md`](03-phenomena-catalog.md), and the 5 automated Playwright walkthrough episodes under `e2e/demos/`.

---

## Episode Curriculum

| Ep | Slug & Report | Core Phenomena & Recipes | Key Visual Beats |
| :---: | :--- | :--- | :--- |
| **1** | [`01-calm-chamber-overview`](../../demo/series/01-calm-chamber-overview/index.html) | `P1` (`R1`), `P6` (`R6`) | Orbiting `floor-ceiling`, checking `|g_eff| ≈ 0` and `max ΔE`, disabling `gap` and `disks` to expose naive gravity, then restoring conservation. |
| **2** | [`02-field-slice-and-solver`](../../demo/series/02-field-slice-and-solver/index.html) | `P2` (`R2`) | Switching slice modes (`geff` → `ecf` → `phi`), sweeping `slice z offset`, toggling overlays, and verifying `runtime` table against `reference` BEM solve. |
| **3** | [`03-presets-and-scale-change`](../../demo/series/03-presets-and-scale-change/index.html) | `P3` (`R3`), `P4` (`R4`), `P5` (`R5`) | Stepping through `wall-wall` (`ΔΦ = 0`), `tilt-45` asymmetric streamlines, and `unequal-radii` (`λ = 0.5`) with a 100-particle burst. |
| **4** | [`04-live-portal-sculpting`](../../demo/series/04-live-portal-sculpting/index.html) | `P1` → `P4` → `P5` transitions | Live sculpting of Portal 2 (`center y`, `center x`, `pitch°`, `radius`) with real-time BEM/table field recomputation and 3D orbit. |
| **5** | [`05-particle-emitters-and-themes`](../../demo/series/05-particle-emitters-and-themes/index.html) | `P1`, `P2` + emitters & themes | Comparing `rain`, `jet`, and `shell` emitters, pause/resume inspection, and ThemeCAD synchronized WebGL palette switching. |

---

## Reproducing & Upgrading the Series

Run from `experiments/gravitic-portals/e2e/`:

```bash
# Fast HTML report refresh (preserves existing video.mp4, updates screenshots, transcripts, and live config links)
npm run demo:series:fast

# Full narrated video + subtitle + HTML report render
npm run demo:series
```

Every screenshot in the generated episode reports (`demo/series/<ep>/index.html`) captures the live `window.__experimentConfig` state and renders **Open in Experiment**, **Launch Autoplay**, non-default parameter pills, and **Copy Config JSON** controls alongside the narration transcript.
