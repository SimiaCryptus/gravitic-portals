# Gravitic Portals: Hands-On UI Experiments

> **Purpose:** Structured **Predict → Observe → Explain → Go Further** browser labs with one-click starting configurations linked directly to [`recipes.json`](recipes.json).

---

## Experiment 1 — The Calm Chamber vs. Naive Portals

- **Start Lab:** [Launch R1 (Calm Chamber)](../../index.html?autoplay=1&warmup=360) | [Compare R6 (Naive Portals)](../../index.html?autoplay=1&warmup=360#disks=0&gap=0)
- **Predict:** If you drop 100 particles between facing floor and ceiling portals, will they accelerate forever like a video-game infinite loop, or hover?
- **Observe:** Open **Settings → Scene → Live Telemetry**. In `R1`, midpoint `|g_eff|` reads `0.000 m/s²` and particles drift gently through the cool interior pocket. Now uncheck both **Physical CF (tabulated)** and **Gap (0-g) term** (or open `R6`). Midpoint `|g_eff|` jumps to `9.810 m/s²` and crossings surge rapidly.
- **Explain:** The upward correcting field cancels ambient gravity inside the gap and makes the total potential $\Phi$ single-valued across both mouths, eliminating free-energy loops.
- **Go Further:** Re-enable **Physical CF** only (`gap=0`) and compare the partial cancellation (`|g_eff| > 0`) to the full `0 g` chamber.

---

## Experiment 2 — Pure Harmonic Capacitor & Reference BEM Verification

- **Start Lab:** [Launch R2 (Reference BEM, `ecf` slice)](../../index.html?autoplay=1&warmup=360#source=reference&gap=0&sliceMode=ecf)
- **Predict:** Where on the `ecf` heatmap is the counter-field strongest — at the center of the portal disk or along its circular rim?
- **Observe:** Bright hot rings glow around both circular rims, while the interior is cooler. Toggle **Field source (viz)** between `runtime` and `reference` and sweep **Slice z offset** from `-2` to `+2`.
- **Explain:** Just like an electric charge crowding onto the sharp edge of a metal disk capacitor, gravitational flux concentrates at the circular rim where the boundary potential transitions abruptly to free space.
- **Go Further:** Keep `gap=0`, open **Portals & Particles → Portal Geometry**, select `portal 2 → 1`, and lower `center y` from `2.5` down to `0.8`. Watch the pure harmonic field approach `0 g` as $h \ll R$.

---

## Experiment 3 — Breaking the Equipotential Null

- **Start Lab:** [Launch R3 (Wall-to-Wall)](../../index.html?autoplay=1&warmup=360#preset=wall-wall)
- **Predict:** With two vertical portals facing each other at the exact same height ($y = 1.5\text{ m}$), how strong will the correcting field be?
- **Observe:** `ΔΦ` is `0.00`, the arrow grid disappears, and particles follow ordinary parabolic arcs through the wall portals. Now raise `portal 2 → 1`'s `center y` to `3.5`.
- **Explain:** Equal-height portals already satisfy $\Phi_0(A) = \Phi_0(B)$, so $\Phi_c \equiv 0$. Creating any height offset introduces $\Delta\Phi = g\,\Delta y$ and immediately awakens the 3D dipole correcting field.
- **Go Further:** Switch directly to [R4 (`tilt-45`, `phi` slice)](../../index.html?autoplay=1&warmup=360#preset=tilt-45&sliceMode=phi) to see how tilting one portal warps the equipotential contours across the entire chamber.

---

## Experiment 4 — Geometric Compression & Rim Focus

- **Start Lab:** [Launch R5 (Unequal Radii, `λ = 0.5`)](../../index.html?autoplay=1&warmup=360#preset=unequal-radii)
- **Predict:** When a large floor portal ($R = 1.4\text{ m}$) connects to a half-size ceiling portal ($R = 0.7\text{ m}$), which rim glows hotter and what happens to a wide burst of particles?
- **Observe:** Click **Burst ×100**. The calm pocket tapers upward like a funnel, the smaller ceiling rim shows a tighter intense halo, and wide incoming particle clouds emerge tightly focused from the smaller mouth.
- **Explain:** Coordinate mapping scales exit positions by $\lambda = R_2 / R_1 = 0.5$, and the smaller radius of curvature intensifies the local rim field gradient.
- **Go Further:** Shrink `portal 2 → 1`'s radius below `0.35 m` (`λ < 0.25`) and watch **Live Telemetry** switch seamlessly from `field: table` to `field: solve` once outside the 5D table bounds.
