# Gravitic Portals — Algorithm & Mathematical Specification

> **Scope:** Code-grounded specification of the gravitational potential fields, portal boundary conditions, tabulated softened-BEM solver, optional zero-g gap design term, velocity-Verlet particle integrator, and portal-crossing transform implemented in `Math/experiments/gravitic-portals/src/`.

---

## 1. Gravitational Potential & Conservative Field Formulation

Rather than assigning an ad-hoc force vector at every point, the simulation derives gravity from a single-valued scalar gravitational potential $\Phi(\mathbf{x})$:

$$\mathbf{g}_{\text{eff}}(\mathbf{x}) = -\nabla \Phi(\mathbf{x})$$

The total potential is decomposed into a prescribed uniform ambient background $\Phi_0$ and a portal-induced **Correcting Field** potential $\Phi_c$ (`src/core/field/fieldSystem.js` → `FieldSystem.totalPotential()`, `FieldSystem.geff()`):

$$\Phi(\mathbf{x}) = \Phi_0(\mathbf{x}) + \Phi_c(\mathbf{x}), \qquad \mathbf{g}_{\text{eff}}(\mathbf{x}) = \mathbf{g}_0(\mathbf{x}) + \mathbf{E}_{\text{CF}}(\mathbf{x})$$

where:

- **Background potential** (`src/core/background.js` → `createUniformGravity()`):
  $$\Phi_0(\mathbf{x}) = g\,(\mathbf{x} \cdot \hat{\mathbf{u}}), \qquad \mathbf{g}_0(\mathbf{x}) = -\nabla \Phi_0(\mathbf{x}) = -g\,\hat{\mathbf{u}}$$
  with defaults $g = 9.81\text{ m/s}^2$ and $\hat{\mathbf{u}} = (0, 1, 0)$ (Three.js $+Y$ up).
- **Correcting Field** (`src/core/field/tabulated.js` → `createTabulatedModel()`):
  $$\mathbf{E}_{\text{CF}}(\mathbf{x}) = -\nabla \Phi_c(\mathbf{x})$$
  Outside the portal disks, the physical part of $\Phi_c$ is harmonic ($\nabla^2 \Phi_c = 0$) and vanishes at infinity ($\Phi_c(\mathbf{x}) \to 0$ as $\|\mathbf{x}\| \to \infty$).

Because $\mathbf{g}_{\text{eff}}$ is the exact gradient of a single-valued scalar potential $\Phi$, the field is **curl-free** ($\nabla \times \mathbf{g}_{\text{eff}} = \mathbf{0}$) and **conservative**:

$$\oint_{\gamma} \mathbf{g}_{\text{eff}}(\mathbf{x}) \cdot d\mathbf{l} = 0$$

around any closed path $\gamma$ in $\mathbb{R}^3$.

---

## 2. Portal Geometry & Identification Map $T$

Each circular portal $P$ (`src/core/portal.js` → `makePortal()`) is defined by its center $\mathbf{c} \in \mathbb{R}^3$, front-facing unit normal $\hat{\mathbf{n}}$, in-plane unit up vector $\hat{\mathbf{u}}$ (orthogonalized against $\hat{\mathbf{n}}$), right vector $\hat{\mathbf{r}} = \hat{\mathbf{u}} \times \hat{\mathbf{n}}$, radius $R > 0$, and partner `linkId`.

Converting between world coordinates $\mathbf{x}$ and portal-local coordinates $\mathbf{l} = (l_x, l_y, l_z)$ (`toLocal()`, `fromLocal()`):

$$l_x = (\mathbf{x} - \mathbf{c}) \cdot \hat{\mathbf{r}}, \qquad l_y = (\mathbf{x} - \mathbf{c}) \cdot \hat{\mathbf{u}}, \qquad l_z = (\mathbf{x} - \mathbf{c}) \cdot \hat{\mathbf{n}}$$

