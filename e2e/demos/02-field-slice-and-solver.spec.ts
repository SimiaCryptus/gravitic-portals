import { test, expect } from "@playwright/test";
import {
  closeSettings,
  demoSelectControl,
  demoSetCheckbox,
  demoSweepSlider,
  hudCheckbox,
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
    "The movable slice plane turns the invisible gravitational field into a crisp two-dimensional heat map right through the portal disks.",
  ecf:
    "Switching the slice mode to ecf isolates the correcting field alone, lighting up the intense rim spikes that behave like electrostatic lightning rods.",
  phi:
    "Switching to phi plots the scalar gravitational potential itself. Both portal patches sit at the same potential, bending contours smoothly around them.",
  sweep:
    "Sweeping the slice z offset slides the cross-section from front to back, revealing how the field weakens smoothly away from the portal axis.",
  layers:
    "You can also isolate the slice by hiding the arrow grid and rim streamlines, then bring them back to read vector direction alongside magnitude.",
  reference:
    "Finally, switching the field source from runtime to reference runs a full boundary-element panel solve so you can verify the fast tabulated lookup.",
} as const;

let ep: EpisodeContext | undefined;
let rawVideoPath: string | undefined;
let passed = false;

test.beforeAll(async () => {
  ep = await setupEpisode({
    slug: "02-field-slice-and-solver",
    title: "Episode 2 — Scalar Potential, Slices & Reference Solver",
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

test("Episode 2: Slice heat maps, z-offset sweep, layers, and reference solver", async ({
  page,
}) => {
  if (!ep) throw new Error("Episode context not initialized");
  const { demo, narrator, appUrl } = ep;
  const paced = narrator.enabled;

  narrator.start();
  await installDemoCursor(page, paced);

  await showIntroSplash(page, narrator, {
    badge: "Episode 2",
    title: "Potential & Field Slices",
    subtitle:
      "Inspect effective gravity, correcting-field rim spikes, scalar potential, and the reference BEM solver.",
    commands: ["geff / ecf / phi", "Slice Z Offset", "Reference Solver"],
  });

  await openApp(page, appUrl);

  await narrator.say(page, NARRATION.intro);
  await demo.capture(
    page,
    "01-slice-geff",
    "Slice plane in default geff mode showing total effective gravity magnitude.",
  );

  await narrator.speakDuring(page, NARRATION.ecf, async () => {
    await openSettings(page, paced, { dock: true });
    await demoSelectControl(page, hudSelect(page, "Slice shows"), "ecf", paced, 400);
  });
  await expect(hudSelect(page, "Slice shows")).toHaveValue("ecf");
  await demo.capture(
    page,
    "02-slice-ecf",
    "Slice plane switched to ecf, highlighting intense correcting-field spikes at the portal rims.",
  );

  await narrator.speakDuring(page, NARRATION.phi, async () => {
    await demoSelectControl(page, hudSelect(page, "Slice shows"), "phi", paced, 400);
  });
  await expect(hudSelect(page, "Slice shows")).toHaveValue("phi");
  await demo.capture(
    page,
    "03-slice-phi",
    "Slice plane switched to phi, visualizing the scalar gravitational potential.",
  );

  await narrator.speakDuring(page, NARRATION.sweep, async () => {
    await demoSweepSlider(page, hudSlider(page, "Slice z offset"), 1.6, paced, {
      steps: 18,
      durationMs: 750,
      pauseAfterMs: 200,
    });
    await demoSweepSlider(page, hudSlider(page, "Slice z offset"), -1.4, paced, {
      steps: 22,
      durationMs: 850,
      pauseAfterMs: 200,
    });
    await demoSweepSlider(page, hudSlider(page, "Slice z offset"), 0, paced, {
      steps: 14,
      durationMs: 550,
      pauseAfterMs: 200,
    });
  });
  await demo.capture(
    page,
    "04-slice-recentered",
    "Slice plane swept through the 3D volume and recentered on the portal axis.",
  );

  await narrator.speakDuring(page, NARRATION.layers, async () => {
    await demoSetCheckbox(page, hudCheckbox(page, "Arrow grid |E_CF|"), false, paced, 250);
    await demoSetCheckbox(page, hudCheckbox(page, "Rim streamlines"), false, paced, 300);
    await demoSelectControl(page, hudSelect(page, "Slice shows"), "geff", paced, 300);
    await demoSetCheckbox(page, hudCheckbox(page, "Arrow grid |E_CF|"), true, paced, 250);
    await demoSetCheckbox(page, hudCheckbox(page, "Rim streamlines"), true, paced, 250);
  });
  await demo.capture(
    page,
    "05-layers-restored",
    "Arrow grid, rim streamlines, and geff slice plane layered together.",
  );

  await narrator.speakDuring(page, NARRATION.reference, async () => {
    await demoSelectControl(
      page,
      hudSelect(page, "Field source (viz)"),
      "reference",
      paced,
      500,
    );
    await closeSettings(page, paced);
  });
  await expect(hudSelect(page, "Field source (viz)")).toHaveValue("reference");
  await demo.capture(
    page,
    "06-reference-solver",
    "Field source switched to the accurate boundary-element reference solver for direct comparison.",
  );

  await showOutroSplash(page, narrator);
});
