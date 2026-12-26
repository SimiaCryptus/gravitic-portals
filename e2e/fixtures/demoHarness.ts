import { createServer, type Server } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { expect, type Locator, type Page } from "@playwright/test";
import {
  DemoNarrator,
  DemoReport,
} from "../../../../packages/e2e-demo-kit/dist/index.js";
import { createSplashHelpers } from "./splash";
import {
  demoClick,
  demoSelect,
  demoType,
  installDemoCursor,
} from "./uiMotion";

export { demoClick, demoSelect, demoType, installDemoCursor };

const PROJECT_NAME = "gravitic-portals";
const REPO_ROOT = path.resolve(import.meta.dirname, "..", "..");
const MATH_ROOT = path.resolve(REPO_ROOT, "..", "..");
export const DEMO_ROOT = path.join(REPO_ROOT, "demo");
export const SERIES_DIR = path.join(DEMO_ROOT, "series");
const TOKENS_CSS_PATH = path.join(REPO_ROOT, "tokens.css");

// Local Three.js package in monorepo for offline/sandboxed Playwright runs.
const LOCAL_THREE_DIR = path.resolve(
  REPO_ROOT,
  "..",
  "..",
  "..",
  "Games",
  "games",
  "troggle",
  "e2e",
  "node_modules",
  "three",
);

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".bin": "application/octet-stream",
  ".wasm": "application/wasm",
  ".txt": "text/plain; charset=utf-8",
};

const splash = createSplashHelpers({
  brandLabel: "Gravitic Portals",
  repoUrl: "https://math.cognotik.com/experiments/gravitic-portals/index.html",
  installCmd: "cd Math && python3 -m http.server 8080",
  tokensCssPath: TOKENS_CSS_PATH,
});

export const { showIntroSplash, showOutroSplash } = splash;

interface StaticServer {
  url: string;
  stop: () => Promise<void>;
}

/**
 * Serve `Math/` as the HTTP root so shared assets (`../../css/*`, `../../js/*`,
 * `../../icon.png`, `../../../../js/experiment-config.js`) resolve with HTTP 200.
 */
async function startStaticAppServer(): Promise<StaticServer> {
  const server: Server = createServer((req, res) => {
    const rawUrl = req.url ?? "/";
    const pathname = decodeURIComponent(rawUrl.split("?")[0] ?? "/");
    const rel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    let filePath = path.resolve(MATH_ROOT, rel);

    if (!filePath.startsWith(MATH_ROOT)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }

    if (existsSync(filePath) && statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, "index.html");
    }

    if (!existsSync(filePath) || !statSync(filePath).isFile()) {
      res.writeHead(404);
      res.end(`Not found: ${pathname}`);
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? "application/octet-stream";
    const body = readFileSync(filePath);
    res.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": "no-store",
    });
    res.end(body);
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });

  const addr = server.address() as AddressInfo;
  const url = `http://127.0.0.1:${addr.port}/experiments/gravitic-portals/index.html`;

  return {
    url,
    stop: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
      }),
  };
}

/**
 * Fulfill unpkg Three.js ESM requests from the local monorepo copy when
 * available so headless/sandboxed runs work deterministically offline.
 */
export async function routeLocalThree(page: Page): Promise<void> {
  if (!existsSync(path.join(LOCAL_THREE_DIR, "build", "three.module.js"))) {
    return;
  }
  await page.route("https://unpkg.com/three@0.160.0/**", async (route) => {
    const url = route.request().url();
    const prefix = "https://unpkg.com/three@0.160.0/";
    const rel = url.startsWith(prefix) ? url.slice(prefix.length).split("?")[0] : "";
    const localPath = path.resolve(LOCAL_THREE_DIR, rel);
    if (
      rel &&
      localPath.startsWith(LOCAL_THREE_DIR) &&
      existsSync(localPath) &&
      statSync(localPath).isFile()
    ) {
      await route.fulfill({
        status: 200,
        contentType: "text/javascript; charset=utf-8",
        body: readFileSync(localPath),
      });
      return;
    }
    await route.continue();
  });
}

