#!/usr/bin/env node
/**
 * Gravitic Portals — Headless Node.js CLI
 *
 * Subcommands:
 *   run      --config <file.json | url> [--preset <name>] [--steps N] [--seed S] [--out dir]
 *   sweep    [--steps N] [--out dir]
 *   discover [--steps N] [--out dir]
 *   verify   [--recipes <path>] [--steps N]
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as V from '../src/core/vec3.js';
import { PRESETS } from '../src/core/presets.js';
import { createWorldFromLevel } from '../src/core/level.js';
import { decodeTable } from '../src/core/field/table.js';
import { solveReferencePairs } from '../src/core/field/reference.js';
import { createEmitter } from '../src/core/sim/emitter.js';
import {
  RECIPES_SCHEMA_URI,
  buildConfigEnvelope,
  buildShareUrl,
  loadConfigInput,
  loadRecipesFile,
} from '../../../scripts/lib/experiment-cli-kit.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EXP_ROOT = path.resolve(__dirname, '..');
const TABLE_PATH = path.join(EXP_ROOT, 'assets', 'field-table.bin');
const SLUG = 'gravitic-portals';

const DEFAULTS = {
  preset: 'floor-ceiling',
  source: 'runtime',
  disks: true,
  gap: true,
  arrows: true,
  slice: true,
  sliceMode: 'geff',
  sliceOffset: 0,
  streams: true,
  emitter: '',
  paused: false,
};

let cachedTable = undefined;
function getFieldTable() {
  if (cachedTable !== undefined) return cachedTable;
  if (existsSync(TABLE_PATH)) {
    cachedTable = decodeTable(readFileSync(TABLE_PATH));
  } else {
    cachedTable = null;
  }
  return cachedTable;
}

function parseArgs(argv) {
  const cmd = argv[0] && !argv[0].startsWith('-') ? argv[0] : 'help';
  const flags = {};
  for (let i = cmd === 'help' ? 0 : 1; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i++;
      }
    }
  }
  return { cmd, flags };
}

function toBool(v, fallback) {
  if (v === undefined || v === null) return fallback;
  if (typeof v === 'boolean') return v;
  if (v === '1' || v === 'true') return true;
  if (v === '0' || v === 'false') return false;
  return fallback;
}

function resolveParams(flags) {
  let base = { ...DEFAULTS };
  let launchFlags = {};
  if (flags.config) {
    const loaded = loadConfigInput(flags.config);
    if (loaded.preset) base.preset = loaded.preset;
    Object.assign(base, loaded.params);
    launchFlags = loaded.launchFlags || {};
  }
  if (flags.preset) base.preset = String(flags.preset);
  if (flags.source) base.source = String(flags.source);
  if (flags.disks !== undefined) base.disks = toBool(flags.disks, true);
  if (flags.gap !== undefined) base.gap = toBool(flags.gap, true);
  if (flags.sliceMode) base.sliceMode = String(flags.sliceMode);
  if (flags.sliceOffset !== undefined) base.sliceOffset = Number(flags.sliceOffset);
  if (flags.emitter !== undefined) base.emitter = String(flags.emitter);
  if (flags.arrows !== undefined) base.arrows = toBool(flags.arrows, true);
  if (flags.slice !== undefined) base.slice = toBool(flags.slice, true);
  if (flags.streams !== undefined) base.streams = toBool(flags.streams, true);
  if (!PRESETS[base.preset]) {
    throw new Error(`Unknown preset "${base.preset}". Available: ${Object.keys(PRESETS).join(', ')}`);
  }
  return { params: base, launchFlags };
}

function diffFromDefaults(params) {
  const diff = {};
  for (const [k, defVal] of Object.entries(DEFAULTS)) {
    if (params[k] !== undefined && params[k] !== defVal) {
      diff[k] = params[k];
    }
  }
  return diff;
}

function sampleRimPeakEcf(fs, sampler) {
  let maxEcf = 0;
  const nSamples = 16;
  for (const portal of fs.portals) {
    const r = portal.radius * 0.94;
    const u = portal.right || { x: 1, y: 0, z: 0 };
    const v = portal.up || { x: 0, y: 0, z: 1 };
    const offset = V.scale(portal.normal, 0.08 * portal.radius);
    for (let i = 0; i < nSamples; i++) {
      const ang = (2 * Math.PI * i) / nSamples;
      const p = V.add(
        V.add(portal.center, offset),
        V.add(V.scale(u, r * Math.cos(ang)), V.scale(v, r * Math.sin(ang)))
      );
      const mag = V.length(sampler.field(p));
      if (Number.isFinite(mag) && mag > maxEcf) maxEcf = mag;
    }
  }
  return maxEcf;
}

export function simulateConfig(params, { steps = 360, seed = null, burst = 100, recordSeries = false } = {}) {
  const level = structuredClone(PRESETS[params.preset]);
  if (seed !== null && level.emitter) {
    level.emitter.seed = Number(seed);
  }
  const table = getFieldTable();
  const terms = { disks: Boolean(params.disks), gap: Boolean(params.gap) };
  const { world, emitter: baseEmitter } = createWorldFromLevel(level, { terms, table });
  let emitter = baseEmitter ?? createEmitter({ mode: 'fountain', seed: seed ?? 1 });
  if (params.emitter && params.emitter !== '' && emitter.mode !== params.emitter) {
    emitter.setMode(params.emitter);
  }

  const fs = world.fieldSystem;
  const pair = fs.pairs[0];
  const midpoint = pair
    ? V.lerp(pair.a.center, pair.b.center, 0.5)
    : { x: 0, y: 1.25, z: 0 };

  let sampler = {
    field: (x) => fs.field(x),
    geff: (x) => fs.geff(x),
    potential: (x) => fs.totalPotential(x),
  };

  if (params.source === 'reference' && fs.pairs.length > 0) {
    const ref = solveReferencePairs(fs.pairs, fs.background, { rings: 10, sectors: 16 });
    sampler = {
      field: (x) => ref.field(x),
      geff: (x) => V.add(fs.background.accel(x), ref.field(x)),
      potential: (x) => fs.background.potential(x) + ref.potential(x),
    };
  }

  const midpointGeff = V.length(sampler.geff(midpoint));
  const midpointEcf = V.length(sampler.field(midpoint));
  const rimPeakEcf = sampleRimPeakEcf(fs, sampler);
  const dPhi = pair ? Number(Math.abs(pair.dPhi).toFixed(4)) : 0;
  const lambda = pair ? Number((pair.b.radius / pair.a.radius).toFixed(4)) : 1;
  const solverSource =
    params.source === 'reference'
      ? 'reference'
      : fs.model?.info?.[0]?.source ?? (terms.disks ? 'solve' : 'off');

  if (burst > 0) {
    emitter.burst(world, burst);
  }

  const series = [];
  let maxAbsDE = 0;
  for (let s = 0; s < steps; s++) {
    emitter.step(world);
    world.step();
    if (recordSeries && (s % 20 === 0 || s === steps - 1)) {
      let stepCrossings = 0;
      let stepMaxDE = 0;
      for (const p of world.particles) {
        stepCrossings += p.crossings;
        const dE = Math.abs(world.energy(p) - p.e0);
        if (dE > stepMaxDE) stepMaxDE = dE;
      }
      series.push({
        step: world.stepCount,
        t: Number(world.time.toFixed(4)),
        particles: world.particles.length,
        crossings: stepCrossings,
        maxAbsDE: Number(stepMaxDE.toExponential(4)),
      });
    }
  }

  let totalCrossings = 0;
  let speedSum = 0;
  let crossedParticles = 0;
  for (const p of world.particles) {
    totalCrossings += p.crossings;
    if (p.crossings > 0) crossedParticles++;
    speedSum += V.length(p.vel);
    const dE = Math.abs(world.energy(p) - p.e0);
    if (dE > maxAbsDE) maxAbsDE = dE;
  }

  const meanSpeed = world.particles.length > 0 ? speedSum / world.particles.length : 0;
  const diff = diffFromDefaults(params);
  const envelope = buildConfigEnvelope({
    experiment: SLUG,
    version: 1,
    preset: params.preset !== DEFAULTS.preset ? params.preset : undefined,
    params: diff,
  });
  const url = buildShareUrl({
    baseHref: '../../index.html',
    params: diff,
    autoplay: true,
    warmup: steps,
  });

  return {
    experiment: SLUG,
    params: diff,
    resolvedParams: params,
    envelope,
    url,
    metrics: {
      midpointGeff: Number(midpointGeff.toFixed(4)),
      midpointEcf: Number(midpointEcf.toFixed(4)),
      rimPeakEcf: Number(rimPeakEcf.toFixed(4)),
      dPhi,
      lambda,
      solverSource,
      activeParticles: world.particles.length,
      crossings: totalCrossings,
      crossedFraction: Number(
        (world.particles.length > 0 ? crossedParticles / world.particles.length : 0).toFixed(4)
      ),
      maxAbsDE: Number(maxAbsDE.toFixed(6)),
      meanSpeed: Number(meanSpeed.toFixed(4)),
      simTimeSec: Number(world.time.toFixed(4)),
    },
    series,
  };
}

function runSweepConfigs(steps = 360) {
  const candidates = [
    { label: 'floor-ceiling-full', preset: 'floor-ceiling', disks: true, gap: true, sliceMode: 'geff' },
    { label: 'floor-ceiling-pure-laplace', preset: 'floor-ceiling', disks: true, gap: false, sliceMode: 'geff' },
    { label: 'floor-ceiling-naive-no-cf', preset: 'floor-ceiling', disks: false, gap: false, sliceMode: 'geff' },
    { label: 'floor-ceiling-reference-ecf', preset: 'floor-ceiling', source: 'reference', disks: true, gap: false, sliceMode: 'ecf' },
    { label: 'wall-wall-equipotential', preset: 'wall-wall', disks: true, gap: true, sliceMode: 'geff' },
    { label: 'tilt-45-asymmetric', preset: 'tilt-45', disks: true, gap: true, sliceMode: 'phi' },
    { label: 'unequal-radii-scaling', preset: 'unequal-radii', disks: true, gap: true, sliceMode: 'geff' },
    { label: 'rain-rim-slingshot', preset: 'rain', disks: true, gap: true, sliceMode: 'ecf', arrows: false },
    { label: 'floor-ceiling-jet', preset: 'floor-ceiling', disks: true, gap: true, emitter: 'jet', sliceMode: 'geff' },
    { label: 'floor-ceiling-shell', preset: 'floor-ceiling', disks: true, gap: true, emitter: 'shell', sliceMode: 'geff' },
  ];

  return candidates.map((c) => {
    const merged = { ...DEFAULTS, ...c };
    delete merged.label;
    const res = simulateConfig(merged, { steps, seed: 42, burst: 100 });
    return { label: c.label, ...res };
  });
}

function cmdRun(flags) {
  const { params, launchFlags } = resolveParams(flags);
  const steps = Number(flags.steps ?? launchFlags.warmup ?? 360);
  const seed = flags.seed !== undefined ? Number(flags.seed) : launchFlags.seed ?? 42;
  const result = simulateConfig(params, { steps, seed, burst: 100, recordSeries: true });

  if (flags.out) {
    const outDir = path.resolve(flags.out);
    mkdirSync(outDir, { recursive: true });
    const summary = { ...result };
    delete summary.series;
    writeFileSync(path.join(outDir, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
    writeFileSync(
      path.join(outDir, 'timeseries.jsonl'),
      result.series.map((r) => JSON.stringify(r)).join('\n') + '\n'
    );
    console.log(`[run] wrote ${outDir}/summary.json and timeseries.jsonl`);
  }
  console.log(JSON.stringify({ ...result, series: undefined }, null, 2));
}

function cmdSweep(flags) {
  const steps = Number(flags.steps ?? 360);
  const rows = runSweepConfigs(steps);
  if (flags.out) {
    const outDir = path.resolve(flags.out);
    mkdirSync(outDir, { recursive: true });
    writeFileSync(
      path.join(outDir, 'results.jsonl'),
      rows.map((r) => JSON.stringify({ label: r.label, params: r.params, metrics: r.metrics, url: r.url })).join('\n') + '\n'
    );
    const header = 'label,preset,disks,gap,source,midpointGeff,midpointEcf,rimPeakEcf,dPhi,lambda,crossings,maxAbsDE,meanSpeed';
    const csv = [
      header,
      ...rows.map((r) =>
        [
          r.label,
          r.resolvedParams.preset,
          r.resolvedParams.disks,
          r.resolvedParams.gap,
          r.resolvedParams.source,
          r.metrics.midpointGeff,
          r.metrics.midpointEcf,
          r.metrics.rimPeakEcf,
          r.metrics.dPhi,
          r.metrics.lambda,
          r.metrics.crossings,
          r.metrics.maxAbsDE,
          r.metrics.meanSpeed,
        ].join(',')
      ),
    ].join('\n');
    writeFileSync(path.join(outDir, 'results.csv'), csv + '\n');
    console.log(`[sweep] wrote ${rows.length} rows to ${outDir}`);
  }
  console.table(
    rows.map((r) => ({
      label: r.label,
      g_mid: r.metrics.midpointGeff,
      ecf_mid: r.metrics.midpointEcf,
      rim_ecf: r.metrics.rimPeakEcf,
      dPhi: r.metrics.dPhi,
      lambda: r.metrics.lambda,
      xings: r.metrics.crossings,
      maxDE: r.metrics.maxAbsDE,
      src: r.metrics.solverSource,
    }))
  );
}

function cmdDiscover(flags) {
  const steps = Number(flags.steps ?? 360);
  const rows = runSweepConfigs(steps);
  const scored = rows.map((r) => {
    const m = r.metrics;
    const score =
      (m.midpointGeff < 0.5 ? 2.0 : 0) +
      Math.min(3.0, m.rimPeakEcf / 10) +
      (m.dPhi === 0 ? 1.5 : Math.min(2.0, m.dPhi / 15)) +
      (m.lambda !== 1 ? 1.5 : 0) +
      (m.maxAbsDE > 1.0 ? 2.5 : 0.5);
    return { ...r, score: Number(score.toFixed(3)) };
  });
  scored.sort((a, b) => b.score - a.score);

  const catalog = {
    $schema: RECIPES_SCHEMA_URI,
    experiment: SLUG,
    recipes: scored.slice(0, 6).map((r, i) => ({
      id: `R${i + 1}-${r.label}`,
      phenomenonId: `P${i + 1}`,
      title: r.label,
      regime: r.metrics.dPhi === 0 ? 'equipotential-null' : r.metrics.midpointGeff < 0.5 ? 'calm-chamber' : 'boundary-field',
      envelope: r.envelope,
      launchFlags: { autoplay: true, warmup: steps },
      url: r.url,
      metrics: r.metrics,
      summary: `Discovered candidate ${r.label} (|g_eff|=${r.metrics.midpointGeff}, rim |E_CF|=${r.metrics.rimPeakEcf}, ΔΦ=${r.metrics.dPhi}).`,
    })),
  };

  if (flags.out) {
    const outDir = path.resolve(flags.out);
    mkdirSync(outDir, { recursive: true });
    writeFileSync(path.join(outDir, 'recipes.json'), JSON.stringify(catalog, null, 2) + '\n');
    console.log(`[discover] wrote ${catalog.recipes.length} candidate recipes to ${outDir}/recipes.json`);
  } else {
    console.log(JSON.stringify(catalog, null, 2));
  }
}

function cmdVerify(flags) {
  const steps = Number(flags.steps ?? 300);
  let failures = 0;
  const check = (name, ok, detail) => {
    console.log(`[verify] ${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
    if (!ok) failures++;
  };

  // 1. Determinism
  const a = simulateConfig({ ...DEFAULTS }, { steps, seed: 1234, burst: 50 });
  const b = simulateConfig({ ...DEFAULTS }, { steps, seed: 1234, burst: 50 });
  check(
    'determinism',
    JSON.stringify(a.metrics) === JSON.stringify(b.metrics),
    `same-seed metrics identical (xings=${a.metrics.crossings}, maxAbsDE=${a.metrics.maxAbsDE})`
  );

  // 2. Calm chamber cancellation & interior-loop energy conservation
  check(
    'calm-chamber-cancellation',
    a.metrics.midpointGeff < 0.5,
    `midpoint |g_eff|=${a.metrics.midpointGeff} m/s² (< 0.5)`
  );
  const consLevel = structuredClone(PRESETS['floor-ceiling']);
  consLevel.emitter = null;
  const { world: consWorld } = createWorldFromLevel(consLevel, {
    terms: { disks: true, gap: true },
    table: getFieldTable(),
  });
  const probe = consWorld.addParticle([0.1, 1.0, 0.05], [0, -1.5, 0]);
  let maxFieldDev = 0;
  for (let i = 0; i < 600 && probe.alive; i++) {
    consWorld.step();
    const dE = consWorld.energy(probe) - probe.e0;
    maxFieldDev = Math.max(maxFieldDev, Math.abs(dE + probe.seamError));
  }
  check(
    'energy-conservation',
    probe.crossings >= 1 && maxFieldDev < 0.05,
    `interior loop crossings=${probe.crossings}, field-only max|ΔE|=${maxFieldDev.toExponential(3)} (< 0.05)`
  );

  // 3. Equipotential null (wall-wall)
  const ww = simulateConfig({ ...DEFAULTS, preset: 'wall-wall' }, { steps: 120, seed: 7, burst: 30 });
  check(
    'equipotential-null',
    ww.metrics.dPhi === 0 && ww.metrics.midpointEcf < 1e-6,
    `wall-wall dPhi=${ww.metrics.dPhi}, midpoint |E_CF|=${ww.metrics.midpointEcf}`
  );

  // 4. Verify recipes file if supplied or default exists
  const recipesPath = flags.recipes
    ? path.resolve(flags.recipes)
    : path.join(EXP_ROOT, 'docs', 'education', 'recipes.json');

  if (flags.recipes || existsSync(recipesPath)) {
    const catalog = loadRecipesFile(recipesPath);
    check(
      'recipes-schema',
      catalog.$schema === RECIPES_SCHEMA_URI && catalog.experiment === SLUG,
      `${catalog.recipes.length} recipes in ${path.relative(EXP_ROOT, recipesPath)}`
    );
    for (const r of catalog.recipes) {
      const merged = { ...DEFAULTS, ...(r.envelope?.params || {}) };
      if (r.envelope?.preset) merged.preset = r.envelope.preset;
      const runSteps = Number(r.launchFlags?.warmup ?? steps);
      const res = simulateConfig(merged, { steps: Math.min(runSteps, 400), seed: 42, burst: 100 });
      const urlOk = typeof r.url === 'string' && r.url.startsWith('../../index.html');
      const finiteOk = Number.isFinite(res.metrics.midpointGeff) && Number.isFinite(res.metrics.maxAbsDE);
      check(
        `recipe:${r.id}`,
        urlOk && finiteOk,
        `g_mid=${res.metrics.midpointGeff}, rim_ecf=${res.metrics.rimPeakEcf}, dPhi=${res.metrics.dPhi}, xings=${res.metrics.crossings}`
      );
    }
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

const { cmd, flags } = parseArgs(process.argv.slice(2));
switch (cmd) {
  case 'run':
    cmdRun(flags);
    break;
  case 'sweep':
    cmdSweep(flags);
    break;
  case 'discover':
    cmdDiscover(flags);
    break;
  case 'verify':
    cmdVerify(flags);
    break;
  default:
    console.log(`Gravitic Portals CLI
Usage:
  node tools/cli.mjs run --config <file.json | url> [--preset <name>] [--steps N] [--seed S] [--out dir]
  node tools/cli.mjs sweep [--steps N] [--out dir]
  node tools/cli.mjs discover [--steps N] [--out dir]
  node tools/cli.mjs verify [--recipes docs/education/recipes.json] [--steps N]
`);
}