For a linked pair $(A, B)$ with radii $R_A, R_B$, the portal identification map $T : D_A \to D_B$ (`src/core/portalMap.js` → `createPortalMap()`) rotates by $180^\circ$ about the local up axis (so entering the front of $A$ exits the front of $B$) and scales by $\lambda = R_B / R_A$:

$$T(\mathbf{x}) = \mathbf{c}_B + \lambda\bigl(-l_x\,\hat{\mathbf{r}}_B + l_y\,\hat{\mathbf{u}}_B - l_z\,\hat{\mathbf{n}}_B\bigr)$$

For direction vectors $\mathbf{v}$, `map.dir(v)` applies the rotation part only (no $\lambda$ scaling):

$$T_{\text{dir}}(\mathbf{v}) = -(\mathbf{v} \cdot \hat{\mathbf{r}}_A)\,\hat{\mathbf{r}}_B + (\mathbf{v} \cdot \hat{\mathbf{u}}_A)\,\hat{\mathbf{u}}_B - (\mathbf{v} \cdot \hat{\mathbf{n}}_A)\,\hat{\mathbf{n}}_B$$

In the interactive UI, portal normals are parameterized by `(yaw, pitch)` in degrees (`normalFromYawPitch()`):

$$\hat{\mathbf{n}}(\text{yaw}, \text{pitch}) = \bigl(\cos p \sin y,\; \sin p,\; \cos p \cos y\bigr)$$

---

## 3. Equipotential Boundary Condition & Canonical Reduction

### 3.1 Pointwise Symmetric Dirichlet Condition

To prevent energy gain or loss across a portal seam, the total potential must match point-for-point under $T$:

$$\Phi(\mathbf{x}) = \Phi(T(\mathbf{x})) \quad \forall \mathbf{x} \in D_A$$

Substituting $\Phi = \Phi_0 + \Phi_c$ yields the jump constraint $\Phi_c(\mathbf{x}) - \Phi_c(T(\mathbf{x})) = \Phi_0(T(\mathbf{x})) - \Phi_0(\mathbf{x})$. Both the runtime solver (`src/core/field/canonical.js` → `canonicalize()`) and the reference BEM solver (`src/core/field/reference.js` → `solveReferencePairs()`) enforce the **pointwise symmetric split**:

$$\Phi_c(\mathbf{x}) = \frac{1}{2}\bigl(\Phi_0(T(\mathbf{x})) - \Phi_0(\mathbf{x})\bigr) \quad (\mathbf{x} \in D_A), \qquad \Phi_c(\mathbf{y}) = \frac{1}{2}\bigl(\Phi_0(T^{-1}(\mathbf{y})) - \Phi_0(\mathbf{y})\bigr) \quad (\mathbf{y} \in D_B)$$

Unlike a constant-per-disk condition $\pm \Delta\Phi/2$, this pointwise affine condition handles arbitrarily tilted portals where $\Phi_0$ varies across a disk face. For coaxial horizontal disks with $R_A = R_B$, it reduces identically to $\Phi_c|_{D_A} = +\Delta\Phi/2$ and $\Phi_c|_{D_B} = -\Delta\Phi/2$, where $\Delta\Phi = \Phi_0(\mathbf{c}_B) - \Phi_0(\mathbf{c}_A)$.

### 3.2 Five-Parameter Canonicalization & 7 Affine Modes

To avoid solving a dense linear system on every frame, `canonicalize()` normalizes any portal pair into a canonical frame where the larger disk ("primary" $P$, radius $R = R_P$) is the unit disk at the origin facing $+Z$, the secondary center $\mathbf{B}$ lies in the $X \ge 0$ half of the $XZ$ plane, and the frame is optionally mirrored ($Y \to -Y$) so the secondary normal satisfies $n_y \ge 0$:

$$\mathbf{B} = d\,(\sin\psi,\, 0,\, \cos\psi), \qquad \hat{\mathbf{n}}_S = (\sin\theta\cos\phi,\, \cos\theta,\, \sin\theta\sin\phi), \qquad \lambda = \frac{R_S}{R_P} \in (0, 1]$$