/**
 * Wait two animation frames so WebGL and HUD have rendered the latest state.
 */
export async function waitForRender(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}

/**
 * Navigate to Gravitic Portals and wait until the WebGL canvas, floating HUD,
 * and live telemetry counter are active.
 */
export async function openApp(page: Page, appUrl: string): Promise<void> {
  await routeLocalThree(page);
  await page.goto(appUrl);
  await expect(page.locator("#viewport-canvas")).toBeVisible();
  await expect(page.locator(".exp-hud")).toBeVisible();
  await expect(page.locator("#telemetry")).toContainText("xings");
  await waitForRender(page);
}

// ── Shared Math Experiment UI Shell Helpers ──────────────────────────────────

export type SettingsTabId = "tab-scene" | "tab-physics" | "tab-vis" | "tab-about";

/**
 * Open the centralized `.exp-settings-popup` if it is currently closed.
 * Optionally dock it to the right side so the 3D stage resizes cleanly.
 */
export async function openSettings(
  page: Page,
  paced: boolean,
  options: { dock?: boolean } = {},
): Promise<void> {
  const popup = page.locator("#settings-popup");
  if (!(await popup.isVisible())) {
    await demoClick(page, page.locator("#btn-settings"), paced, 240);
    await expect(popup).toBeVisible();
  }
  if (options.dock !== undefined) {
    await dockSettings(page, options.dock, paced);
  }
}

/**
 * Close `.exp-settings-popup` if it is currently open (ideal before hero shots).
 */
export async function closeSettings(page: Page, paced: boolean): Promise<void> {
  const popup = page.locator("#settings-popup");
  if (await popup.isVisible()) {
    await demoClick(page, page.locator("#btn-close-settings"), paced, 240);
    await expect(popup).toBeHidden();
    await waitForRender(page);
  }
}

/**
 * Dock (`dock = true`) or undock to floating (`dock = false`) the settings panel.
 */
export async function dockSettings(
  page: Page,
  dock: boolean,
  paced: boolean,
): Promise<void> {
  const popup = page.locator("#settings-popup");
  if (!(await popup.isVisible())) {
    await demoClick(page, page.locator("#btn-settings"), paced, 220);
    await expect(popup).toBeVisible();
  }
  const currentDock = await page.locator("#app").getAttribute("data-dock");
  const isDocked = currentDock === "right" || currentDock === "left";
  if (isDocked !== dock) {
    await demoClick(page, page.locator("#btn-dock"), paced, 240);
    await waitForRender(page);
  }
}

/**
 * Switch to a specific `[role="tab"]` inside `.exp-settings-popup`.
 */
export async function selectSettingsTab(
  page: Page,
  tabId: SettingsTabId,
  paced: boolean,
): Promise<void> {
  await openSettings(page, paced);
  const tab = page.locator(`#${tabId}`);
  const selected = await tab.getAttribute("aria-selected");
  if (selected !== "true") {
    await demoClick(page, tab, paced, 220);
    await expect(tab).toHaveAttribute("aria-selected", "true");
  }
}

/**
 * Expand a collapsible `<details class="exp-section">` by its `data-section-id`.
 */
export async function expandSection(
  page: Page,
  sectionId: string,
  paced: boolean,
): Promise<void> {
  const section = page.locator(
    `#settings-popup details.exp-section[data-section-id="${sectionId}"]`,
  );
  await ensureControlVisible(page, section.locator("> summary"), paced);
  const isOpen = await section.evaluate((el) => (el as HTMLDetailsElement).open);
  if (!isOpen) {
    await demoClick(page, section.locator("> summary"), paced, 220);
    await expect(section).toHaveAttribute("open", "");
  }
}

