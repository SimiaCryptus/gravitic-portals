# Gravitic Portals — Educational Exploration

Welcome to the **Gravitic Portals** educational exploration. This guide moves from the classic video-game perpetual-motion paradox to Laplace's equation, disk-capacitor correcting fields, lightning-rod rim singularities, geometric scale compression, and conservative 3D particle dynamics.

## Reading & Exploration Path

| Step | Document | What You'll Learn |
| :---: | :--- | :--- |
| **1** | [01-background.md](01-background.md) | Intuition, disk-capacitor analogy, governing potential equations, visual vocabulary, and control panel decoder. |
| **2** | [02-cli-and-discovery.md](02-cli-and-discovery.md) | Pure Node.js CLI (`tools/cli.mjs`), sweep tables across presets and field ablations, and confirmed recipes. |
| **3** | [03-phenomena-catalog.md](03-phenomena-catalog.md) | Field guide to all 6 confirmed phenomena (`P1`–`P6`) with clickable live 3D launch links and mechanisms. |
| **4** | [04-ui-experiments.md](04-ui-experiments.md) | Four hands-on **Predict → Observe → Explain → Go Further** browser labs with one-click starting URLs. |
| **5** | [05-series-plan.md](05-series-plan.md) | Five-episode narrated demo curriculum and reproduction commands. |

Machine-readable recipe catalog: [recipes.json](recipes.json).

---

## Headless CLI Quickstart

Run from `experiments/gravitic-portals/`:

```bash
# Verify determinism, calm-chamber cancellation, energy conservation, and all recipes
node tools/cli.mjs verify --recipes docs/education/recipes.json

# Sweep presets and field-term toggles
node tools/cli.mjs sweep --steps 360

# Run a single configuration from a share URL
node tools/cli.mjs run --config "../../index.html?autoplay=1#preset=tilt-45&sliceMode=phi" --steps 360
```

---

## Narrated Video & Walkthrough Series

Open the multi-episode hub at [../../demo/series/index.html](../../demo/series/index.html):

| Episode | Walkthrough Report | Core Phenomena |
| :---: | :--- | :--- |
| **1** | [Calm Chamber Overview](../../demo/series/01-calm-chamber-overview/index.html) | `P1` (`0 g` calm chamber), `P6` (naive portal ablation) |
| **2** | [Field Slice & Solver](../../demo/series/02-field-slice-and-solver/index.html) | `P2` (`geff`/`ecf`/`phi` slices & reference BEM check) |
| **3** | [Presets & Scale Change](../../demo/series/03-presets-and-scale-change/index.html) | `P3` (`wall-wall`), `P4` (`tilt-45`), `P5` (`λ = 0.5`) |
| **4** | [Live Portal Sculpting](../../demo/series/04-live-portal-sculpting/index.html) | Real-time geometry, height, tilt, and radius deformation |
| **5** | [Particle Emitters & Themes](../../demo/series/05-particle-emitters-and-themes/index.html) | `rain`, `jet`, `shell` emitters & ThemeCAD palettes |
