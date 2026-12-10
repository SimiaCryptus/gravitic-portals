// ThemeCAD theme module for Gravitic Portals — open in https://pcad.cognotik.com/
// Solve with: npm run solve:theme
export default {
  project: 'Gravitic Portals',

  output: {
    css: 'tokens.css',
    manifest: 'themes.js',
    prefix: 'color-',
    format: 'oklch',
    scope: ':root',
    switchMode: ['attribute'],
    defaultTheme: 'mainMenu',
    fallback: false,
  },

  pcad: `# Gravitic Portals — parametric OKLab colour system
# 8 Canonical Core Cognotik themes controlling the HUD (14 Core UI Tokens)
# and the Three.js WebGL scene (portals, particles, grid, field streamlines & heatmap).
space oklab
units none deg
gamut srgb

var s1Step       = 0.04   locked  # canvas -> surface1 (HUD panel)
var s2Step       = 0.08   locked  # canvas -> surface2 (controls, inputs, buttons)
var hoverStep    = 0.06   locked  # brand -> brandHover lightness delta
var accentDH     = 155    locked  # colour-theory hue harmony from brand
var accentC      = 0.14   locked  # secondary accent chroma
var accentL      = 0.76   locked  # target lightness for secondary accent
var linkL        = 0.78   locked  # target lightness for links
var linkC        = 0.13   locked  # target chroma for links
var statusL      = 0.78   locked  # target lightness for success/warning/danger
var textL        = 0.93   locked  # target lightness for primary HUD text
var mutedL       = 0.72   locked  # target lightness for muted captions
var borderL      = 0.54   locked  # target lightness for UI borders
var onAccentL    = 0.15   locked  # target lightness for text on accent chips
var rimL         = 0.96   locked  # target lightness for portal rim
var gridMajStep  = 0.18   locked  # canvas -> gridMajor lightness delta
var gridMinStep  = 0.08   locked  # canvas -> gridMinor lightness delta
var portalL      = 0.78   locked  # target lightness for portalA & portalB
var streamL      = 0.74   locked  # target lightness for field streamlines
var textFloor    = 7      locked  # AAA body text
var mutedFloor   = 4.5    locked  # AA muted labels
var borderFloor  = 3      locked  # UI borders

# ---- inputs (mainMenu = default dark) -----------------------------------
point canvas      at #0b0e14               anchor      # WebGL & page background
point brand       at oklch(76% 0.13 205)   anchor      # Primary UI accent & HUD headings
point portalA     at oklch(78% 0.14 215)   anchor      # Portal A disk/arrow & slow uncrossed particles
point portalB     at oklch(78% 0.15 55)    anchor      # Portal B disk/arrow & crossed particles
point readingGray at oklch(90% 0.014 250)  orientation # Hue/chroma family for text & borders

# ---- derived outputs (seeds = mainMenu) ---------------------------------
point surface1    at oklch(20% 0.014 264)  derived  # HUD panel background
point surface2    at oklch(24% 0.014 264)  derived  # Controls & button fills
point text        at oklch(93% 0.014 250)  derived  # Primary HUD text
point textMuted   at oklch(72% 0.014 250)  derived  # Secondary labels
point border      at oklch(54% 0.014 250)  derived  # Control & panel outlines
point brandHover  at oklch(82% 0.12 205)   derived  # Hover state for primary controls
point accent      at oklch(76% 0.14 0)     derived  # Secondary harmony accent
point onAccent    at oklch(15% 0.015 0)    derived  # Foreground on accent fills
point link        at oklch(78% 0.13 205)   derived  # Inline links
point success     at oklch(78% 0.14 148)   derived  # Telemetry / success readout
point warning     at oklch(80% 0.14 75)    derived  # Mid-field heat & warnings
point danger      at oklch(74% 0.16 25)    derived  # High-field heat & danger
point portalRim   at oklch(96% 0.012 250)  derived  # High-contrast portal torus rim
point gridMajor   at oklch(34% 0.014 264)  derived  # 3D floor grid major lines
point gridMinor   at oklch(24% 0.014 264)  derived  # 3D floor grid minor lines
point stream      at oklch(74% 0.11 335)   derived  # Rim field streamlines

# ---- surfaces: lightness offsets from canvas ----------------------------
dL canvas surface1 = s1Step
dL canvas surface2 = s2Step
lock H canvas surface1 surface2 weight 0.3
lock C canvas surface1 surface2 weight 0.3

# ---- 3D grid lines derived from canvas ----------------------------------
dL canvas gridMajor = gridMajStep weight 0.5
dL canvas gridMinor = gridMinStep weight 0.5
lock H canvas gridMajor gridMinor weight 0.3
lock C canvas gridMajor gridMinor weight 0.2

# ---- reading family: tinted neutral text, muted & borders ---------------
lock H readingGray text textMuted border portalRim weight 0.3
lock C readingGray text textMuted border weight 0.3
L text      = textL   weight 0.2
L textMuted = mutedL  weight 0.2
L border    = borderL weight 0.2
L portalRim = rimL    weight 0.2
C portalRim = 0.012   weight 0.2
contrast text canvas       >= textFloor
contrast text surface1     >= 5.5
contrast text surface2     >= 4.5
contrast textMuted canvas  >= mutedFloor
contrast border canvas     >= borderFloor
contrast portalRim canvas  >= 7

# ---- brand hover & link -------------------------------------------------
dL brand brandHover = hoverStep weight 0.5
lock H brand brandHover weight 0.5
lock C brand brandHover weight 0.2

lock H brand link weight 0.5
C link = linkC weight 0.2
L link = linkL weight 0.2
contrast link canvas >= 4.5

# ---- colour-theory secondary accent & onAccent --------------------------
dH brand accent = accentDH weight 0.5
C accent = accentC weight 0.3
L accent = accentL weight 0.2
contrast accent canvas >= 4.5

lock H accent onAccent weight 0.2
C onAccent = 0.015 weight 0.3
L onAccent = onAccentL weight 0.2
contrast onAccent accent >= 4.5

# ---- semantic status tokens ---------------------------------------------
H success = 148 weight 0.5
C success = 0.14 weight 0.2
L success = statusL weight 0.2
contrast success canvas >= 4.5

H warning = 75 weight 0.5
C warning = 0.14 weight 0.2
L warning = statusL weight 0.2
contrast warning canvas >= 4.5

H danger = 25 weight 0.5
C danger = 0.16 weight 0.2
L danger = statusL weight 0.2
contrast danger canvas >= 4.5

# ---- 3D scene portal & field streamline contrast ------------------------
contrast portalA canvas >= 4.5
contrast portalB canvas >= 4.5
dH accent stream = -25 weight 0.3
C stream = 0.11 weight 0.2
L stream = streamL weight 0.2
contrast stream canvas >= 4.5

# ---- explicit sRGB gamut safety on all derived tokens -------------------
gamut surface1   <= 0 weight 30
gamut surface2   <= 0 weight 30
gamut text       <= 0 weight 30
gamut textMuted  <= 0 weight 30
gamut border     <= 0 weight 30
gamut brandHover <= 0 weight 30
gamut accent     <= 0 weight 30
gamut onAccent   <= 0 weight 30
gamut link       <= 0 weight 30
gamut success    <= 0 weight 30
gamut warning    <= 0 weight 30
gamut danger     <= 0 weight 30
gamut portalRim  <= 0 weight 30
gamut gridMajor  <= 0 weight 30
gamut gridMinor  <= 0 weight 30
gamut stream     <= 0 weight 30

# =========================================================================
# CANONICAL CORE THEMES (8 REQUIRED)
# =========================================================================

theme mainMenu {
  canvas  at #0b0e14
  brand   at oklch(76% 0.13 205)
  portalA at oklch(78% 0.14 215)
  portalB at oklch(78% 0.15 55)
}

theme newGame {
  canvas      at oklch(97% 0.010 250)
  brand       at oklch(48% 0.15 245)
  portalA     at oklch(48% 0.14 225)
  portalB     at oklch(52% 0.16 45)
  readingGray at oklch(24% 0.02 250)
  var s1Step      = -0.04
  var s2Step      = -0.08
  var hoverStep   = -0.06
  var accentDH    = 145
  var accentC     = 0.14
  var accentL     = 0.44
  var linkL       = 0.46
  var statusL     = 0.46
  var textL       = 0.22
  var mutedL      = 0.44
  var borderL     = 0.56
  var onAccentL   = 0.98
  var rimL        = 0.20
  var gridMajStep = -0.22
  var gridMinStep = -0.10
  var streamL     = 0.46
  surface1   at oklch(93% 0.010 250)
  surface2   at oklch(89% 0.010 250)
  text       at oklch(22% 0.02 250)
  textMuted  at oklch(44% 0.02 250)
  border     at oklch(56% 0.02 250)
  brandHover at oklch(42% 0.14 245)
  accent     at oklch(44% 0.14 30)
  onAccent   at oklch(98% 0.012 30)
  link       at oklch(46% 0.13 245)
  success    at oklch(46% 0.13 148)
  warning    at oklch(46% 0.13 75)
  danger     at oklch(46% 0.16 25)
  portalRim  at oklch(20% 0.015 250)
  gridMajor  at oklch(75% 0.015 250)
  gridMinor  at oklch(87% 0.012 250)
  stream     at oklch(46% 0.12 5)
}

theme hardcoreMode {
  canvas      at oklch(7% 0.002 266)
  brand       at oklch(88% 0.17 95)
  portalA     at oklch(84% 0.15 200)
  portalB     at oklch(82% 0.17 65)
  readingGray at oklch(99% 0.003 255)
  var s1Step      = 0.12
  var s2Step      = 0.20
  var hoverStep   = -0.06
  var accentDH    = 180
  var accentC     = 0.18
  var accentL     = 0.78
  var linkL       = 0.86
  var statusL     = 0.82
  var textL       = 0.99
  var mutedL      = 0.82
  var borderL     = 0.68
  var onAccentL   = 0.12
  var rimL        = 0.99
  var gridMajStep = 0.30
  var gridMinStep = 0.18
  var streamL     = 0.80
  surface1   at oklch(19% 0.002 266)
  surface2   at oklch(27% 0.002 266)
  text       at oklch(99% 0.003 255)
  textMuted  at oklch(82% 0.003 255)
  border     at oklch(68% 0.003 255)
  brandHover at oklch(82% 0.16 95)
  accent     at oklch(78% 0.18 275)
  onAccent   at oklch(12% 0.015 275)
  link       at oklch(86% 0.14 95)
  success    at oklch(82% 0.16 148)
  warning    at oklch(84% 0.15 75)
  danger     at oklch(76% 0.18 25)
  portalRim  at oklch(99% 0.003 255)
  gridMajor  at oklch(37% 0.002 266)
  gridMinor  at oklch(25% 0.002 266)
  stream     at oklch(80% 0.14 250)
}

theme synthwave {
  canvas      at oklch(13% 0.045 310)
  brand       at oklch(75% 0.19 342)
  portalA     at oklch(82% 0.14 195)
  portalB     at oklch(76% 0.19 342)
  readingGray at oklch(95% 0.025 300)
  var s1Step      = 0.05
  var s2Step      = 0.10
  var hoverStep   = 0.06
  var accentDH    = -150
  var accentC     = 0.14
  var accentL     = 0.80
  var streamL     = 0.78
  surface1   at oklch(18% 0.045 310)
  surface2   at oklch(23% 0.045 310)
  text       at oklch(95% 0.025 300)
  textMuted  at oklch(72% 0.025 300)
  border     at oklch(54% 0.025 300)
  brandHover at oklch(81% 0.15 342)
  accent     at oklch(80% 0.14 192)
  onAccent   at oklch(15% 0.02 192)
  link       at oklch(78% 0.14 342)
  success    at oklch(80% 0.16 148)
  warning    at oklch(82% 0.15 75)
  danger     at oklch(75% 0.17 25)
  portalRim  at oklch(96% 0.02 300)
  gridMajor  at oklch(31% 0.05 310)
  gridMinor  at oklch(21% 0.045 310)
  stream     at oklch(78% 0.13 167)
}

theme hydroZone {
  canvas      at oklch(20% 0.055 235)
  brand       at oklch(82% 0.135 198)
  portalA     at oklch(82% 0.135 198)
  portalB     at oklch(80% 0.15 48)
  readingGray at oklch(94% 0.022 232)
  var s1Step      = 0.04
  var s2Step      = 0.08
  var hoverStep   = 0.05
  var accentDH    = 180
  var accentC     = 0.14
  var accentL     = 0.78
  surface1   at oklch(24% 0.055 235)
  surface2   at oklch(28% 0.055 235)
  text       at oklch(94% 0.022 232)
  textMuted  at oklch(74% 0.022 232)
  border     at oklch(56% 0.022 232)
  brandHover at oklch(87% 0.11 198)
  accent     at oklch(78% 0.14 18)
  onAccent   at oklch(16% 0.02 18)
  link       at oklch(80% 0.13 198)
  success    at oklch(80% 0.14 148)
  warning    at oklch(82% 0.13 75)
  danger     at oklch(76% 0.16 25)
  portalRim  at oklch(96% 0.015 232)
  gridMajor  at oklch(38% 0.05 235)
  gridMinor  at oklch(28% 0.05 235)
  stream     at oklch(76% 0.12 353)
}

theme jungleBiome {
  canvas      at oklch(18% 0.048 155)
  brand       at oklch(82% 0.16 142)
  portalA     at oklch(82% 0.15 152)
  portalB     at oklch(80% 0.15 60)
  readingGray at oklch(94% 0.02 152)
  var s1Step      = 0.04
  var s2Step      = 0.08
  var hoverStep   = 0.05
  var accentDH    = -170
  var accentC     = 0.14
  var accentL     = 0.78
  surface1   at oklch(22% 0.048 155)
  surface2   at oklch(26% 0.048 155)
  text       at oklch(94% 0.02 152)
  textMuted  at oklch(74% 0.02 152)
  border     at oklch(55% 0.02 152)
  brandHover at oklch(87% 0.13 142)
  accent     at oklch(78% 0.14 332)
  onAccent   at oklch(16% 0.02 332)
  link       at oklch(80% 0.14 142)
  success    at oklch(80% 0.15 148)
  warning    at oklch(82% 0.14 75)
  danger     at oklch(76% 0.16 25)
  portalRim  at oklch(96% 0.015 152)
  gridMajor  at oklch(36% 0.045 155)
  gridMinor  at oklch(26% 0.045 155)
  stream     at oklch(78% 0.12 307)
}

theme questLog {
  canvas      at oklch(94% 0.026 78)
  brand       at oklch(46% 0.145 36)
  portalA     at oklch(46% 0.13 225)
  portalB     at oklch(48% 0.15 36)
  readingGray at oklch(25% 0.026 62)
  var s1Step      = -0.04
  var s2Step      = -0.08
  var hoverStep   = -0.06
  var accentDH    = 180
  var accentC     = 0.13
  var accentL     = 0.42
  var linkL       = 0.44
  var statusL     = 0.45
  var textL       = 0.22
  var mutedL      = 0.43
  var borderL     = 0.54
  var onAccentL   = 0.98
  var rimL        = 0.20
  var gridMajStep = -0.22
  var gridMinStep = -0.10
  var streamL     = 0.44
  surface1   at oklch(90% 0.026 78)
  surface2   at oklch(86% 0.026 78)
  text       at oklch(22% 0.026 62)
  textMuted  at oklch(43% 0.026 62)
  border     at oklch(54% 0.026 62)
  brandHover at oklch(40% 0.13 36)
  accent     at oklch(42% 0.13 216)
  onAccent   at oklch(98% 0.015 216)
  link       at oklch(44% 0.13 36)
  success    at oklch(45% 0.13 148)
  warning    at oklch(45% 0.13 75)
  danger     at oklch(45% 0.16 25)
  portalRim  at oklch(20% 0.02 62)
  gridMajor  at oklch(72% 0.025 78)
  gridMinor  at oklch(84% 0.025 78)
  stream     at oklch(44% 0.12 191)
}

theme powerUp {
  canvas      at oklch(95% 0.026 155)
  brand       at oklch(48% 0.18 352)
  portalA     at oklch(46% 0.13 185)
  portalB     at oklch(48% 0.18 352)
  readingGray at oklch(24% 0.024 158)
  var s1Step      = -0.04
  var s2Step      = -0.08
  var hoverStep   = -0.06
  var accentDH    = -175
  var accentC     = 0.13
  var accentL     = 0.44
  var linkL       = 0.46
  var statusL     = 0.45
  var textL       = 0.22
  var mutedL      = 0.43
  var borderL     = 0.54
  var onAccentL   = 0.98
  var rimL        = 0.20
  var gridMajStep = -0.22
  var gridMinStep = -0.10
  var streamL     = 0.44
  surface1   at oklch(91% 0.026 155)
  surface2   at oklch(87% 0.026 155)
  text       at oklch(22% 0.024 158)
  textMuted  at oklch(43% 0.024 158)
  border     at oklch(54% 0.024 158)
  brandHover at oklch(42% 0.16 352)
  accent     at oklch(44% 0.13 177)
  onAccent   at oklch(98% 0.015 177)
  link       at oklch(46% 0.15 352)
  success    at oklch(45% 0.13 148)
  warning    at oklch(45% 0.13 75)
  danger     at oklch(45% 0.16 25)
  portalRim  at oklch(20% 0.02 158)
  gridMajor  at oklch(73% 0.025 155)
  gridMinor  at oklch(85% 0.025 155)
  stream     at oklch(44% 0.12 152)
}

solver gauss-newton iterations 200 tolerance 1e-6`,

  preview: {
    html: `<div class="panel">
  <h3>Gravitic Portals</h3>
  <p>Primary HUD copy with <span class="muted">secondary caption</span> and <a href="#">docs link</a>.</p>
  <div class="row">
    <span class="chip a">Portal A</span>
    <span class="chip b">Portal B</span>
    <span class="chip accent">Accent</span>
  </div>
  <pre class="stats">fps 60  t=12.4s  |g_eff| 9.81 m/s²</pre>
</div>`,
    css: `body { margin: 0; padding: 16px; font: 13px/1.5 system-ui, sans-serif; background: var(--color-canvas); color: var(--color-text); }
.panel { background: var(--color-surface-1); border: 1px solid var(--color-border); border-radius: 8px; padding: 12px; }
h3 { margin: 0 0 6px; color: var(--color-brand); text-transform: uppercase; letter-spacing: .06em; font-size: 12px; }
.muted { color: var(--color-text-muted); }
a { color: var(--color-link); }
.row { display: flex; gap: 8px; margin: 10px 0; }
.chip { padding: 3px 8px; border-radius: 4px; font-weight: 600; font-size: 12px; background: var(--color-surface-2); }
.chip.a { color: var(--color-portal-a); }
.chip.b { color: var(--color-portal-b); }
.chip.accent { background: var(--color-accent); color: var(--color-on-accent); }
.stats { margin: 0; font-family: ui-monospace, monospace; color: var(--color-success); }`,
  },
};
