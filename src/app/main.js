import * as THREE from 'three';
import * as V from '../core/vec3.js';
import { PRESETS } from '../core/presets.js';
import { createWorldFromLevel } from '../core/level.js';
import { normalFromYawPitch, defaultUp } from '../core/portal.js';
import { createEmitter, EMITTER_MODES } from '../core/sim/emitter.js';
import { createExperimentConfig } from '../../../../js/experiment-config.js';
import { solveReferencePairs } from '../core/field/reference.js';
import { decodeTable } from '../core/field/table.js';
import { PortalMeshes } from '../render/portalMesh.js';
import { FieldViz } from '../render/fieldViz.js';
import { ParticlesView } from '../render/particlesView.js';
import { createOrbitControls } from './controls.js';
import { createHud } from './hud.js';
import {
  themeSync,
  themes,
  getScenePalette,
  getCurrentThemeId,
  onPaletteChange,
} from './themeController.js';

const initialPalette = getScenePalette();

const stageEl = document.getElementById('stage') || document.body;
const canvasEl = document.getElementById('viewport-canvas');
const renderer = new THREE.WebGLRenderer({
  canvas: canvasEl || undefined,
  antialias: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
if (!canvasEl) {
  renderer.domElement.className = 'exp-canvas';
  stageEl.appendChild(renderer.domElement);
}

const initWidth = Math.max(1, stageEl.clientWidth || window.innerWidth);
const initHeight = Math.max(1, stageEl.clientHeight || window.innerHeight);
renderer.setSize(initWidth, initHeight, false);

const scene = new THREE.Scene();
scene.background = new THREE.Color().setRGB(...initialPalette.canvas.lin);
const camera = new THREE.PerspectiveCamera(55, initWidth / initHeight, 0.05, 500);
camera.position.set(6, 4, 8);
const controls = createOrbitControls(camera, renderer.domElement);

function resetCamera() {
  camera.position.set(6, 4, 8);
  controls.target.set(0, 1.25, 0);
  controls.update();
  expConfig?.notifyChange();
  window.ExperimentUI?.toast('Camera reset');
}

function buildGrid(palette) {
  const major = new THREE.Color().setRGB(...palette.gridMajor.lin);
  const minor = new THREE.Color().setRGB(...palette.gridMinor.lin);
  const g = new THREE.GridHelper(20, 20, major, minor);
  g.position.y = -0.001;
  return g;
}

let grid = buildGrid(initialPalette);
scene.add(grid, new THREE.AxesHelper(0.5));

const portalMeshes = new PortalMeshes(scene, initialPalette);
const fieldViz = new FieldViz(scene, initialPalette);
const particlesView = new ParticlesView(scene, initialPalette);

const presetNames = Object.keys(PRESETS);

const CONFIG_SCHEMA = {
  preset: { type: 'enum', options: presetNames, default: 'floor-ceiling', structural: true },
  source: { type: 'enum', options: ['runtime', 'reference'], default: 'runtime' },
  disks: { type: 'bool', default: true },
  gap: { type: 'bool', default: true },
  arrows: { type: 'bool', default: true },
  slice: { type: 'bool', default: true },
  sliceMode: { type: 'enum', options: ['geff', 'ecf', 'phi'], default: 'geff' },
  sliceOffset: { type: 'float', min: -3, max: 3, precision: 2, default: 0 },
  streams: { type: 'bool', default: true },
  emitter: { type: 'enum', options: ['', ...EMITTER_MODES], default: '' },
  paused: { type: 'bool', default: false },
  camera: {
    type: 'json',
    category: 'camera',
    default: { pos: [6, 4, 8], target: [0, 1.25, 0] },
  },
};

const CONFIG_PRESETS = Object.fromEntries(
  presetNames.map((name) => [
    name,
    {
      label: name,
      params: { preset: name },
    },
  ])
);

let expConfig = null;

const app = {
  presetName: 'floor-ceiling',
  world: null,
  emitter: null,
  paused: false,
  fieldSource: 'runtime',
  table: null,
  reference: null,
  referenceVersion: -1,
  vizVersion: -1,
  vizDirty: true,
  viz: {
    arrows: true,
    slice: true,
    sliceMode: 'geff',
    sliceOffset: 0,
    streams: true,
  },
  terms: { disks: true, gap: true },
};

function defaultEmitterModeFor(presetName) {
  return PRESETS[presetName]?.emitter?.mode || 'fountain';
}

function getConfigState() {
  const mode = app.emitter?.mode || defaultEmitterModeFor(app.presetName);
  const emitterOverride = mode === defaultEmitterModeFor(app.presetName) ? '' : mode;
  return {
    preset: app.presetName,
    source: app.fieldSource,
    disks: app.terms.disks,
    gap: app.terms.gap,
    arrows: app.viz.arrows,
    slice: app.viz.slice,
    sliceMode: app.viz.sliceMode,
    sliceOffset: app.viz.sliceOffset,
    streams: app.viz.streams,
    emitter: emitterOverride,
    paused: app.paused,
    camera: {
      pos: [
        Math.round(camera.position.x * 100) / 100,
        Math.round(camera.position.y * 100) / 100,
        Math.round(camera.position.z * 100) / 100,
      ],
      target: [
        Math.round(controls.target.x * 100) / 100,
        Math.round(controls.target.y * 100) / 100,
        Math.round(controls.target.z * 100) / 100,
      ],
    },
  };
}

function applyConfigState(next, { structural } = {}) {
  app.fieldSource = next.source;
  app.paused = next.paused;
  app.terms.disks = next.disks;
  app.terms.gap = next.gap;
  app.viz.arrows = next.arrows;
  app.viz.slice = next.slice;
  app.viz.sliceMode = next.sliceMode;
  app.viz.sliceOffset = next.sliceOffset;
  app.viz.streams = next.streams;

  if (!app.world || structural || next.preset !== app.presetName) {
    loadPreset(next.preset);
  } else {
    app.world.fieldSystem.setTerms(app.terms);
  }

  const targetMode = next.emitter || defaultEmitterModeFor(app.presetName);
  if (app.emitter && app.emitter.mode !== targetMode) {
    app.emitter.setMode(targetMode);
    hud.setEmitter(app.emitter);
  }

  if (next.camera && typeof next.camera === 'object') {
    if (
      Array.isArray(next.camera.pos) &&
      next.camera.pos.length === 3 &&
      next.camera.pos.every(Number.isFinite)
    ) {
      camera.position.set(next.camera.pos[0], next.camera.pos[1], next.camera.pos[2]);
    }
    if (
      Array.isArray(next.camera.target) &&
      next.camera.target.length === 3 &&
      next.camera.target.every(Number.isFinite)
    ) {
      controls.target.set(next.camera.target[0], next.camera.target[1], next.camera.target[2]);
    }
    controls.update();
  }

  hud.syncControls(app);
  app.vizDirty = true;
}

function loadPreset(name) {
  app.presetName = name;
  const level = structuredClone(PRESETS[name]);
  const { world, emitter } = createWorldFromLevel(level, { terms: app.terms, table: app.table });
  app.world = world;
  app.emitter = emitter ?? createEmitter({ mode: 'fountain' });
  app.referenceVersion = -1;
  app.vizDirty = true;
  hud.setPortals(world.fieldSystem.portals);
  hud.setEmitter(app.emitter);
}

function currentSampler() {
  const fs = app.world.fieldSystem;
  const bg = fs.background;
  if (app.fieldSource === 'reference' && fs.pairs.length > 0) {
    if (app.referenceVersion !== fs.version) {
      app.reference = solveReferencePairs(fs.pairs, bg, { rings: 10, sectors: 16 });
      app.referenceVersion = fs.version;
    }
    const ref = app.reference;
    return {
      field: (x) => ref.field(x),
      potential: (x) => bg.potential(x) + ref.potential(x),
      geff: (x) => V.add(bg.accel(x), ref.field(x)),
    };
  }
  return {
    field: (x) => fs.field(x),
    potential: (x) => fs.totalPotential(x),
    geff: (x) => fs.geff(x),
  };
}

function togglePause() {
  app.paused = !app.paused;
  hud.setPaused(app.paused);
  expConfig?.notifyChange();
}

function resetDefaults() {
  const prevPreset = app.presetName;
  expConfig?.resetDefaults({ push: true });
  if (prevPreset === 'floor-ceiling') {
    loadPreset('floor-ceiling');
    hud.syncControls(app);
  }
}

const uiRoot = document.getElementById('app') || document.body;
const hud = createHud(uiRoot, app, {
  presets: PRESETS,
  themes,
  themeId: getCurrentThemeId(),
  onTheme: (id) => themeSync.select(id),
  onPreset: (name) => {
    expConfig?.applyPreset(name, { push: true });
  },
  onFieldSource: (s) => {
    app.fieldSource = s;
    app.vizDirty = true;
    expConfig?.notifyChange();
  },
  onTerms: (t) => {
    Object.assign(app.terms, t);
    app.world?.fieldSystem.setTerms(t);
    expConfig?.notifyChange();
  },
  onViz: (v) => {
    Object.assign(app.viz, v);
    app.vizDirty = true;
    expConfig?.notifyChange();
  },
  onPortalEdit: (id, e) => {
    const normal = normalFromYawPitch(e.yaw, e.pitch);
    app.world?.fieldSystem.updatePortal(id, {
      center: e.center,
      normal,
      up: defaultUp(normal),
      radius: e.radius,
    });
  },
  onEmitterMode: (m) => {
    app.emitter?.setMode(m);
    hud.setEmitter(app.emitter);
    expConfig?.notifyChange();
  },
  onBurst: () => app.world && app.emitter?.burst(app.world, 100),
  onClear: () => app.world?.clearParticles(),
  onTogglePause: togglePause,
  onResetCamera: resetCamera,
  onResetDefaults: resetDefaults,
});

onPaletteChange((palette, entry) => {
  scene.background.setRGB(...palette.canvas.lin);
  scene.remove(grid);
  grid.geometry.dispose();
  if (Array.isArray(grid.material)) grid.material.forEach((m) => m.dispose());
  else grid.material.dispose();
  grid = buildGrid(palette);
  scene.add(grid);

  portalMeshes.setPalette(palette);
  fieldViz.setPalette(palette);
  particlesView.setPalette(palette);
  app.vizDirty = true;
  hud.setTheme(entry.id);
});

controls.addEventListener('end', () => expConfig?.notifyChange());

expConfig = createExperimentConfig({
  slug: 'gravitic-portals',
  version: 1,
  schema: CONFIG_SCHEMA,
  presets: CONFIG_PRESETS,
  getState: getConfigState,
  applyState: applyConfigState,
  isRunning: () => !app.paused,
  onVisibilityPause: () => {
    app.paused = true;
    hud.setPaused(true);
  },
  onVisibilityResume: () => {
    app.paused = false;
    hud.setPaused(false);
    last = performance.now();
  },
  onLaunchFlags: ({ autoplay, warmup }) => {
    if (warmup > 0 && app.world) {
      const steps = Math.min(warmup, 2000);
      for (let i = 0; i < steps; i++) {
        app.emitter?.step(app.world);
        app.world.step();
      }
    }
    if (autoplay === true) {
      app.paused = false;
      hud.setPaused(false);
    } else if (autoplay === false) {
      app.paused = true;
      hud.setPaused(true);
    }
  },
});

// Batch-generated field table (npm run tabulate). Without it, pairs are solved directly.
// Lazy-load after first user interaction so initial page load stays fast and lightweight.
let fieldTableRequested = false;
function loadFieldTable() {
  if (fieldTableRequested) return;
  fieldTableRequested = true;
  fetch('./assets/field-table.bin')
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .then((buf) => {
      if (!buf) return;
      app.table = decodeTable(buf);
      app.world.fieldSystem.setTable(app.table);
    })
    .catch((e) => console.warn('field table unavailable, using direct solves', e));
}

for (const evt of ['pointerdown', 'keydown', 'wheel', 'change']) {
  window.addEventListener(evt, loadFieldTable, { once: true, passive: true });
}

document.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.metaKey || e.ctrlKey || e.altKey) return;
  const tag = e.target?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
  e.preventDefault();
  togglePause();
});