/**
 * Ensure an interactive control inside `.exp-settings-popup` is visible:
 * opens Settings, switches to its owning tab, expands any collapsed
 * `<details class="exp-section">` ancestor, and scrolls the control into view.
 */
export async function ensureControlVisible(
  page: Page,
  locator: Locator,
  paced: boolean,
): Promise<void> {
  const info = await locator.evaluate((el) => {
    const popup = el.closest("#settings-popup");
    if (!popup) return { inPopup: false, tabId: null, closedSectionId: null };
    const panel = el.closest('[role="tabpanel"]');
    const tabId = panel ? panel.getAttribute("aria-labelledby") : null;
    const details = el.closest("details.exp-section") as HTMLDetailsElement | null;
    const closedSectionId =
      details && !details.open ? details.dataset.sectionId ?? null : null;
    return { inPopup: true, tabId, closedSectionId };
  });

  if (info.inPopup) {
    await openSettings(page, paced);
    if (info.tabId) {
      await selectSettingsTab(page, info.tabId as SettingsTabId, paced);
    }
    if (info.closedSectionId) {
      const sec = page.locator(
        `#settings-popup details.exp-section[data-section-id="${info.closedSectionId}"]`,
      );
      const isOpen = await sec.evaluate((el) => (el as HTMLDetailsElement).open);
      if (!isOpen) {
        await demoClick(page, sec.locator("> summary"), paced, 200);
      }
    }
  }

  await locator.scrollIntoViewIfNeeded();
}

// ── Control Locators ─────────────────────────────────────────────────────────

/**
 * Locate a `<select>` inside the Settings popup by its label text.
 */
export function hudSelect(page: Page, labelText: string): Locator {
  return page
    .locator("#settings-popup label.exp-field")
    .filter({ hasText: labelText })
    .locator("select")
    .first();
}

/**
 * Locate an `<input type="checkbox">` inside the Settings popup by its label text.
 */
export function hudCheckbox(page: Page, labelText: string): Locator {
  return page
    .locator("#settings-popup label.exp-field")
    .filter({ hasText: labelText })
    .locator('input[type="checkbox"]')
    .first();
}

/**
 * Locate an `<input type="range">` inside the Settings popup by its label text.
 */
export function hudSlider(page: Page, labelText: string): Locator {
  return page
    .locator("#settings-popup label.exp-field.exp-slider-row")
    .filter({ hasText: labelText })
    .locator('input[type="range"]')
    .first();
}

/**
 * Locate an emitter-specific `<input type="range">` inside `#emitter-params`.
 */
export function emitterSlider(page: Page, labelText: string): Locator {
  return page
    .locator("#emitter-params label.exp-field.exp-slider-row")
    .filter({ hasText: labelText })
    .locator('input[type="range"]')
    .first();
}

/**
 * Locate a primary HUD or Settings action button (`Burst ×100`, `Clear`, `Pause / Run`).
 * Prefers the always-visible floating `.exp-hud` bar buttons for core transport actions.
 */
export function hudButton(page: Page, labelText: string): Locator {
  if (labelText === "Burst ×100") return page.locator("#btn-burst");
  if (labelText === "Clear") return page.locator("#btn-clear");
  if (labelText === "Pause / Run" || labelText === "Pause" || labelText === "Run") {
    return page.locator("#btn-pause");
  }
  return page
    .locator(".exp-hud button, #settings-popup button", { hasText: labelText })
    .first();
}

/**
 * Locate a shared Math color theme option button inside `#theme-menu`
 * (populated by `Math/js/theme.js`) by `data-theme-choice` ID
 * (e.g. `cyberpunk`, `light`, `ocean`, `dark`).
 */
export function themeOption(page: Page, themeId: string): Locator {
  return page.locator(`#theme-menu .theme-option[data-theme-choice="${themeId}"]`);
}

