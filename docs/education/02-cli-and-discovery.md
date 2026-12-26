# Gravitic Portals: Headless CLI & Empirical Discovery

> **Purpose:** Document the headless Node.js CLI (`tools/cli.mjs`), the quantitative sweeps across presets and field-term toggles, and the **6 empirically confirmed recipes** stored in [`recipes.json`](recipes.json).

---

## 1. CLI Architecture & Quickstart

### Runtime Strategy: Pure Node.js Engine

All gravitational physics (`src/core/level.js`, `src/core/portalMap.js`, `src/core/field/`, `src/core/sim/`) and the precomputed 5D BEM table (`assets/field-table.bin`) are DOM-free ES modules. Consequently, `tools/cli.mjs` runs natively in Node.js with zero browser overhead, sharing the exact same `createWorldFromLevel` and `decodeTable` path as the Three.js web app.

### Quickstart Commands

Run from `experiments/gravitic-portals/`:

```bash
# 1. Verify determinism, calm-chamber cancellation, energy conservation, and all recipes
node tools/cli.mjs verify --recipes docs/education/recipes.json

# 2. Run a single configuration from a preset or copied share URL
node tools/cli.mjs run --preset floor-ceiling --steps 360 --seed 42
node tools/cli.mjs run --config "../../index.html?autoplay=1#preset=tilt-45&sliceMode=phi" --steps 360

# 3. Sweep presets, field-term ablations, and emitter modes
node tools/cli.mjs sweep --steps 360 --out /tmp/gp-sweep

# 4. Run automated interestingness discovery
node tools/cli.mjs discover --steps 360 --out /tmp/gp-discover
```

### CLI Flag Reference (Mapped to UI Controls)

| CLI Flag | Type & Default | Corresponding UI Control | Notes |
| :--- | :--- | :--- | :--- |
| `--config <file\|url>` | JSON or `#...` URL | Share URL / `Ctrl+V` JSON | Accepts `cognotik-math-config/v1` envelopes or share URLs |
| `--preset <name>` | enum (`floor-ceiling`) | **Scene → Preset** | `floor-ceiling`, `wall-wall`, `tilt-45`, `unequal-radii`, `rain` |
| `--source <mode>` | `runtime` \| `reference` | **Scene → Field source (viz)** | Tabulated 5D BEM table vs. live high-order BEM solve |
| `--disks <0\|1>` | bool (`1`) | **Field Terms → Physical CF** | Toggles harmonic boundary-element disk field |
| `--gap <0\|1>` | bool (`1`) | **Field Terms → Gap (0-g) term** | Toggles coaxial scalar potential ramp |
| `--sliceMode <mode>` | `geff` \| `ecf` \| `phi` | **Visuals → Slice shows** | Effective gravity, counter-field, or total potential |
| `--emitter <mode>` | string (`""`) | **Portals & Particles → Mode** | Override preset emitter (`fountain`, `rain`, `jet`, `shell`) |
| `--steps <int>` | int (`360`) | Simulation runtime (`dt = 1/120 s`) | 360 steps = 3.0 seconds of simulated time |
| `--seed <int>` | int (`42`) | Deterministic emitter PRNG | Guarantees reproducible particle trajectories |

---

## 2. Quantitative Observables & Sweep Results

Running `node tools/cli.mjs sweep --steps 360` (with a 100-particle deterministic burst at `seed=42`) yields the following regime map:

| Configuration | `|g_eff|` mid (m/s²) | `|E_CF|` mid (m/s²) | Rim peak `|E_CF|` | `ΔΦ` (m²/s²) | `λ` | Crossings | Solver |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `floor-ceiling-full` (`R1`) | `0.0000` | `9.8100` | `289.28` | `24.525` | `1.0` | `0` | `table` |
| `floor-ceiling-reference-ecf` (`R2`) | `1.0309` | `8.7791` | `20.33` | `24.525` | `1.0` | `11` | `reference` |
| `wall-wall-equipotential` (`R3`) | `9.8100` | `0.0000` | `0.00` | `0.000` | `1.0` | `0` | `table` |
| `tilt-45-asymmetric` (`R4`) | `7.9902` | `3.5987` | `130.70` | `24.525` | `1.0` | `136` | `table` |
| `unequal-radii-scaling` (`R5`) | `0.0000` | `9.8100` | `257.11` | `24.525` | `0.5` | `5` | `table` |
| `floor-ceiling-naive-no-cf` (`R6`) | `9.8100` | `0.0000` | `0.00` | `24.525` | `1.0` | `608` | `off` |

### Key Empirical Findings

1. **Exact Midpoint Cancellation vs. Pure Harmonic Leakage:** With both `disks=1` and `gap=1`, midpoint `|g_eff|` drops from `9.810 m/s²` to `0.0000 m/s²`. Removing the gap term (`source=reference, gap=0`) exposes the pure harmonic capacitor field: midpoint cancellation drops to `89.5%` (`|g_eff| = 1.0309 m/s²`) because flux leaks around the finite disk separation $h = 2R$.
2. **Sharp Rim Singularity:** Near the circular edge ($r = 0.94 R$), the correcting field surges to `130–289 m/s²` (`13–29 g`), acting as a gravitational slingshot for grazing particles while keeping interior energy conserved (`field-only max |ΔE| < 0.05` across repeated crossings).
3. **Equipotential Null:** Setting both portals to the same height (`wall-wall`, `ΔΦ = 0`) eliminates the correcting field identically (`|E_CF| = 0`, `max |ΔE| = 0`).
4. **Ablation Contrast:** Disabling both correcting terms (`R6`) immediately restores `9.81 m/s²` downward acceleration, jumping from `0` hovering crossings to `608` rapid floor-to-ceiling transits in 3 seconds.

---

## 3. Confirmed Recipes (`docs/education/recipes.json`)

| Recipe | Phenomenon | Regime | Launch Live |
| :--- | :---: | :--- | :--- |
| `R1-calm-chamber-baseline` | `P1` | Calm chamber (`0 g`) | [Open R1](../../index.html?autoplay=1&warmup=360) |
| `R2-pure-laplace-reference` | `P2` | Harmonic BEM field | [Open R2](../../index.html?autoplay=1&warmup=360#source=reference&gap=0&sliceMode=ecf) |
| `R3-equipotential-null` | `P3` | Equipotential null | [Open R3](../../index.html?autoplay=1&warmup=360#preset=wall-wall) |
| `R4-tilted-asymmetric` | `P4` | Asymmetric dipole | [Open R4](../../index.html?autoplay=1&warmup=360#preset=tilt-45&sliceMode=phi) |
| `R5-unequal-radii-scaling` | `P5` | Geometric scaling (`λ = 0.5`) | [Open R5](../../index.html?autoplay=1&warmup=360#preset=unequal-radii) |
| `R6-naive-perpetual-loop` | `P6` | Naive portal edge case | [Open R6](../../index.html?autoplay=1&warmup=360#disks=0&gap=0) |
