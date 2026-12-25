import { test, expect } from "@playwright/test";
import {
  closeSettings,
  demoClick,
  demoOrbit3D,
  demoSelectControl,
  expandSection,
  hudButton,
  hudSelect,
  installDemoCursor,
  openApp,
  openSettings,
  setupEpisode,
  showIntroSplash,
  showOutroSplash,
  waitForRender,
  type EpisodeContext,
} from "../fixtures/demoHarness";

const NARRATION = {
  intro:
    "Gravitic Portals includes built-in presets that probe different geometries, orientations, and radius ratios.",
  wallWall:
    "Wall-to-wall places two vertical portals at the same height. Because their potentials already match, the correcting field vanishes and particles arc cleanly across.",
  tilt45:
    "Tilt-45 pairs a floor disk with a forty-five-degree elevated portal. The height difference creates a strong potential drop and asymmetric streamlines.",
  unequal:
    "Unequal-radii pairs a wide floor disk with a half-size ceiling disk, introducing a geometric scale factor lambda of zero point five.",
  burst:
    "Firing a burst of one hundred particles sends a dense stream through the mismatched pair so you can watch the rescaled trajectories emerge.",
} as const;

let ep: EpisodeContext | undefined;
let rawVideoPath: string | undefined;
let passed = false;

test.beforeAll(async () => {
  ep = await setupEpisode({
    slug: "03-presets-and-scale-change",
    title: "Episode 3 — Portal Presets & Geometric Scale Change",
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

test("Episode 3: Wall-wall, tilt-45, and unequal-radii portal presets", async ({
  page,
}) => {
  if (!ep) throw new Error("Episode context not initialized");
  const { demo, narrator, appUrl } = ep;
  const paced = narrator.enabled;

  narrator.start();
  await installDemoCursor(page, paced);

  await showIntroSplash(page, narrator, {
    badge: "Episode 3",
    title: "Presets & Scale Change",
    subtitle:
      "Compare equal-height walls, a 45-degree tilted pair, and unequal portal radii with geometric scaling.",
    commands: ["wall-wall", "tilt-45", "unequal-radii"],
  });

  await openApp(page, appUrl);
  await narrator.say(page, NARRATION.intro);

  await narrator.speakDuring(page, NARRATION.wallWall, async () => {
    await openSettings(page, paced, { dock: true });
    await demoSelectControl(page, hudSelect(page, "Preset"), "wall-wall", paced, 400);
    await demoOrbit3D(page, 0.55, 0.5, 0.42, 0.48, paced, 300);
  });
  await expect(hudSelect(page, "Preset")).toHaveValue("wall-wall");
  await demo.capture(
    page,
    "01-preset-wall-wall",
    "Wall-to-wall preset with equal-height facing portals and zero potential difference.",
  );

  await narrator.speakDuring(page, NARRATION.tilt45, async () => {
    await demoSelectControl(page, hudSelect(page, "Preset"), "tilt-45", paced, 400);
    await demoOrbit3D(page, 0.45, 0.5, 0.62, 0.44, paced, 300);
  });
  await expect(hudSelect(page, "Preset")).toHaveValue("tilt-45");
  await demo.capture(
    page,
    "02-preset-tilt-45",
    "Tilt-45 preset pairing a horizontal floor portal with a 45-degree elevated portal.",
  );

  await narrator.speakDuring(page, NARRATION.unequal, async () => {
    await demoSelectControl(
      page,
      hudSelect(page, "Preset"),
      "unequal-radii",
      paced,
      450,
    );
    await expandSection(page, "stats", paced);
  });
  await expect(hudSelect(page, "Preset")).toHaveValue("unequal-radii");
  await expect(page.locator("#stats")).toContainText("λ: 0.50");
  await demo.capture(
    page,
    "03-preset-unequal-radii",
    "Unequal-radii preset showing a 1.4m floor portal linked to a 0.7m ceiling portal (λ = 0.50).",
  );

  await narrator.speakDuring(page, NARRATION.burst, async () => {
    await closeSettings(page, paced);
    await demoClick(page, hudButton(page, "Burst ×100"), paced, 500);
    await waitForRender(page);
  });
  await demo.capture(
    page,
    "04-unequal-burst",
    "Particle burst streaming through the unequal-radii portal pair.",
  );

  await showOutroSplash(page, narrator);
});