/**
 * Backwards-compatible alias for `themeOption` that also falls back to legacy
 * ThemeCAD `.theme-chip` buttons if `Math/js/theme.js` is absent.
 */
export function themeChip(page: Page, themeId: string): Locator {
  return page
    .locator(
      `#theme-menu .theme-option[data-theme-choice="${themeId}"], #legacy-theme-picker .theme-chip[data-theme-id="${themeId}"]`,
    )
    .first();
}

// ── Paced Interaction Helpers ────────────────────────────────────────────────

/**
 * Ensure a `<select>` control is visible, select `value`, and wait for render.
 */
export async function demoSelectControl(
  page: Page,
  select: Locator,
  value: string,
  paced: boolean,
  pauseAfterMs = 380,
): Promise<void> {
  await ensureControlVisible(page, select, paced);
  await demoSelect(page, select, value, paced, pauseAfterMs);
  await waitForRender(page);
}

/**
 * Smoothly animate a range slider (`<input type="range">`) to `targetValue`,
 * moving the visible cursor along the track when `paced` is true.
 */
export async function demoSweepSlider(
  page: Page,
  slider: Locator,
  targetValue: number,
  paced: boolean,
  options: { steps?: number; durationMs?: number; pauseAfterMs?: number } = {},
): Promise<void> {
  const { steps = 18, durationMs = 650, pauseAfterMs = 250 } = options;
  await ensureControlVisible(page, slider, paced);

  const meta = await slider.evaluate((el) => {
    const input = el as HTMLInputElement;
    return {
      min: parseFloat(input.min || "0"),
      max: parseFloat(input.max || "1"),
      cur: parseFloat(input.value || "0"),
    };
  });

  if (!paced) {
    await slider.evaluate((el, val) => {
      const input = el as HTMLInputElement;
      input.value = String(val);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }, targetValue);
    await waitForRender(page);
    return;
  }

  const box = await slider.boundingBox();
  const fracFor = (v: number) =>
    meta.max === meta.min
      ? 0.5
      : Math.max(0, Math.min(1, (v - meta.min) / (meta.max - meta.min)));

  if (box) {
    const startX = box.x + 8 + (box.width - 16) * fracFor(meta.cur);
    const y = box.y + box.height / 2;
    await page.evaluate(
      ([cx, cy]) => {
        (window as any).__demoCursorMove?.(cx, cy);
      },
      [startX, y],
    );
    await page.mouse.move(startX, y, { steps: 12 });
    await page.waitForTimeout(80);
  }

  const stepDelay = Math.max(16, Math.round(durationMs / steps));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const val = meta.cur + (targetValue - meta.cur) * t;
    if (box) {
      const x = box.x + 8 + (box.width - 16) * fracFor(val);
      const y = box.y + box.height / 2;
      await page.evaluate(
        ([cx, cy]) => {
          (window as any).__demoCursorMove?.(cx, cy);
        },
        [x, y],
      );
      await page.mouse.move(x, y, { steps: 1 });
    }
    await slider.evaluate((el, v) => {
      const input = el as HTMLInputElement;
      input.value = String(v);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }, val);
    await page.waitForTimeout(stepDelay);
  }

  await slider.evaluate((el, v) => {
    const input = el as HTMLInputElement;
    input.value = String(v);
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, targetValue);
  await waitForRender(page);
  await page.waitForTimeout(pauseAfterMs);
}

/**
 * Toggle a checkbox to a desired boolean state using `demoClick`, ensuring
 * its Settings tab and section are open first.
 */
export async function demoSetCheckbox(
  page: Page,
  input: Locator,
  checked: boolean,
  paced: boolean,
  pauseAfterMs = 250,
): Promise<void> {
  await ensureControlVisible(page, input, paced);
  const current = await input.isChecked();
  if (current !== checked) {
    await demoClick(page, input, paced, pauseAfterMs);
    await waitForRender(page);
  }
}