function resizeStage() {
  const w = Math.max(1, stageEl.clientWidth || window.innerWidth);
  const h = Math.max(1, stageEl.clientHeight || window.innerHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
}

if (typeof ResizeObserver === 'function' && stageEl !== document.body) {
  const ro = new ResizeObserver(resizeStage);
  ro.observe(stageEl);
}
window.addEventListener('resize', resizeStage);

let last = performance.now();
let acc = 0;
let frameNo = 0;
let fps = 60;

function frame(now) {
  requestAnimationFrame(frame);
  const world = app.world;
  if (!world) return;
  const dtF = Math.min(0.1, (now - last) / 1000);
  last = now;
  fps = fps * 0.95 + (dtF > 0 ? 1 / dtF : 60) * 0.05;

  if (!app.paused) {
    acc += dtF;
    let n = 0;
    while (acc >= world.dt && n < 12) {
      app.emitter?.step(world);
      world.step();
      acc -= world.dt;
      n++;
    }
    if (n === 12) acc = 0;
  }

  const version = world.fieldSystem.version;
  if (app.vizDirty || version !== app.vizVersion) {
    fieldViz.rebuild(currentSampler(), world.fieldSystem, app.viz);
    portalMeshes.sync(world.fieldSystem.portals);
    app.vizVersion = version;
    app.vizDirty = false;
  }

  particlesView.update(world, app.paused ? 1 : acc / world.dt);

  if (frameNo++ % 30 === 0) {
    let maxGain = -Infinity,
      crossings = 0;
    const sample = world.particles.slice(0, 60);
    for (const p of sample) {
      maxGain = Math.max(maxGain, world.energy(p) - p.e0);
      crossings += p.crossings;
    }
    const fs = world.fieldSystem;
    const pair = fs.pairs[0];
    let center = '';
    if (pair) {
      const mid = V.lerp(pair.a.center, pair.b.center, 0.5);
      const inf = fs.model.info[0];
      const src = inf
        ? `field: ${inf.source}  d=${inf.params.d.toFixed(2)} θ=${(inf.params.theta * 57.3).toFixed(0)}°`
        : 'field: off';
      center = `|g_eff| @ pair midpoint: ${V.length(fs.geff(mid)).toFixed(3)} m/s²\nΔΦ: ${pair.dPhi.toFixed(2)}  λ: ${pair.lambda.toFixed(2)}\n${src}`;
    }
    hud.setStats(
      `fps ${fps.toFixed(0)}  t=${world.time.toFixed(1)}s\n` +
        `particles ${world.particles.length}  crossings ${crossings}\n` +
        `max ΔE (sample) ${sample.length ? maxGain.toFixed(4) : '—'}\n${center}`
    );
    hud.setTelemetry(
      `${fps.toFixed(0)} fps · ${world.particles.length} pts · ${crossings} xings`
    );
  }

  controls.update();
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
