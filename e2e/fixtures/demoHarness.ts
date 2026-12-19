import { createServer, type Server } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { expect, type Locator, type Page } from "@playwright/test";
import { DemoReport } from "../demoReport";
import { DemoNarrator } from "../narrator";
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
  installCmd: "cd experiments/gravitic-portals && python3 -m http.server 8080",
  tokensCssPath: TOKENS_CSS_PATH,
});

export const { showIntroSplash, showOutroSplash } = splash;

interface StaticServer {
  url: string;
  stop: () => Promise<void>;
}

async function startStaticAppServer(): Promise<StaticServer> {
  const server: Server = createServer((req, res) => {
    const rawUrl = req.url ?? "/";
    const pathname = decodeURIComponent(rawUrl.split("?")[0] ?? "/");
    const rel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    let filePath = path.resolve(REPO_ROOT, rel);

    if (!filePath.startsWith(REPO_ROOT)) {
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
  const url = `http://127.0.0.1:${addr.port}/`;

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
 * Navigate to Gravitic Portals and wait until the WebGL canvas and HUD stats
 * are live.
 */
export async function openApp(page: Page, appUrl: string): Promise<void> {
  await routeLocalThree(page);
  await page.goto(appUrl);
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.locator("#hud")).toBeVisible();
  await expect(page.locator("#stats")).toContainText("particles");
  await waitForRender(page);
}

/**
 * Locate a top-level HUD `<select>` by its label text.
 */
export function hudSelect(page: Page, labelText: string): Locator {
  return page
    .locator("#hud > label")
    .filter({ hasText: labelText })
    .locator("select")
    .first();
}

/**
 * Locate a top-level HUD `<input type="checkbox">` by its label text.
 */
export function hudCheckbox(page: Page, labelText: string): Locator {
  return page
    .locator("#hud > label")
    .filter({ hasText: labelText })
    .locator('input[type="checkbox"]')
    .first();
}

/**
 * Locate a top-level HUD `<input type="range">` (Slice z offset or Portal
 * geometry slider) by its label text.
 */
export function hudSlider(page: Page, labelText: string): Locator {
  return page
    .locator("#hud > label")
    .filter({ hasText: labelText })
    .locator('input[type="range"]')
    .first();
}

/**
 * Locate an emitter-specific `<input type="range">` inside the Particles param box.
 */
export function emitterSlider(page: Page, labelText: string): Locator {
  return page
    .locator("#hud > div > label")
    .filter({ hasText: labelText })
    .locator('input[type="range"]')
    .first();
}

/**
 * Locate a HUD action button (`Burst ×100`, `Clear`, `Pause / Run`).
 */
export function hudButton(page: Page, labelText: string): Locator {
  return page.locator("#hud button", { hasText: labelText }).first();
}

/**
 * Locate a ThemeCAD chip button by theme ID (`mainMenu`, `synthwave`, `newGame`, etc.).
 */
export function themeChip(page: Page, themeId: string): Locator {
  return page.locator(`#hud .theme-chip[data-theme-id="${themeId}"]`);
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
  await slider.scrollIntoViewIfNeeded();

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
 * Toggle a checkbox to a desired boolean state using `demoClick`.
 */
export async function demoSetCheckbox(
  page: Page,
  input: Locator,
  checked: boolean,
  paced: boolean,
  pauseAfterMs = 250,
): Promise<void> {
  await input.scrollIntoViewIfNeeded();
  const current = await input.isChecked();
  if (current !== checked) {
    await demoClick(page, input, paced, pauseAfterMs);
    await waitForRender(page);
  }
}

/**
 * Smoothly drag across the 3D WebGL canvas (to the right of `#hud`) to orbit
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
  const box = await page.locator("canvas").boundingBox();
  if (!box) throw new Error("WebGL canvas not visible");
  // Clamp horizontal drag area to the right of the 296px HUD panel
  const safeLeft = Math.min(box.width * 0.25, 340);
  const availW = Math.max(100, box.width - safeLeft);
  const x0 = box.x + safeLeft + availW * fromFx;
  const y0 = box.y + box.height * fromFy;
  const x1 = box.x + safeLeft + availW * toFx;
  const y1 = box.y + box.height * toFy;

  await page.mouse.move(x0, y0, { steps: paced ? 14 : 1 });
  await page.mouse.down();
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
  });
  const narrator = new DemoNarrator();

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