with $d = \|\mathbf{c}_S - \mathbf{c}_P\| / R_P$, $\psi \in [0, \pi]$, $\theta \in [0, \pi/2]$, and $\phi \in [-\pi, \pi)$.

Because $\Phi_0$ is linear in $\mathbf{x}$ and $T$ is affine, the Dirichlet data on $P$ and $S$ is an affine function of canonical coordinates. By linearity of Laplace's equation, $\Phi_c$ is an exact linear combination of **7 geometry-only modes** (`MODES = 7` in `src/core/field/canonical.js` → `modeRow()`, `modeCoefficients()`):

- On primary $P$ ($z = 0$): $1,\; x,\; y$ (3 modes).
- On secondary $S$: $1,\; x - B_x,\; y - B_y,\; z - B_z$ (4 modes).

The 7 mixing coefficients $c_0, \dots, c_6$ are evaluated directly from `vP` and `vS` at the disk centers and unit axis offsets at runtime, completely removing gravity magnitude, gravity direction, and absolute scale from the precomputed table.

---

## 4. Field Solvers: Tabulated Softened-BEM, Gap Term, Reference BEM & Legacy Analytic

### 4.1 Physical CF — Softened-Source Panel Collocation (`panels.js`, `solve.js`, `table.js`, `tabulated.js`)

Each disk is discretized into `rings = 10` radial rings graded toward the rim by $r_i = R \sin\!\left(\frac{\pi i}{2\,\text{rings}}\right)$ (`src/core/field/panels.js` → `diskLayout()`). Ring 0 is a single central disk collocated at the disk center; rings $1 \dots 9$ are split into `sectors = 24` angular panels, giving $n_{\text{disk}} = 1 + 9 \times 24 = 217$ panels per disk ($n = 434$ unknowns per pair). Each sector panel is represented by `sub = 6` equally spaced point sources of area weight $w_s = A_{\text{panel}} / \text{sub}$ ($N_{\text{src}} = 2 \times (1 + 9 \times 24 \times 6) = 2594$ sources per pair).

Both the collocation matrix (`kernelSystem()`) and runtime field evaluation (`tabulated.js` → `exact()`) share the **same Plummer-softened free-space Green's function**:

$$G_\varepsilon(\mathbf{x}, \mathbf{y}) = \frac{1}{4\pi\sqrt{\|\mathbf{x} - \mathbf{y}\|^2 + \varepsilon^2}}$$

where the per-panel softening $\varepsilon = \text{epsRel} \cdot \max(\Delta r, r_c \Delta\theta / \text{sub})$ (`epsRel = 0.5`) acts as the rim clamp ($s_{\min}$), keeping the rim field finite while making the Dirichlet boundary condition exact at every collocation point without quadrature-switching seams.

