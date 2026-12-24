# Gravitic Portals — Background & Guided Exploration

> **Prerequisites:** Everyday intuition for gravity, height, and vectors — everything else (scalar potentials, Laplace's equation, and boundary-value problems) is introduced inline below. For formal definitions of terms linked throughout this guide, see the [Mathematical Glossary](../../../../glossary/index.html).

---

## 1. Intuition: Why Naive Portals Break Gravity

Imagine a classic video-game portal pair: one circular portal on the **floor** and another directly above it on the **ceiling**. Drop a ball into the floor portal. It falls out of the ceiling still moving downward, accelerates through the room again, re-enters the floor faster than before, and repeats forever. Every trip around the loop creates free kinetic energy out of thin air — a perpetual-motion machine.

**The core twist of Gravitic Portals:** instead of treating a portal as a magical doorway that ignores gravity, we treat a portal as a **promise about gravitational potential**.

Think of gravitational potential $\Phi$ as a smooth "elevation landscape" that gravity rolls downhill on. Ordinary gravity is a flat tilted ramp: higher up means higher potential, and gravity always points straight downhill. When you link a floor disk and a ceiling disk as a portal pair, you declare that **both circular patches must sit at the exact same potential**.

Because the floor and ceiling started at different heights, forcing them to agree forces the surrounding space to bend its gravity smoothly to bridge the mismatch. That smooth bending is the **Correcting Field** ($\mathbf{E}_{\text{CF}}$).

### The Disk-Capacitor Analogy

Away from solid masses, gravitational potential and electrostatic voltage obey the exact same equation (**Laplace's equation**, $\nabla^2 \Phi = 0$; see the [Mathematical Glossary](../../../../glossary/index.html)). Holding two circular portals at compensating potentials is mathematically identical to a classic 19th-century physics problem: **two charged circular metal plates (a disk capacitor)** held at opposite voltages.

Three striking behaviors fall straight out of that analogy:

1. **The Calm Chamber:** Between two facing floor-and-ceiling portals, the Correcting Field points upward, actively opposing ordinary downward gravity. Inside the gap, effective gravity drops close to zero — not because gravity was "turned off", but because two fields cancel each other out.
2. **Lightning-Rod Rims:** Just as electric fields spike violently at sharp metal edges, gravity intensifies dramatically right at the circular rim of every portal. The center of a portal is calm; the edge is a slingshot.
3. **Dipole Far Field:** Far away from the portal pair, the two opposite effects mostly cancel out, fading rapidly so the rest of the room barely notices the portals are there.

---

## 2. Gentle Math Behind the Canvas

You only need four compact equations to read every number in the app:

1. **Total Potential:** Ordinary ambient gravity ($\Phi_0 = g y$, where $g = 9.81\text{ m/s}^2$) plus the portal-generated correction ($\Phi_c$):
   $$\Phi(\mathbf{x}) = \Phi_0(\mathbf{x}) + \Phi_c(\mathbf{x})$$
2. **Effective Gravity:** Gravity always points down the steepest slope of the total potential:
   $$\mathbf{g}_{\text{eff}}(\mathbf{x}) = -\nabla \Phi(\mathbf{x}) = \mathbf{g}_0 + \mathbf{E}_{\text{CF}}(\mathbf{x})$$
3. **No Free-Energy Loops:** Because $\mathbf{g}_{\text{eff}}$ comes from one single-valued potential $\Phi$ and the portal mouths match in potential, the total work done around any closed path — even looping through portals endlessly — is always zero:
   $$\oint \mathbf{g}_{\text{eff}} \cdot d\mathbf{l} = 0$$
4. **Geometric Scale Factor:** If portal $B$ has a different radius from portal $A$, any point entering $A$ maps proportionally to $B$ with scale factor:
   $$\lambda = \frac{R_B}{R_A}$$

For exact equations, the 5D tabulated BEM solver, and code-to-theory mapping, see [Algorithm & Math](../algorithm-and-math.md).

---

## 3. Visual Vocabulary ("What Am I Looking At?")

| Visual Element | Meaning | What Changes to Watch For |
| --- | --- | --- |
| **Translucent Portal Disks & Normal Arrows** | Linked circular portal mouths (`Portal A` and `Portal B` in distinct theme accents). The short arrow marks the **front** face (portals are one-sided: particles only cross front → back). | Orientation (`yaw°`, `pitch°`), aperture size (`radius`), and whether two disks face each other across a gap. |
| **Glowing Portal Rims** | The sharp circular boundary of each disk where the Correcting Field concentrates. | Particles skimming near a rim experience sudden sharp deflections compared to particles crossing near the center. |
| **3D Arrow Grid (`Arrow grid \|E_CF\|`)** | A $9 \times 9 \times 9$ lattice of vectors showing the direction and magnitude of the Correcting Field $\mathbf{E}_{\text{CF}}$ alone (cool/short = weak, warm/long = strong). | In `floor-ceiling`, arrows point **upward** between the disks (opposing gravity) and loop back around the outside like a bar magnet / dipole. |
| **Movable Slice Plane (`Slice plane`)** | A $112 \times 112$ cross-section heatmap at $z = z_{\text{center}} + \text{offset}$. Shows $\|\mathbf{g}_{\text{eff}}\|$ (`geff`), $\|\mathbf{E}_{\text{CF}}\|$ (`ecf`), or total potential $\Phi$ (`phi`). | In `geff` mode, a **dark/cool pocket** between facing portals marks the near-0-g calm chamber, while **bright/hot halos** mark rim spikes. |
| **Rim Streamlines (`Rim streamlines`)** | Integral curves of $\mathbf{E}_{\text{CF}}$ traced forward and backward from points seeded around each portal rim. | Tightly bunched, sharply curving arcs wrapping around the rims reveal high field gradients and dipole return flux. |
| **Test Particles** | Point masses falling through $\mathbf{g}_{\text{eff}}$ and transiting portals. Particles that have **never crossed** use the `Portal A` → rim color ramp; particles that have **crossed at least once** shift to the `Portal B` → danger ramp, brightening with speed. | Watch particles slow down and hover in the calm chamber, whip around rims, or keep steady speeds after repeated portal crossings. |
| **Top HUD & Live Telemetry** | Top bar shows `fps · pts · xings`. `Scene → Live Telemetry` adds simulation time `t`, `max ΔE (sample)`, midpoint `\|g_eff\|`, `ΔΦ`, `λ`, and solver status (`table` vs `solve`). | `max ΔE (sample)` stays near `0.0000` even after hundreds of crossings — live proof that perpetual motion is gone. |

---

## 4. Control Panel Decoder

Open the settings panel with the **⚙ Settings** button (or press `S` / `,`). You can dock it to the right edge with `◧` or filter controls with the search bar.

### Tab 1 — `Scene`

- **Level & Solver**
  - `Preset`: Loads one of 5 built-in chambers: `floor-ceiling` (classic 0-g chamber), `wall-wall` (horizontal facing pair at equal height, so $\Delta\Phi = 0$), `tilt-45` (floor portal paired with a $45^\circ$ tilted elevated portal), `unequal-radii` ($R_1 = 1.4\text{ m}$, $R_2 = 0.7\text{ m}$, $\lambda = 0.5$), and `rain` (wide overhead shower of up to 1500 particles).
  - `Field source (viz)`: Switches the visual overlays between `runtime` (fast precomputed 5D table + optional gap term) and `reference` (live higher-order boundary-element solve of the pure physical field).
- **★ Favorites**
  - Save and recall custom parameter snapshots locally in your browser.
- **Field Terms**
  - `Physical CF (tabulated)`: Toggles the harmonic boundary-element Correcting Field. Turning this **off** removes the physical counter-field and rim spikes.
  - `Gap (0-g) term`: Toggles the smooth coaxial potential ramp that brings the interior gap all the way to near-zero gravity. Turning this **off** shows the pure Laplace/capacitor field alone (partial cancellation at $h \sim 2R$).
- **Live Telemetry**
  - Real-time diagnostics: frame rate, simulation time `t`, active particle count, sampled crossings, `max ΔE (sample)`, midpoint `|g_eff|`, `ΔΦ`, `λ`, and whether the current pair is using the fast `table` or direct `solve`.

### Tab 2 — `Portals & Particles`

- **Portal Geometry**
  - `Portal`: Pick which disk (`portal 1 → 2` or `portal 2 → 1`) to sculpt in real time.
  - `center x`, `center y`, `center z`: Move the portal in 3D space. Raising or lowering `center y` directly changes $\Delta\Phi = g\,\Delta y$ and therefore the strength of the entire Correcting Field.
  - `yaw°`, `pitch°`: Aim the portal's front normal (`pitch = +90°` points straight up, `-90°` points straight down).
  - `radius`: Resize the aperture ($0.2$–$3.0\text{ m}$). Larger radii widen the calm chamber and soften rim curvature; unequal radii change $\lambda$.
- **Particle Emitter**
  - `Mode`: Switch between `fountain` (box spread + initial velocity), `rain` (wide overhead plane), `jet` (aimed conical beam with `yaw°`, `pitch°`, `speed`, `cone°`), and `shell` (spherical shell with inward/outward `radial speed`).
  - Dynamic sliders below `Mode` adjust `rate /s`, `max count`, `lifetime s (0=∞)`, and mode-specific geometry.
  - `Burst ×100`, `Clear`, `Pause / Run`: Inject 100 deterministic particles at once, wipe all particles, or freeze time.

### Tab 3 — `Visuals`

- **Field Overlays & Camera**
  - `Arrow grid |E_CF|`: Toggle the 3D vector lattice.
  - `Slice plane`: Toggle the 2D heatmap cross-section.
  - `Slice shows`: Choose `geff` (effective gravity magnitude $\|\mathbf{g}_{\text{eff}}\|$), `ecf` (counter-field magnitude $\|\mathbf{E}_{\text{CF}}\|$), or `phi` (total potential $\Phi$).
  - `Slice z offset`: Slide the heatmap front-to-back ($-3$ to $+3\text{ m}$) to scan 3D field structure.
  - `Rim streamlines`: Toggle field lines wrapping around portal edges.
  - `⌖ Reset Camera View`: Snap the 3D orbit camera back to its default vantage point.
- **Color Theme**
  - Switch between perceptually calibrated ThemeCAD palettes; all 3D meshes, heatmaps, and particle ramps update live.

### Tab 4 — `About`

- Plain-language overview, keyboard/pointer shortcuts (`Drag`, `Right-drag`, `Scroll`, `Space`, `S`/`,`, `H`, `Double-click slider`), and links to the Companion Page, Background & Learning Guide, Narrated Demo Series, and Mathematical Glossary.

---

## 5. Guided Hands-On Browser Labs

Work through these five short experiments in the live 3D app using **Predict → Observe → Explain**.

### Lab 1 — The Calm Chamber & Breaking Perpetual Motion

1. **Setup:** Load `Scene → Level & Solver → Preset = floor-ceiling`. Open `Scene → Live Telemetry`. Ensure `Physical CF (tabulated)` and `Gap (0-g) term` are both **checked**.
2. **Predict:** In a naive portal game, particles falling through the floor portal loop faster and faster forever. What will happen here to midpoint `|g_eff|` and `max ΔE (sample)`?
3. **Observe:** Click **✦ Burst ×100** and watch for ~10 seconds. Notice the cool, low-gravity pocket on the `geff` slice plane between the two disks, midpoint `|g_eff|` near `0.000 m/s²`, and `max ΔE (sample)` staying locked near `0.0000` even as `crossings` climbs.
4. **Explain:** The upward Correcting Field cancels downward gravity inside the gap, and because both portals share the same total potential $\Phi$, a closed loop through the floor and ceiling cannot extract net energy.
5. **Go Further:** Uncheck **both** `Physical CF (tabulated)` and `Gap (0-g) term` to disable the counter-field — watch midpoint `|g_eff|` jump back to `9.810 m/s²` as gravity returns to normal uniform fall.

### Lab 2 — Physical Capacitor Field vs. The 0-g Design Term

1. **Setup:** Stay on `floor-ceiling` with `Visuals → Slice shows = geff`.
2. **Predict:** If you turn off `Gap (0-g) term` while leaving `Physical CF (tabulated)` **on**, will gravity at the midpoint stay at `0 m/s²`?
3. **Observe:** Uncheck `Scene → Field Terms → Gap (0-g) term`. Watch the calm pocket shrink and midpoint `|g_eff|` rise significantly (well above zero, though still lower than `9.81 m/s²`). Now switch `Field source (viz)` between `runtime` and `reference` — the slice heatmaps match closely!
4. **Explain:** Two real conducting disks separated by $h = 2R$ leak field lines out the sides, so a pure harmonic Laplace solution only achieves partial cancellation at the center (full cancellation only appears when $h \ll R$). The optional `Gap (0-g) term` adds a conservative scalar ramp to complete the zero-g chamber.
5. **Go Further:** Keep `Gap (0-g) term` **off**, go to `Portals & Particles → Portal Geometry`, select `portal 2 → 1`, and drag `center y` down from `2.50` toward `0.80` (making $h \ll R$). Watch the pure physical field naturally approach zero gravity!

### Lab 3 — Lightning-Rod Rims & Field Slingshots

1. **Setup:** Select `Scene → Preset = rain`. Under `Visuals`, set `Slice shows = ecf`, keep `Rim streamlines` **checked**, and uncheck `Arrow grid |E_CF|` for a cleaner view.
2. **Predict:** Where on the `ecf` heatmap will the counter-field be brightest, and what will happen to raindrops falling right along the edge of the upper portal vs. straight down the center?
3. **Observe:** Bright hot rings glow right at both portal rims, wrapped by dense streamline loops. Raindrops entering near the center drift gently through the calm chamber, while raindrops skimming the rims are violently deflected sideways or kicked upward.
4. **Explain:** Near the sharp edge of a constant-potential disk, the gradient diverges like $1/\sqrt{s}$ (clamped smoothly in the solver by panel softening). Just like electric charge crowding onto a lightning rod, gravitational flux crowds onto the portal rim.
5. **Go Further:** Switch `Particle Emitter → Mode = jet`, aim it horizontally just past the upper rim (`center = [-2.5, 2.5, 0]`, `yaw = 90°`, `pitch = 0°`, `speed = 4`), and watch the rim act as a gravitational deflector.

### Lab 4 — Horizontal & Tilted Portals

1. **Setup:** Select `Scene → Preset = wall-wall` and inspect `Live Telemetry`.
2. **Predict:** Both portals sit at the exact same height ($y = 1.5\text{ m}$). How strong will $\Delta\Phi$ and the Correcting Field be?
3. **Observe:** `ΔΦ` is `0.00`, the arrow grid vanishes, and particles fly through the wall portals under ordinary parabolic gravity. Now select `portal 2 → 1` in `Portal Geometry` and raise `center y` to `3.50`, or switch to `Preset = tilt-45`.
4. **Explain:** When two portals sit at the same ambient potential ($\Phi_0(A) = \Phi_0(B)$), no correction is needed ($\Phi_c \equiv 0$). The moment you create a height difference — or tilt a portal so its face spans multiple heights — the pointwise boundary condition switches on a 3D Correcting Field.
5. **Go Further:** In `tilt-45`, switch `Slice shows = phi` and drag `Slice z offset` from `-2` to `+2` to see how the equipotential contours warp smoothly between the flat floor disk and the $45^\circ$ tilted disk.

### Lab 5 — Unequal Radii & Geometric Scaling

1. **Setup:** Select `Scene → Preset = unequal-radii` ($R_1 = 1.4\text{ m}$, $R_2 = 0.7\text{ m}$, so $\lambda = 0.50$). Set `Visuals → Slice shows = geff`.
2. **Predict:** Which portal will have the sharper rim spike, and what happens to a wide cloud of particles entering the large floor portal and exiting the smaller ceiling portal?
3. **Observe:** The calm chamber is asymmetric — wider near the large floor disk and pinched toward the smaller ceiling disk, with a noticeably brighter rim halo on the smaller portal. Particles entering across the wide floor aperture emerge tightly focused through the half-size ceiling aperture.
4. **Explain:** Mapping a larger disk onto a smaller disk compresses local exit coordinates by $\lambda = R_2 / R_1 = 0.5$, and the tighter radius of curvature concentrates the rim gradient more strongly on the smaller mouth.
5. **Go Further:** In `Portal Geometry`, shrink `portal 2 → 1`'s `radius` down to `0.35` ($\lambda = 0.25$) and watch `Live Telemetry` show whether the solver stays inside `field: table` or seamlessly falls back to `field: solve` when pushed below the tabulated $\lambda$ range.
