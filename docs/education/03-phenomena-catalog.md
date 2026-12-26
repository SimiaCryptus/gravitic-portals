# Gravitic Portals: Phenomena Catalog

> **Purpose:** Field guide mapping each empirically confirmed gravitational phenomenon (`P1`–`P6`) to its canonical recipe (`R1`–`R6`), clickable live 3D launch URL, quantitative signature, and underlying mechanism.

---

## P1 — The Zero-g Calm Chamber (`R1-calm-chamber-baseline`)

- **Launch Live:** [Open R1 in Gravitic Portals](../../index.html?autoplay=1&warmup=360)
- **Regime:** `calm-chamber` (`preset=floor-ceiling`, `disks=1`, `gap=1`)
- **Quantitative Signature:** Midpoint `|g_eff| = 0.0000 m/s²`, midpoint `|E_CF| = 9.8100 m/s²`, `ΔΦ = 24.525 m²/s²`, `solver = table`.
- **What You See:** A deep cool pocket on the `geff` slice plane directly between the floor and ceiling disks, surrounded by bright rim halos. Arrows point straight upward inside the chamber and loop back downward outside like a magnetic dipole.
- **Mechanism:** Enforcing equal total potential $\Phi(A) = \Phi(B)$ across a height gap $h = 2.5\text{ m}$ creates an upward gradient $-\nabla \Phi_c$ that cancels ambient downward gravity $\mathbf{g}_0 = (0, -9.81, 0)$. Because $\mathbf{g}_{\text{eff}} = -\nabla\Phi$ is globally conservative, closed loops through the portals cannot generate free energy.
- **Neighboring Regimes:** Uncheck **Gap (0-g) term** to reveal pure harmonic flux leakage (`P2`), or uncheck both terms to expose the naive perpetual-motion fall (`P6`).

---

## P2 — Pure Harmonic Capacitor & Rim Singularities (`R2-pure-laplace-reference`)

- **Launch Live:** [Open R2 in Gravitic Portals](../../index.html?autoplay=1&warmup=360#source=reference&gap=0&sliceMode=ecf)
- **Regime:** `harmonic-boundary-field` (`source=reference`, `gap=0`, `sliceMode=ecf`)
- **Quantitative Signature:** Midpoint `|g_eff| = 1.0309 m/s²`, midpoint `|E_CF| = 8.7791 m/s²` (`89.5%` cancellation), rim peak `|E_CF| = 20.33 m/s²` (softened reference BEM).
- **What You See:** Switching the slice to `ecf` highlights intense hot rings around both circular rims while the gap interior glows softly rather than reaching full cancellation.
- **Mechanism:** Solutions to Laplace's equation $\nabla^2 \Phi_c = 0$ between finite disks of separation $h = 2R$ leak field lines radially outward. Like an electrostatic parallel-plate capacitor, field strength spikes like $1/\sqrt{s}$ near the sharp circular edge.
- **Neighboring Regimes:** Lowering the ceiling disk (`center y` toward `0.8 m`) shrinks $h/R$ so the pure harmonic field approaches `100%` cancellation on its own.

---

## P3 — Equipotential Null (`R3-equipotential-null`)

- **Launch Live:** [Open R3 in Gravitic Portals](../../index.html?autoplay=1&warmup=360#preset=wall-wall)
- **Regime:** `equipotential-null` (`preset=wall-wall`)
- **Quantitative Signature:** `ΔΦ = 0.000 m²/s²`, midpoint `|E_CF| = 0.0000 m/s²`, midpoint `|g_eff| = 9.8100 m/s²`, `max |ΔE| = 0.000000`.
- **What You See:** The 3D arrow grid and rim streamlines vanish completely, leaving a uniform `9.81 m/s²` slice plane. Particles arc cleanly through the wall portals along ordinary parabolas.
- **Mechanism:** Both vertical portals share center height $y = 1.5\text{ m}$ and identical vertical potential profiles, so $\Phi_0(A) = \Phi_0(B)$ already holds everywhere on the mouths. The unique harmonic correction is $\Phi_c \equiv 0$.
- **Neighboring Regimes:** Raising Portal 2's `center y` immediately breaks symmetry ($\Delta\Phi > 0$) and switches on the dipole correcting field.

---

## P4 — Asymmetric Potential Warp (`R4-tilted-asymmetric`)

- **Launch Live:** [Open R4 in Gravitic Portals](../../index.html?autoplay=1&warmup=360#preset=tilt-45&sliceMode=phi)
- **Regime:** `asymmetric-dipole` (`preset=tilt-45`, `sliceMode=phi`)
- **Quantitative Signature:** Midpoint `|g_eff| = 7.9902 m/s²`, midpoint `|E_CF| = 3.5987 m/s²`, rim peak `|E_CF| = 130.70 m/s²`, `136` crossings in 3 seconds.
- **What You See:** On the `phi` potential heatmap, smooth equipotential contours bend diagonally to connect the flat floor disk to the $45^\circ$ elevated disk. Particles pour through the floor and launch sideways out of the tilted aperture.
- **Mechanism:** Because the tilted disk spans multiple ambient heights while the floor disk is horizontal, the pointwise boundary condition $\Phi(\mathbf{x}_A) = \Phi(\mathbf{x}_B)$ forces both a monopole potential shift and a dipole tilt gradient across the room.

---

## P5 — Unequal Radii & Geometric Scaling (`R5-unequal-radii-scaling`)

- **Launch Live:** [Open R5 in Gravitic Portals](../../index.html?autoplay=1&warmup=360#preset=unequal-radii)
- **Regime:** `geometric-scaling` (`preset=unequal-radii`, $R_1 = 1.4\text{ m}$, $R_2 = 0.7\text{ m}$)
- **Quantitative Signature:** `λ = 0.5000`, midpoint `|g_eff| = 0.0000 m/s²`, rim peak `|E_CF| = 257.11 m/s²`.
- **What You See:** The low-gravity calm pocket tapers into an inverted funnel — wide above the large floor mouth and pinched beneath the half-size ceiling mouth, with a brighter rim halo on the smaller portal.
- **Mechanism:** Portal transit maps local disk coordinates by $\lambda = R_2 / R_1 = 0.5$, focusing wide incoming clouds into a compact outgoing beam while concentrating boundary curvature on the smaller rim.

---

## P6 — Naive Portal Failure Mode (`R6-naive-perpetual-loop`)

- **Launch Live:** [Open R6 in Gravitic Portals](../../index.html?autoplay=1&warmup=360#disks=0&gap=0)
- **Regime:** `non-conservative-edge-case` (`disks=0`, `gap=0`)
- **Quantitative Signature:** Midpoint `|g_eff| = 9.8100 m/s²`, `|E_CF| = 0`, `608` crossings in 3 seconds (`solver = off`).
- **What You See:** With both correcting terms disabled, the calm chamber disappears and particles plummet endlessly from ceiling to floor, accumulating speed on every loop.
- **Mechanism:** Without $\Phi_c$ reconciling the $\Delta\Phi = 24.525\text{ m}^2/\text{s}^2$ height mismatch, each floor-to-ceiling crossing teleports a particle upward across a potential jump, illustrating why naive video-game portals violate conservation of energy.
