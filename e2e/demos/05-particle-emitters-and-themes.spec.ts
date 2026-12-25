import { test, expect } from "@playwright/test";
import {
  closeSettings,
  demoClick,
  demoSelectControl,
  ensureControlVisible,
  hudButton,
  hudSelect,
  installDemoCursor,
  openApp,
  openSettings,
  setupEpisode,
  showIntroSplash,
  showOutroSplash,
  themeOption,
  waitForRender,
  type EpisodeContext,
} from "../fixtures/demoHarness";

const NARRATION = {
  intro:
    "Deterministic particle emitters let you probe the gravitational field with fountains, broad rain curtains, focused jets, and expanding shells.",
  rain:
    "The rain preset drops a wide sheet of particles across the chamber, contrasting calm hovering in the center with sharp deflection near the rims.",
  jet:
    "Switching emitter mode to jet aims a tight stream of particles, and Burst times one hundred floods the trajectory immediately.",
  shellAndPause:
    "Shell mode spawns particles on a sphere around the portals. You can pause and resume at any moment to inspect crossings or clear the cloud.",
  synthwave:
    "At the bottom of the panel, ThemeCAD palettes recolor both the interface and the three-dimensional WebGL scene together, starting with Synthwave.",
  lightAndHydro:
    "You can switch to a bright daylight theme like New Game or a deep aquatic palette like Hydro Zone without interrupting the simulation.",
} as const;

let ep: EpisodeContext | undefined;
let rawVideoPath: string | undefined;
let passed = false;

test.beforeAll(async () => {
  ep = await setupEpisode({
    slug: "05-particle-emitters-and-themes",
    title: "Episode 5 — Particle Emitters & Scene Themes",
    narrationLines: Object.values(NARRATION),
  });
});

test.beforeEach(({}, testInfo) => {
  ep?.demo.startSection(testInfo.title);
});

test.afterEach(async ({ page }, testInfo) => {
  const video = page.video();
  if (video) {
    rawVideoPath = await video.path();
  }
  passed = testInfo.status === "passed";
  ep?.demo.endSection(passed ? "passed" : "failed", testInfo.duration);
});

test.afterAll(async () => {
  await ep?.stopAll(passed, rawVideoPath);
});

test("Episode 5: Particle emitter modes, burst/pause controls, and ThemeCAD palettes", async ({
  page,
}) => {
  if (!ep) throw new Error("Episode context not initialized");
  const { demo, narrator, appUrl } = ep;
  const paced = narrator.enabled;

  narrator.start();
  await installDemoCursor(page, paced);

  await showIntroSplash(page, narrator, {
    badge: "Episode 5",
    title: "Emitters & Themes",
    subtitle:
      "Probe the field with rain, jet, and shell particle emitters and switch ThemeCAD 3D scene palettes live.",
    commands: ["Rain / Jet / Shell", "Burst & Pause", "ThemeCAD"],
  });

  await openApp(page, appUrl);
  await narrator.say(page, NARRATION.intro);

  await narrator.speakDuring(page, NARRATION.rain, async () => {
    await openSettings(page, paced, { dock: true });
    await demoSelectControl(page, hudSelect(page, "Preset"), "rain", paced, 450);
  });
  await expect(hudSelect(page, "Preset")).toHaveValue("rain");
  await demo.capture(
    page,
    "01-emitter-rain",
    "Rain preset showering particles across the calm chamber and portal rims.",
  );

  await narrator.speakDuring(page, NARRATION.jet, async () => {
    await demoClick(page, hudButton(page, "Clear"), paced, 250);
    await demoSelectControl(page, hudSelect(page, "Mode"), "jet", paced, 300);
    await demoClick(page, hudButton(page, "Burst ×100"), paced, 400);
    await waitForRender(page);
  });
  await expect(hudSelect(page, "Mode")).toHaveValue("jet");
  await demo.capture(
    page,
    "02-emitter-jet-burst",
    "Jet emitter mode with a 100-particle burst launched through the portal axis.",
  );

  await narrator.speakDuring(page, NARRATION.shellAndPause, async () => {
    await demoClick(page, hudButton(page, "Clear"), paced, 250);
    await demoSelectControl(page, hudSelect(page, "Mode"), "shell", paced, 300);
    await demoClick(page, hudButton(page, "Burst ×100"), paced, 350);
    await demoClick(page, hudButton(page, "Pause / Run"), paced, 350);
    await waitForRender(page);
  });
  await expect(hudSelect(page, "Mode")).toHaveValue("shell");
  await demo.capture(
    page,
    "03-emitter-shell-paused",
    "Shell emitter burst paused mid-flight to inspect particle distribution around the portals.",
  );

  // Resume simulation before theme showcase
  await demoClick(page, hudButton(page, "Pause / Run"), paced, 200);

  await narrator.speakDuring(page, NARRATION.synthwave, async () => {
    const cyberpunk = themeOption(page, "cyberpunk");
    await ensureControlVisible(page, cyberpunk, paced);
    await demoClick(page, cyberpunk, paced, 450);
    await waitForRender(page);
  });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "cyberpunk");
  await demo.capture(
    page,
    "04-theme-synthwave",
    "Cyberpunk (Synthwave) palette recoloring both the HUD and 3D WebGL scene.",
  );

  await narrator.speakDuring(page, NARRATION.lightAndHydro, async () => {
    const light = themeOption(page, "light");
    await ensureControlVisible(page, light, paced);
    await demoClick(page, light, paced, 500);
    await waitForRender(page);
    await demo.capture(
      page,
      "05-theme-newgame",
      "Light (New Game) palette with high-contrast daylight canvas and grid.",
    );
    const ocean = themeOption(page, "ocean");
    await ensureControlVisible(page, ocean, paced);
    await demoClick(page, ocean, paced, 450);
    await waitForRender(page);
    await closeSettings(page, paced);
  });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "ocean");
  await demo.capture(
    page,
    "06-theme-hydrozone",
    "Ocean (Hydro Zone) palette active across both the 3D scene and HUD.",
  );

  await showOutroSplash(page, narrator);
});