- **Offline tabulation** (`tools/tabulate.js`, `src/core/field/table.js`): Solves the $434 \times 434$ dense system via LU factorization with partial pivoting (`src/core/linalg.js` → `luFactor()`, `luSolve()`) once per grid point across 7 right-hand sides on the 5D grid `DEFAULT_AXES` ($7 \times 6 \times 4 \times 8 \times 5 = 6720$ configurations). Panel charge densities $\sigma$ are quantized to `Int16` with per-(config, mode) `Float32` scale factors and stored in `assets/field-table.bin` (`GPFT` v1 format).
- **Runtime interpolation & fallback** (`src/core/field/tabulated.js` → `createTabulatedModel()`): On each portal change, `table.interpolate(params, coefs)` performs 32-corner 5D multilinear interpolation (periodic in $\phi$) to recover the combined density $\sigma = \sum_{m=0}^6 c_m \sigma_m$. If a pair lies outside the tabulated $(d, \lambda)$ range or `field-table.bin` has not loaded yet, it falls back seamlessly to `solveCombined()` (one direct $434 \times 434$ solve).
- **Near-field exact sum + far-field multipole blend** (`tabulated.js` → `evalSource()`): World-space sources with charge $q_k = \sigma_{\text{panel}(k)} w_k R$ and softening $\varepsilon_k^2 = e_{2,k} R^2$ are evaluated directly for $s = r / \text{ext} \le \text{farLo} = 3$, and via a monopole ($Q$), dipole ($\mathbf{p}$), and traceless quadrupole ($\mathbf{M}$) expansion for $s \ge \text{farHi} = 4$:
  $$\Phi_{\text{multi}}(\mathbf{r}) = \frac{1}{4\pi}\left(\frac{Q}{r} + \frac{\mathbf{p}\cdot\mathbf{r}}{r^3} + \frac{\mathbf{r}^\top \mathbf{M} \mathbf{r}}{2 r^5}\right)$$
  Across $s \in [3, 4]$, the two potentials are blended with cubic `smoothstep` $w(s)$ and **differentiated analytically**:
  $$\Phi = \Phi_{\text{exact}} + w(s)(\Phi_{\text{multi}} - \Phi_{\text{exact}}), \qquad \nabla\Phi = \nabla\Phi_{\text{exact}} + w(\nabla\Phi_{\text{multi}} - \nabla\Phi_{\text{exact}}) + (\Phi_{\text{multi}} - \Phi_{\text{exact}})\nabla w$$
  preserving exact curl-freeness through the transition zone.

### 4.2 Gap (0-g) Design Term (`gap.js`, `tabulated.js`)

For facing coaxial disks separated by $h \sim 2R$, the exact harmonic Dirichlet solution cancels only part of ambient gravity at the midpoint (full cancellation only holds in the parallel-plate limit $h \ll R$). When `terms.gap` is enabled, a conservative scalar **gap design term** (`src/core/field/gap.js`) blends $\Phi_c$ toward the ideal linear ramp $\Phi_{\text{ramp}}(\mathbf{x}) = V_a + \frac{V_b - V_a}{h} t$ (where $V_a = +\Delta\Phi/2$, $V_b = -\Delta\Phi/2$, $t = (\mathbf{x} - \mathbf{c}_a) \cdot \hat{\mathbf{a}}$) inside the frustum between the disks:

$$\Phi_c(\mathbf{x}) \leftarrow \Phi_c(\mathbf{x}) + w_{\text{gap}}(\mathbf{x})\bigl(\Phi_{\text{ramp}}(\mathbf{x}) - \Phi_{\text{disks}}(\mathbf{x})\bigr)$$

The weight $w_{\text{gap}} = \text{coax} \cdot h_{\text{fade}} \cdot w_r(\rho) \cdot w_a(t)$ smoothly gates coaxiality ($\hat{\mathbf{n}}_a \cdot \hat{\mathbf{a}}$ and $-\hat{\mathbf{n}}_b \cdot \hat{\mathbf{a}}$ over $[0.95, 0.995]$), fades out with separation ratio $h / R_m \in [3, 8]$, and tapers radially and axially with pad fraction `gapPadRel = 0.25`. Its gradient $\nabla w_{\text{gap}}$ is computed by central finite differences (`fdStep = 1e-5`), and the product rule is applied to $\nabla\Phi_c$, keeping the combined field curl-free.

### 4.3 Reference BEM Solver (`reference.js`) & Legacy Analytic Model (`analytic.js`)

- **Reference BEM** (`src/core/field/reference.js` → `solveDisks()`, `solveReferencePairs()`): Uses unsoftened $1/(4\pi r)$ Green's functions with an analytic rectangular self-interaction integral
  $$A_{ii} = \frac{1}{2\pi}\bigl(a \operatorname{asinh}(b/a) + b \operatorname{asinh}(a/b)\bigr)$$
  and adaptive panel subdivision whenever $d \le 2 \sqrt{a^2 + b^2}$. Used in unit tests (`rings = 16, sectors = 24`) and the optional UI debug overlay `Field source (viz) = reference` (`rings = 10, sectors = 16` in `src/app/main.js`).
