import { test, expect } from "@playwright/test";
import {
  closeSettings,
  demoOrbit3D,
  demoSelectControl,
  demoSweepSlider,
  hudSelect,
  hudSlider,
  installDemoCursor,
  openApp,
  openSettings,
  setupEpisode,
  showIntroSplash,
  showOutroSplash,
  type EpisodeContext,
} from "../fixtures/demoHarness";

const NARRATION = {
  intro:
    "Every portal disk can be moved, tilted, and resized live while the correcting field, streamlines, and heat map recompute on the fly.",
  selectPortal:
    "Select portal two in the Portal section to edit the upper disk independently of the floor disk.",
  height:
    "Raising center y stretches the gap between the disks, increasing the potential difference delta phi and weakening gravity cancellation at the midpoint.",
  offsetAndTilt:
    "Shifting center x and tilting pitch angles the upper disk away from parallel, bending the streamlines into an asymmetric arc.",
  radius:
    "Adjusting the radius slider changes the scale ratio lambda in real time, immediately reshaping both rim singularities.",
  orbit:
    "Orbiting around the sculpted pair shows the full three-dimensional geometry of the deformed gravitational field.",
} as const;

let ep: EpisodeContext | undefined;
let rawVideoPath: string | undefined;
let passed = false;

test.beforeAll(async () => {
  ep = await setupEpisode({
    slug: "04-live-portal-sculpting",
    title: "Episode 4 — Live Portal Geometry Sculpting",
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

test("Episode 4: Live portal position, tilt, and radius editing", async ({
  page,
}) => {
  if (!ep) throw new Error("Episode context not initialized");
  const { demo, narrator, appUrl } = ep;
  const paced = narrator.enabled;

  narrator.start();
  await installDemoCursor(page, paced);

  await showIntroSplash(page, narrator, {
    badge: "Episode 4",
    title: "Live Portal Sculpting",
    subtitle:
      "Move, tilt, and resize portals interactively while the correcting field and stats update in real time.",
    commands: ["Position", "Pitch Tilt", "Radius"],
  });

  await openApp(page, appUrl);
  await narrator.say(page, NARRATION.intro);

  await narrator.speakDuring(page, NARRATION.selectPortal, async () => {
    await openSettings(page, paced, { dock: true });
    await demoSelectControl(page, hudSelect(page, "Portal"), "2", paced, 350);
  });
  await expect(hudSelect(page, "Portal")).toHaveValue("2");

  await narrator.speakDuring(page, NARRATION.height, async () => {
    await demoSweepSlider(page, hudSlider(page, "center y"), 4.2, paced, {
      steps: 18,
      durationMs: 750,
      pauseAfterMs: 250,
    });
  });
  await demo.capture(
    page,
    "01-portal2-raised",
    "Portal 2 raised to y = 4.2m, increasing ΔΦ and widening the gap.",
  );

  await narrator.speakDuring(page, NARRATION.offsetAndTilt, async () => {
    await demoSweepSlider(page, hudSlider(page, "center x"), 2.1, paced, {
      steps: 16,
      durationMs: 650,
      pauseAfterMs: 200,
    });
    await demoSweepSlider(page, hudSlider(page, "pitch°"), -40, paced, {
      steps: 16,
      durationMs: 650,
      pauseAfterMs: 250,
    });
  });
  await demo.capture(
    page,
    "02-portal2-offset-tilted",
    "Portal 2 shifted along x and pitched to -40°, bending the field and streamlines asymmetrically.",
  );

  await narrator.speakDuring(page, NARRATION.radius, async () => {
    await demoSweepSlider(page, hudSlider(page, "radius"), 0.75, paced, {
      steps: 16,
      durationMs: 650,
      pauseAfterMs: 250,
    });
  });
  await demo.capture(
    page,
    "03-portal2-resized",
    "Portal 2 radius reduced to 0.75m, updating λ and sharpening the upper rim field.",
  );

  await narrator.speakDuring(page, NARRATION.orbit, async () => {
    await closeSettings(page, paced);
    await demoOrbit3D(page, 0.68, 0.52, 0.34, 0.4, paced, 350);
  });
  await demo.capture(
    page,
    "04-sculpted-orbit",
    "Orbited view of the custom-sculpted asymmetric portal pair.",
  );

  await showOutroSplash(page, narrator);
});
