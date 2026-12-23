import { yawPitchFromNormal } from '../core/portal.js';
import { EMITTER_MODES, EMITTER_PARAMS } from '../core/sim/emitter.js';

const getPath = (o, p) => p.split('.').reduce((a, k) => a[k], o);
const setPath = (o, p, v) => {
  const ks = p.split('.');
  const last = ks.pop();
  ks.reduce((a, k) => a[k], o)[last] = v;
};

function el(tag, attrs = {}, parent = null) {
  const e = document.createElement(tag);
  Object.assign(e, attrs);
  if (parent) parent.appendChild(e);
  return e;
}

function bindSlider(input, output, initialValue, onInput) {
  if (!input) {
    return { set() {}, get: () => Number(initialValue) };
  }
  const setVal = (x) => {
    input.value = String(x);
    if (output) output.textContent = Number(x).toFixed(2);
  };
  setVal(initialValue);
  input.addEventListener('input', () => {
    const v = Number(input.value);
    if (output) output.textContent = v.toFixed(2);
    onInput(v);
  });
  return {
    set(x, { updateDefault = false } = {}) {
      setVal(x);
      if (updateDefault) input.dataset.default = String(x);
    },
    get: () => Number(input.value),
  };
}

function createDynamicSlider(labelText, min, max, step, value, onInput, parent) {
  const row = el('label', { className: 'exp-field exp-slider-row' }, parent);
  el('span', { className: 'exp-field-label', textContent: labelText }, row);
  const input = el('input', { type: 'range', min, max, step, value }, row);
  input.dataset.default = String(value);
  const out = el('output', { className: 'exp-value', textContent: Number(value).toFixed(2) }, row);
  input.addEventListener('input', () => {
    const v = Number(input.value);
    out.textContent = v.toFixed(2);
    onInput(v);
  });
  return {
    set(x) {
      input.value = String(x);
      out.textContent = Number(x).toFixed(2);
    },
    get: () => Number(input.value),
  };
}

