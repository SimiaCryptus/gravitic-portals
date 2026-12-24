# Gravitic Portals

_An interactive 3D physics lab exploring energy-conserving portals in a gravitational field — where linking two circular apertures bends gravity itself into a conservative Correcting Field instead of creating perpetual-motion loops._

This is the **non-gamified math-and-physics explorer** (`fork.md`): there are no levels, scores, or enemies — only a deterministic 3D gravitational potential solver, live field visualizers, and test particles you can probe in real time.

---

## What You're Seeing (Quick Visual Guide)

- **Translucent Portal Disks & Normal Arrows:** Linked circular apertures (`Portal A` and `Portal B`) with front-facing normal arrows. Portals are one-sided: test particles cross from front to back and emerge from the front of the partner disk.
- **Glowing Portal Rims:** Sharp boundaries where the Correcting Field concentrates (the gravitational analog of sharp-edge electric fields on a conductor).
- **3D Arrow Grid (`|E_CF|`) & Rim Streamlines:** Vectors and integral curves showing the direction and strength of the portal-induced Correcting Field $\mathbf{E}_{\text{CF}}$ alone.
- **Movable Slice Plane (`geff`, `ecf`, `phi`):** A live cross-section heatmap showing total effective gravity $\|\mathbf{g}_{\text{eff}}\|$, counter-field strength $\|\mathbf{E}_{\text{CF}}\|$, or total scalar potential $\Phi$.
- **Test Particles & Live Telemetry:** Deterministic point masses colored by crossing history and speed. `Scene → Live Telemetry` tracks `max ΔE (sample)`, confirming that energy stays conserved across repeated portal loops.

---

## Try These First (3 Signature Recipes)

Open **⚙ Settings** (`S` or `,`) to try these three setups immediately in the live 3D canvas:

| Recipe | Settings | What to Watch For |
| --- | --- | --- |
| **1. The Calm Chamber** | `Scene → Preset = floor-ceiling`, both `Field Terms` **on**, click **✦ Burst ×100** | A dark, near-0-g pocket forms between the floor and ceiling disks (`\|g_eff\| ≈ 0.000 m/s²` at midpoint), and `max ΔE (sample)` stays near `0.0000` even after hundreds of crossings. |
| **2. Physical Capacitor vs. 0-g Ramp** | On `floor-ceiling`, uncheck `Scene → Field Terms → Gap (0-g) term`, then toggle `Field source (viz)` between `runtime` and `reference` | Reveals that a pure harmonic Laplace solution cancels only part of gravity at $h = 2R$, and shows how closely the fast tabulated BEM model matches the live reference solver. |
| **3. Asymmetric Slingshot & Scaling** | `Scene → Preset = unequal-radii`, `Visuals → Slice shows = ecf` | The smaller ceiling disk ($R = 0.7\text{ m}$, $\lambda = 0.50$) develops a brighter rim spike and focuses incoming floor-portal particles into a tighter beam on exit. |

---

## How It Works (Intuition & Core Math)

In most portal games, placing one portal on the floor and another on the ceiling creates a free-energy loop: falling objects accelerate forever. **Gravitic Portals** eliminates that paradox by defining gravity from a single-valued scalar potential $\Phi(\mathbf{x})$ and treating each portal pair as a **Dirichlet boundary condition** requiring linked points to share the same total potential:

$$\Phi(\mathbf{x}) = \Phi_0(\mathbf{x}) + \Phi_c(\mathbf{x}), \qquad \Phi(\mathbf{x}) = \Phi(T(\mathbf{x})) \quad \forall \mathbf{x} \in D_A$$

Here $\Phi_0(\mathbf{x}) = g y$ is uniform ambient gravity ($g = 9.81\text{ m/s}^2$) and $\Phi_c$ is the harmonic **Correcting Field** potential ($\nabla^2 \Phi_c = 0$ away from the disks), mathematically identical to the electrostatic potential of two charged circular metal plates (a disk capacitor). Total effective gravity is its exact gradient:

$$\mathbf{g}_{\text{eff}}(\mathbf{x}) = -\nabla \Phi(\mathbf{x}) = \mathbf{g}_0 + \mathbf{E}_{\text{CF}}(\mathbf{x}), \qquad \oint \mathbf{g}_{\text{eff}} \cdot d\mathbf{l} = 0$$

Because $\mathbf{g}_{\text{eff}}$ is strictly conservative, no closed loop through any number of portals can gain net energy. At runtime, the app normalizes arbitrary portal pairs into a 5-parameter canonical space $(d, \psi, \theta, \phi, \lambda)$ and interpolates a precomputed 6,720-configuration softened boundary-element table (`assets/field-table.bin`), with a direct LU solve fallback and an optional conservative coaxial zero-g gap ramp.

For step-by-step intuition, UI decoding, and 5 browser labs, read the [Background & Guided Exploration](docs/education/01-background.md). For full derivations, parameter defaults, and a prose-vs.-code audit, read [Algorithm & Mathematical Specification](docs/algorithm-and-math.md).

---

## Documentation & Exploration Map

| Resource | Audience | Description |
| --- | --- | --- |
| [Background & Guided Exploration](docs/education/01-background.md) | Students & curious readers | Intuition, disk-capacitor analogy, Visual Vocabulary, Control Panel Decoder, and 5 Predict → Observe → Explain browser labs |
| [Algorithm & Mathematical Specification](docs/algorithm-and-math.md) | Engineers & researchers | Formal equations, 5D canonicalization & 7 modes, softened-BEM solver, velocity-Verlet + crossing math, full parameter table, and discrepancy audit |
| [Narrated Demo Video Series](demo/series/index.html) | Visual learners | Multi-episode narrated Playwright walkthrough covering the calm chamber, field slices, presets, live sculpting, and emitters |
| [Mathematical Glossary](../../glossary/index.html) | All readers | Site-wide terminology reference for potential theory, Laplace's equation, conservative fields, and numerical integration |

### Historical Scratchpads & Design Notes

The original author notes are preserved for provenance (not user-facing documentation; see the [Discrepancy Audit](docs/algorithm-and-math.md#8-discrepancy-audit-vs-ideamd--equipotential_ideamd) for where the live code diverged):

- [`idea.md`](idea.md) — Original field-theoretic game-design pitch (three-piece heuristic model, 0-g chambers, variable-radius scaling).
- [`plan.md`](plan.md) — Phased implementation plan and Risks R1–R9 documenting the evolution to the 5D tabulated BEM solver.
- [`fork.md`](fork.md) — Scope note establishing this copy as the non-gamified math/physics explorer.
- [`Equipotential_idea.md`](Equipotential_idea.md) — Separate gamified puzzle-game spin-off concept (voxel grid with energized wall plates and no portals).

---

## Running Locally & Tests

Requires Node.js $\ge 18$ (zero runtime bundler; Three.js is loaded via import map in `index.html`).

```bash
# Serve the interactive 3D explorer locally
npm run serve

# Run the headless physics, conservation, crossing, and determinism test suite
npm test

# Run a deterministic headless scenario and export particle trajectories to CSV
node test/run-scenario.js levels/floor-ceiling.json --steps 2000 --out out.csv

# Regenerate the 6,720-configuration precomputed field table (assets/field-table.bin)
npm run tabulate
```