- **Legacy Analytic Model** (`src/core/field/analytic.js` → `createAnalyticModel()`): Jointly solves amplitudes of closed-form oblate-spheroidal isolated-disk potentials $\varphi = \frac{2}{\pi}\arcsin\!\bigl(\frac{2R}{d_1 + d_2}\bigr)$ at disk centers. Retained for regression tests (`test/field.analytic.test.js`); superseded in `FieldSystem` by `tabulated.js`.

---

## 5. Particle Integration, Portal Crossing & Energy Bookkeeping

### 5.1 Symplectic Velocity-Verlet Integration (`integrator.js`, `world.js`)

Particles are unit-mass ($m = 1$) test particles integrated with a fixed timestep $\Delta t = 1/120\text{ s}$ using kick–drift–kick velocity-Verlet (`src/core/sim/integrator.js` → `stepVerlet()`):

$$\mathbf{v}_{n+1/2} = \mathbf{v}_n + \frac{\Delta t}{2}\,\mathbf{g}_{\text{eff}}(\mathbf{x}_n), \qquad \mathbf{x}^*_{n+1} = \mathbf{x}_n + \Delta t\,\mathbf{v}_{n+1/2}$$

$$(\mathbf{x}_{n+1}, \mathbf{v}'_{n+1/2}) = \text{crossPortals}(\mathbf{x}_n, \mathbf{x}^*_{n+1}, \mathbf{v}_{n+1/2}), \qquad \mathbf{v}_{n+1} = \mathbf{v}'_{n+1/2} + \frac{\Delta t}{2}\,\mathbf{g}_{\text{eff}}(\mathbf{x}_{n+1})$$

### 5.2 One-Sided Crossing & Seam Energy Continuity (`crossing.js`)

During the drift segment $\mathbf{x}_0 \to \mathbf{x}_1$, `findCrossing()` checks all portal disks in deterministic sorted ID order (`compareIds`) for the earliest **front-to-back** plane crossing ($d_0 = (\mathbf{x}_0 - \mathbf{c})\cdot\hat{\mathbf{n}} > 0$ and $d_1 \le 0$) whose intersection point $\mathbf{x}_{\text{hit}} = \text{lerp}(\mathbf{x}_0, \mathbf{x}_1, s)$ lies within $l_x^2 + l_y^2 \le R^2$. Back-to-front motion passes straight through.

On crossing (`crossPortals()`, up to `maxHops = 4` per step, excluding the exit portal on the next hop):

1. $\mathbf{x}_{\text{exit}} = T(\mathbf{x}_{\text{hit}})$, and the remaining drift vector is rotated and scaled by $\lambda$: $\Delta \mathbf{x}_{\text{rem}} = \lambda\,T_{\text{dir}}(\mathbf{x}_1 - \mathbf{x}_{\text{hit}})$.
2. Velocity is rotated only (no $\lambda$ momentum scaling in Phase 1): $\mathbf{v}_{\text{out}} = T_{\text{dir}}(\mathbf{v})$.
3. **Seam error & optional energy correction**:
   $$\Delta\Phi_{\text{seam}} = \Phi(\mathbf{x}_{\text{hit}}) - \Phi(\mathbf{x}_{\text{exit}})$$
   When `energyCorrection = true` (the default in `World`), exit speed is adjusted so $\frac{1}{2}\|\mathbf{v}_{\text{out}}\|^2 + \Phi(\mathbf{x}_{\text{exit}}) = \frac{1}{2}\|\mathbf{v}\|^2 + \Phi(\mathbf{x}_{\text{hit}})$:
   $$\|\mathbf{v}_{\text{out}}\| \leftarrow \sqrt{\max\!\bigl(0,\; \|\mathbf{v}\|^2 + 2\Delta\Phi_{\text{seam}}\bigr)}$$
   This guarantees that approximation residuals (e.g., from table interpolation or multi-pair superposition) cannot inject phantom energy across a seam.

Total mechanical energy per unit mass is tracked as $E = \frac{1}{2}\|\mathbf{v}\|^2 + \Phi(\mathbf{x})$ (`World.energy()`), and the HUD reports $\max_i (E_i - E_{i,0})$ over the first 60 active particles (`src/app/main.js`).

---

## 6. Complete Symbol & Parameter Table

| Symbol | Code Variable / Key | File | UI Label | Default | Valid Range | Meaning |
| --- | --- | --- | --- | --- | --- | --- |
| $g$ | `gravity.g` | `background.js` | *(preset)* | `9.81` | $> 0$ | Ambient gravitational acceleration ($\text{m/s}^2$) |
| $\hat{\mathbf{u}}$ | `gravity.up` | `background.js` | *(preset)* | `[0, 1, 0]` | Unit vector | Ambient "up" axis ($\Phi_0 = g\,\mathbf{x}\cdot\hat{\mathbf{u}}$) |
| $\mathbf{c}$ | `portal.center` | `portal.js`, `index.html` | `center x/y/z` | Preset-dependent | $x, z \in [-6, 6]$, $y \in [-2, 8]$ | Portal disk center in world meters |
| $(\text{yaw}, \text{pitch})$ | `normalFromYawPitch` | `portal.js`, `index.html` | `yaw°`, `pitch°` | Preset-dependent | $[-180, 180]$, $[-90, 90]$ | Portal front normal orientation in degrees |
| $R$ | `portal.radius` | `portal.js`, `index.html` | `radius` | `1.25` (`floor-ceiling`) | $[0.2, 3.0]$ | Portal disk aperture radius (m) |
| $\lambda$ | `pair.lambda` | `portalMap.js` | `λ` (telemetry) | `1.00` | $> 0$ (table: $[0.25, 1]$) | Scale ratio $R_B / R_A$ across portal map $T$ |
| $\Delta\Phi$ | `pair.dPhi` | `portalMap.js` | `ΔΦ` (telemetry) | `24.53` (`floor-ceiling`) | $\mathbb{R}$ | Center potential difference $\Phi_0(\mathbf{c}_B) - \Phi_0(\mathbf{c}_A)$ |
| — | `terms.disks` | `tabulated.js`, `index.html` | `Physical CF (tabulated)` | `true` | `bool` | Enable tabulated / direct softened-BEM counter-field |
| — | `terms.gap` | `tabulated.js`, `index.html` | `Gap (0-g) term` | `true` | `bool` | Enable coaxial zero-g potential ramp design term |
| — | `fieldSource` | `main.js`, `index.html` | `Field source (viz)` | `'runtime'` | `'runtime' \| 'reference'` | Visualization sampler (runtime model vs. live BEM reference) |
| $N_r, N_\theta, N_{\text{sub}}$ | `DEFAULT_LAYOUT` | `panels.js` | *(internal)* | `rings: 10, sectors: 24, sub: 6` | Positive integers | Panel mesh: 217 panels & 1297 sources per disk |
| $\varepsilon_{\text{rel}}$ | `DEFAULT_LAYOUT.epsRel` | `panels.js` | *(internal)* | `0.5` | $> 0$ | Softening length relative to panel spacing (rim clamp $s_{\min}$) |
| $w_{\text{pad}}$ | `coef.gapPadRel` | `coefficients.js` | *(internal)* | `0.25` | $(0, 1)$ | Radial/axial smoothstep fade width of gap term (relative to $R$) |
| $h_{\text{lo}}, h_{\text{hi}}$ | `coef.gapFadeLo/Hi` | `coefficients.js` | *(internal)* | `3`, `8` | $0 < h_{\text{lo}} < h_{\text{hi}}$ | Separation ratio $h/R_m$ window where gap term fades out |
| $c_{\text{lo}}, c_{\text{hi}}$ | `coef.coaxLo/Hi` | `coefficients.js` | *(internal)* | `0.95`, `0.995` | $[-1, 1]$ | Cosine alignment gate for coaxial gap term |
| $\delta_{\text{fd}}$ | `coef.fdStep` | `coefficients.js` | *(internal)* | `1e-5` | $> 0$ | Central-difference step (m) for $\nabla w_{\text{gap}}$ |
| $s_{\text{lo}}, s_{\text{hi}}$ | `coef.farLo/Hi` | `coefficients.js` | *(internal)* | `3`, `4` | $1 < s_{\text{lo}} < s_{\text{hi}}$ | Exact-sum to multipole blend window (in pair extent units) |
| $\Delta t$ | `world.dt` | `world.js` | *(internal)* | `1 / 120` | $> 0$ | Fixed simulation timestep (s) |
| $R_{\text{bounds}}$ | `world.bounds` | `world.js` | *(internal)* | `80` | $> 0$ | Cull radius from origin for escaping particles (m) |
| — | `world.energyCorrection` | `world.js` | *(internal)* | `true` | `bool` | Clamp exit speed at seam to cancel residual $\Delta\Phi_{\text{seam}}$ |
| — | `maxHops` | `crossing.js` | *(internal)* | `4` | $\ge 1$ | Max chained portal transits per single timestep |
| — | `viz.arrows` | `main.js`, `index.html` | `Arrow grid \|E_CF\|` | `true` | `bool` | Toggle $9 \times 9 \times 9$ 3D counter-field arrow grid |
| — | `viz.slice` | `main.js`, `index.html` | `Slice plane` | `true` | `bool` | Toggle $112 \times 112$ cross-section heatmap plane |
| — | `viz.sliceMode` | `main.js`, `index.html` | `Slice shows` | `'geff'` | `'geff' \| 'ecf' \| 'phi'` | Scalar mapped to slice: $\|\mathbf{g}_{\text{eff}}\|$, $\|\mathbf{E}_{\text{CF}}\|$, or $\Phi$ |
| $z_{\text{off}}$ | `viz.sliceOffset` | `main.js`, `index.html` | `Slice z offset` | `0.00` | $[-3, 3]$ | Z-axis offset of heatmap plane from portal-centroid Z |
| — | `viz.streams` | `main.js`, `index.html` | `Rim streamlines` | `true` | `bool` | Toggle RK2 streamlines seeded around portal rims |

---

## 7. Update Loop, Complexity & Determinism

```mermaid
flowchart TD
    A[requestAnimationFrame frame] --> B{Paused?}
    B -- No --> C["Accumulate dtF (clamped ≤ 0.1 s)"]
    C --> D{"acc ≥ dt (1/120 s) and n < 12"}
    D -- Yes --> E["emitter.step(world) — mulberry32 PRNG"]
    E --> F["world.step(): Velocity-Verlet + crossPortals"]
    F --> D
    B -- Yes --> G
    D -- No --> G{"vizDirty or fieldSystem.version changed?"}
    G -- Yes --> H["Rebuild FieldSystem cache (table interp or direct LU)"]
    H --> I["fieldViz.rebuild() + portalMeshes.sync()"]
    G -- No --> J["particlesView.update(world, alpha)"]
    I --> J
    J --> K["Every 30 frames: update HUD telemetry & max ΔE"]
    K --> L["OrbitControls.update() + renderer.render()"]
```

### Complexity & Numerical Notes

- **Field rebuild (on portal edit only):** Table interpolation is $O(32 \cdot M \cdot n) \approx 9.7 \times 10^4$ multiply-adds per pair (sub-millisecond). Direct solve fallback is $O(n^3)$ for $n = 434$ (a few milliseconds).
- **Per-point field query:** $O(N_{\text{src}})$ in the near field ($N_{\text{src}} = 2594$ sources per pair) and $O(1)$ in the far field ($r \ge 4\,\text{ext}$).
- **Per-step particle update:** $O(P \cdot K \cdot N_{\text{src}})$ for $P$ particles and $K$ portal pairs (two acceleration queries per Verlet step plus potential evaluations on crossings).
- **Determinism:** Core simulation (`src/core/`) never imports Three.js and never calls `Math.random()`. Particle spawning uses `mulberry32` (`src/core/rng.js`), portals are sorted by `compareIds`, and stepping uses fixed $\Delta t = 1/120\text{ s}$. `test/determinism.test.js` verifies byte-identical `World.dump()` snapshots across repeated runs on the same JS engine.

---

## 8. Discrepancy Audit vs. `idea.md` & `Equipotential_idea.md`

Several design choices in the live code intentionally evolved beyond the original brainstorm notes (documented incrementally in `plan.md` Risks R1–R9):

1. **Vertical axis convention:** `idea.md` uses $z$ as height ($\Phi_0 = g z$); `src/core/background.js` uses $+Y$ up ($\Phi_0 = g y$) to match Three.js.
2. **Three-piece heuristic replaced by tabulated softened-BEM:** `idea.md §4.2` proposed blending three hand-crafted regions (uniform gap, $1/\sqrt{s}$ rim, far dipole). In practice, this was replaced first by oblate-spheroidal disk superposition (`analytic.js`) and finally by the 5D precomputed softened-BEM table (`tabulated.js` + `assets/field-table.bin`, Plan R9).
3. **Pointwise vs. constant-per-disk boundary condition:** `idea.md §4.1` held each disk at constant $\pm \Delta\Phi/2$. That fails for tilted portals where $\Phi_0$ varies across the disk face; the code enforces the exact pointwise condition $\Phi_c(\mathbf{x}) = \frac{1}{2}(\Phi_0(T\mathbf{x}) - \Phi_0(\mathbf{x}))$ (Plan R4).
4. **Zero-g chamber requires an explicit design term:** `idea.md §4.3` claimed the coaxial Dirichlet solution yields $g_{\text{eff}} \approx 0$ across the gap. The reference BEM solver proved that exact cancellation only occurs as $h \ll R$; at $h \sim 2R$, the harmonic field cancels only part of $g$. The code separates the **Physical CF (tabulated)** from the optional **Gap (0-g) term** (`gap.js`, Plan R8).
5. **No velocity-dependent "mushy jump" damping:** `idea.md §5.1` described the 0-g chamber as actively damping jumps like a thick fluid. A static conservative gradient field cannot do velocity-dependent damping; no dissipative drag is applied in `src/core/` (Plan R1).
6. **No momentum scaling for $\lambda \neq 1$:** `idea.md §6.2` proposed $\mathbf{p}_{\text{out}} = \lambda \mathbf{p}_{\text{in}}$, which violates energy conservation on asymmetric loops. In `src/core/sim/crossing.js`, position and remaining drift scale by $\lambda$, while velocity is only rotated (preserving speed and kinetic energy; Plan R2).
7. **Rim singularities are softened, not omitted:** `idea.md §1` called edge discontinuities out of scope while `§5.2` treated $1/\sqrt{s}$ rim hazards as a core feature. The code softens every panel source with `epsRel = 0.5` (`panels.js`), yielding a strong, finite rim peak.
8. **`Field source (viz)` affects overlays only:** Switching `Field source (viz)` to `reference` in the UI runs a live `10 × 16` BEM solve for the 3D arrow grid, slice plane, and rim streamlines (`src/app/main.js` → `currentSampler()`), while test particles continue integrating in `world.fieldSystem` (the fast runtime solver).
9. **`Equipotential_idea.md` is a separate concept:** `Equipotential_idea.md` outlines a gamified voxel-grid puzzle game where room walls hold Dirichlet potentials and portals are removed entirely. None of that voxel/plate-switch machinery exists in this non-gamified portal explorer (`fork.md`).
