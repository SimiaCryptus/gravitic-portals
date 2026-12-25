import { test, expect } from "@playwright/test";
import {
  closeSettings,
  demoOrbit3D,
  demoSetCheckbox,
  expandSection,
  hudCheckbox,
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
    "Welcome to Gravitic Portals. Instead of a magical doorway, a portal pair enforces equal gravitational potential across two circular disks.",
  orbit:
    "Orbiting the floor-to-ceiling setup reveals the correcting field: arrows, a heat-map slice, and streamlines bending sharply around the rims.",
  stats:
    "Check the live stats. Between the facing disks, effective gravity nearly cancels into a calm chamber while particle energy stays conserved.",
  noGap:
    "Turning off the gap term removes the opposing chamber field, so particles accelerate downward through the interior under ordinary gravity.",
  noDisks:
    "Disabling the tabulated correcting field as well leaves raw uniform gravity, exposing how strongly the disk capacitor reshapes space.",
  restore:
    "Restoring both terms rebuilds the conservative potential field immediately, preventing any free-energy loop by mathematics alone.",
} as const;

let ep: EpisodeContext | undefined;
let rawVideoPath: string | undefined;
let passed = false;

test.beforeAll(async () => {
  ep = await setupEpisode({
    slug: "01-calm-chamber-overview",
    title: "Episode 1 — The Calm Chamber & Energy Conservation",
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

test("Episode 1: Calm chamber, correcting field terms, and energy conservation", async ({
  page,
}) => {
  if (!ep) throw new Error("Episode context not initialized");
  const { demo, narrator, appUrl } = ep;
  const paced = narrator.enabled;

  narrator.start();
  await installDemoCursor(page, paced);

  await showIntroSplash(page, narrator, {
    badge: "Episode 1",
    title: "The Calm Chamber",
    subtitle:
      "How a disk-capacitor correcting field cancels gravity between facing portals and conserves energy.",
    commands: ["Floor-Ceiling", "Correcting Field", "Energy Stats"],
  });

  await openApp(page, appUrl);
  await expect(page.locator("#stats")).toContainText("|g_eff| @ pair midpoint");

  await narrator.say(page, NARRATION.intro);
  await demo.capture(
    page,
    "01-initial-floor-ceiling",
    "Default floor-to-ceiling portal pair with correcting field, slice plane, streamlines, and falling test particles.",
  );

  await narrator.speakDuring(page, NARRATION.orbit, async () => {
    await demoOrbit3D(page, 0.65, 0.55, 0.35, 0.42, paced, 350);
  });
  await demo.capture(
    page,
    "02-orbited-chamber",
    "Orbited 3D perspective showing the facing portal disks and rim streamlines.",
  );

  await narrator.speakDuring(page, NARRATION.stats, async () => {
    await openSettings(page, paced, { dock: true });
    await expandSection(page, "stats", paced);
  });
  await expect(page.locator("#stats")).toBeVisible();

  await narrator.speakDuring(page, NARRATION.noGap, async () => {
    await demoSetCheckbox(page, hudCheckbox(page, "Gap (0-g) term"), false, paced, 400);
  });
  await expect(hudCheckbox(page, "Gap (0-g) term")).not.toBeChecked();
  await demo.capture(
    page,
    "03-gap-term-disabled",
    "Gap (0-g) term disabled: gravity is no longer cancelled in the interior chamber.",
  );

  await narrator.speakDuring(page, NARRATION.noDisks, async () => {
    await demoSetCheckbox(
      page,
      hudCheckbox(page, "Physical CF (tabulated)"),
      false,
      paced,
      400,
    );
  });
  await expect(hudCheckbox(page, "Physical CF (tabulated)")).not.toBeChecked();
  await demo.capture(
    page,
    "04-raw-gravity",
    "Both correcting-field terms disabled, leaving uniform background gravity.",
  );

  await narrator.speakDuring(page, NARRATION.restore, async () => {
    await demoSetCheckbox(
      page,
      hudCheckbox(page, "Physical CF (tabulated)"),
      true,
      paced,
      300,
    );
    await demoSetCheckbox(page, hudCheckbox(page, "Gap (0-g) term"), true, paced, 300);
    await closeSettings(page, paced);
  });
  await expect(hudCheckbox(page, "Physical CF (tabulated)")).toBeChecked();
  await expect(hudCheckbox(page, "Gap (0-g) term")).toBeChecked();
  await demo.capture(
    page,
    "05-restored-field",
    "Full conservative correcting field restored with neutral-buoyancy chamber.",
  );

  await showOutroSplash(page, narrator);
});