export function createHud(root, app, handlers) {
  const $ = (sel) => root.querySelector(sel);

  // ── Scene & Field ───────────────────────────────────────────────────────
  const presetSel = $('#ctrl-preset');
  if (presetSel) {
    presetSel.innerHTML = '';
    for (const name of Object.keys(handlers.presets)) {
      el('option', { value: name, textContent: name }, presetSel);
    }
    presetSel.value = app.presetName;
    presetSel.addEventListener('change', () => handlers.onPreset(presetSel.value));
  }

  const sourceSel = $('#ctrl-source');
  if (sourceSel) {
    sourceSel.value = app.fieldSource;
    sourceSel.addEventListener('change', () => handlers.onFieldSource(sourceSel.value));
  }

  const disksCb = $('#ctrl-disks');
  if (disksCb) {
    disksCb.checked = app.terms.disks;
    disksCb.addEventListener('change', () => handlers.onTerms({ disks: disksCb.checked }));
  }

  const gapCb = $('#ctrl-gap');
  if (gapCb) {
    gapCb.checked = app.terms.gap;
    gapCb.addEventListener('change', () => handlers.onTerms({ gap: gapCb.checked }));
  }

  // ── Visuals ─────────────────────────────────────────────────────────────
  const arrowsCb = $('#ctrl-arrows');
  if (arrowsCb) {
    arrowsCb.checked = app.viz.arrows;
    arrowsCb.addEventListener('change', () => handlers.onViz({ arrows: arrowsCb.checked }));
  }

  const sliceCb = $('#ctrl-slice');
  if (sliceCb) {
    sliceCb.checked = app.viz.slice;
    sliceCb.addEventListener('change', () => handlers.onViz({ slice: sliceCb.checked }));
  }

  const sliceModeSel = $('#ctrl-slice-mode');
  if (sliceModeSel) {
    sliceModeSel.value = app.viz.sliceMode;
    sliceModeSel.addEventListener('change', () =>
      handlers.onViz({ sliceMode: sliceModeSel.value })
    );
  }

  const sliceOffsetSlider = bindSlider(
    $('#ctrl-slice-offset'),
    $('#val-slice-offset'),
    app.viz.sliceOffset,
    (v) => handlers.onViz({ sliceOffset: v })
  );

  const streamsCb = $('#ctrl-streams');
  if (streamsCb) {
    streamsCb.checked = app.viz.streams;
    streamsCb.addEventListener('change', () => handlers.onViz({ streams: streamsCb.checked }));
  }

  // ── Portal Geometry ─────────────────────────────────────────────────────
  let current = null;
  let portals = [];

  const portalSelect = $('#ctrl-portal');
  if (portalSelect) {
    portalSelect.addEventListener('change', () => {
      current = portalSelect.value;
      refreshPortal();
    });
  }

  const cx = bindSlider($('#ctrl-portal-x'), $('#val-portal-x'), 0, () => emitPortal());
  const cy = bindSlider($('#ctrl-portal-y'), $('#val-portal-y'), 0, () => emitPortal());
  const cz = bindSlider($('#ctrl-portal-z'), $('#val-portal-z'), 0, () => emitPortal());
  const yaw = bindSlider($('#ctrl-portal-yaw'), $('#val-portal-yaw'), 0, () => emitPortal());
  const pitch = bindSlider($('#ctrl-portal-pitch'), $('#val-portal-pitch'), 0, () => emitPortal());
  const radius = bindSlider($('#ctrl-portal-radius'), $('#val-portal-radius'), 1, () =>
    emitPortal()
  );

  function findPortal() {
    return portals.find((p) => String(p.id) === String(current));
  }

  function refreshPortal() {
    const p = findPortal();
    if (!p) return;
    const yp = yawPitchFromNormal(p.normal);
    cx.set(p.center.x, { updateDefault: true });
    cy.set(p.center.y, { updateDefault: true });
    cz.set(p.center.z, { updateDefault: true });
    yaw.set(yp.yaw, { updateDefault: true });
    pitch.set(yp.pitch, { updateDefault: true });
    radius.set(p.radius, { updateDefault: true });
  }

  function emitPortal() {
    const p = findPortal();
    if (!p) return;
    handlers.onPortalEdit(p.id, {
      center: { x: cx.get(), y: cy.get(), z: cz.get() },
      yaw: yaw.get(),
      pitch: pitch.get(),
      radius: radius.get(),
    });
  }

  // ── Particles & Action Buttons ──────────────────────────────────────────
  const modeSel = $('#ctrl-emitter-mode');
  if (modeSel) {
    modeSel.innerHTML = '';
    for (const m of EMITTER_MODES) {
      el('option', { value: m, textContent: m }, modeSel);
    }
    modeSel.value = 'fountain';
    modeSel.addEventListener('change', () => handlers.onEmitterMode(modeSel.value));
  }

  const paramBox = $('#emitter-params');
  const pauseHudBtn = $('#btn-pause');
  const pausePanelBtn = $('#btn-panel-pause');

  function updatePauseButtons(paused) {
    if (pauseHudBtn) {
      pauseHudBtn.innerHTML = paused
        ? '▶ <span class="exp-hide-mobile">Run</span>'
        : '⏸ <span class="exp-hide-mobile">Pause</span>';
      pauseHudBtn.setAttribute('aria-pressed', String(paused));
    }
    if (pausePanelBtn) {
      pausePanelBtn.textContent = paused ? 'Run' : 'Pause';
    }
  }
  updatePauseButtons(app.paused);

  for (const btn of [$('#btn-burst'), $('#btn-panel-burst')]) {
    btn?.addEventListener('click', () => handlers.onBurst?.());
  }
  for (const btn of [$('#btn-clear'), $('#btn-panel-clear')]) {
    btn?.addEventListener('click', () => handlers.onClear?.());
  }
  for (const btn of [pauseHudBtn, pausePanelBtn]) {
    btn?.addEventListener('click', () => handlers.onTogglePause?.());
  }

  $('#btn-reset-camera')?.addEventListener('click', () => handlers.onResetCamera?.());
  $('#btn-reset-defaults')?.addEventListener('click', () => handlers.onResetDefaults?.());

  // ── Telemetry & Stats ───────────────────────────────────────────────────
  const stats = $('#stats');
  const telemetry = $('#telemetry');

  // ── Standalone Theme Picker Fallback (when ../../js/theme.js is absent) ─
  const themeChips = new Map();
  const legacyPicker = $('#legacy-theme-picker');
  const hasMathxTheme = typeof window !== 'undefined' && typeof window.setTheme === 'function';
  if (!hasMathxTheme && legacyPicker && handlers.themes && handlers.themes.length) {
    legacyPicker.hidden = false;
    for (const t of handlers.themes) {
      const btn = el(
        'button',
        {
          type: 'button',
          className: 'theme-chip',
          title: t.label,
          onclick: () => handlers.onTheme?.(t.id),
        },
        legacyPicker
      );
      btn.dataset.themeId = t.id;
      btn.setAttribute('aria-pressed', String(t.id === handlers.themeId));
      const dots = el('span', { className: 'theme-swatches' }, btn);
      for (const hex of [t.swatches?.canvas, t.swatches?.brand, t.swatches?.accent]) {
        if (!hex) continue;
        const dot = el('span', { className: 'theme-dot' }, dots);
        dot.style.background = hex;
      }
      el('span', { textContent: t.label }, btn);
      themeChips.set(t.id, btn);
    }
  }

  return {
    syncControls(state) {
      if (presetSel) presetSel.value = state.presetName;
      if (sourceSel) sourceSel.value = state.fieldSource;
      if (disksCb) disksCb.checked = state.terms.disks;
      if (gapCb) gapCb.checked = state.terms.gap;
      if (arrowsCb) arrowsCb.checked = state.viz.arrows;
      if (sliceCb) sliceCb.checked = state.viz.slice;
      if (sliceModeSel) sliceModeSel.value = state.viz.sliceMode;
      sliceOffsetSlider.set(state.viz.sliceOffset);
      if (streamsCb) streamsCb.checked = state.viz.streams;
      updatePauseButtons(state.paused);
    },
    setPaused(paused) {
      updatePauseButtons(paused);
    },
    setTheme(id) {
      for (const [chipId, btn] of themeChips) {
        btn.setAttribute('aria-pressed', String(chipId === id));
      }
    },
    setPortals(list) {
      portals = list;
      if (!portalSelect) return;
      portalSelect.innerHTML = '';
      for (const p of list) {
        el(
          'option',
          { value: String(p.id), textContent: `portal ${p.id} → ${p.linkId}` },
          portalSelect
        );
      }
      if (!findPortal()) current = list.length ? String(list[0].id) : null;
      portalSelect.value = current ?? '';
      refreshPortal();
    },
    setStats(text) {
      if (stats) stats.textContent = text;
    },
    setTelemetry(text) {
      if (telemetry) telemetry.textContent = text;
    },
    setEmitter(emitter) {
      if (modeSel) modeSel.value = emitter.mode;
      if (!paramBox) return;
      paramBox.innerHTML = '';
      const specs = [...EMITTER_PARAMS.common, ...EMITTER_PARAMS[emitter.mode]];
      for (const s of specs) {
        createDynamicSlider(
          s.label,
          s.min,
          s.max,
          s.step,
          getPath(emitter.params, s.key),
          (v) => setPath(emitter.params, s.key, v),
          paramBox
        );
      }
    },
  };
}