/**
 * Smoothly drag across the unobstructed region of the 3D WebGL canvas
 * (below `.exp-hud` and to the left of `#settings-popup` if open) to orbit
 * the camera via Three.js OrbitControls.
 */
export async function demoOrbit3D(
  page: Page,
  fromFx: number,
  fromFy: number,
  toFx: number,
  toFy: number,
  paced: boolean,
  pauseAfterMs = 300,
): Promise<void> {
  const box = await page.locator("#viewport-canvas").boundingBox();
  if (!box) throw new Error("WebGL canvas not visible");

  let safeRight = box.x + box.width;
  const popup = page.locator("#settings-popup");
  if (await popup.isVisible()) {
    const popupBox = await popup.boundingBox();
    if (popupBox && popupBox.x > box.x + 180) {
      safeRight = Math.min(safeRight, popupBox.x - 16);
    }
  }

  const safeTop = Math.min(box.height * 0.12, 76);
  const availW = Math.max(160, safeRight - box.x);
  const availH = Math.max(160, box.height - safeTop);
  const x0 = box.x + availW * fromFx;
  const y0 = box.y + safeTop + availH * fromFy;
  const x1 = box.x + availW * toFx;
  const y1 = box.y + safeTop + availH * toFy;

  if (paced) {
    await page.evaluate(
      ([cx, cy]) => {
        (window as any).__demoCursorMove?.(cx, cy);
      },
      [x0, y0],
    );
  }
  await page.mouse.move(x0, y0, { steps: paced ? 14 : 1 });
  await page.mouse.down();
  if (paced) {
    await page.evaluate(
      ([cx, cy]) => {
        (window as any).__demoCursorMove?.(cx, cy);
      },
      [x1, y1],
    );
  }
  await page.mouse.move(x1, y1, { steps: paced ? 28 : 4 });
  await page.mouse.up();
  await waitForRender(page);
  if (paced) {
    await page.waitForTimeout(pauseAfterMs);
  }
}

export interface EpisodeContext {
  slug: string;
  title: string;
  appUrl: string;
  demo: DemoReport;
  narrator: DemoNarrator;
  stopAll: (passed: boolean, rawVideoPath?: string) => Promise<void>;
}

export async function setupEpisode(options: {
  slug: string;
  title: string;
  narrationLines: readonly string[];
}): Promise<EpisodeContext> {
  const episodeDir = path.join(SERIES_DIR, options.slug);
  const demo = new DemoReport({
    demoDir: episodeDir,
    demoRoot: DEMO_ROOT,
    title: options.title,
    projectName: PROJECT_NAME,
    tokensCssPath: TOKENS_CSS_PATH,
    experimentHref: "../../../index.html",
    companionHref: "../../../../../companion/gravitic-portals/index.html",
  });
  const narrator = new DemoNarrator({
    onSpeak: (text) => demo.logNarration(text),
  });

  demo.init();
  await narrator.prerender(options.narrationLines);

  if (process.env.DEMO_THEME?.trim()) {
    demo.setTheme(process.env.DEMO_THEME.trim());
  }

  const server = await startStaticAppServer();

  return {
    slug: options.slug,
    title: options.title,
    appUrl: server.url,
    demo,
    narrator,
    stopAll: async (passed: boolean, rawVideoPath?: string) => {
      try {
        if (passed && narrator.enabled && rawVideoPath) {
          const composed = narrator.composeVideo(
            rawVideoPath,
            demo.demoDir,
            "video",
          );
          demo.setVideo({
            videoRelPath: path.basename(composed.videoPath),
            srtRelPath: path.basename(composed.srtPath),
            vttRelPath: path.basename(composed.vttPath),
            ttsProvider: composed.provider,
            durationSec: composed.durationSec,
            cueCount: composed.cueCount,
          });
        }
      } finally {
        narrator.cleanup();
        demo.write();
        await server.stop();
      }
    },
  };
}
