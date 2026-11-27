import { test, expect } from "@playwright/test";

for (const size of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`the camera visits both framed prints and the TV at ${size.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const root = page.locator("html");
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(root).toHaveAttribute("data-camera", "room");
    await expect(root).toHaveAttribute("data-intro", "running");
    await expect(root).not.toHaveAttribute("data-scene", "");
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(root).toHaveAttribute("data-intro", "start");
    await expect(root).not.toHaveAttribute("data-scene", "");
    await page
      .getByRole("button", {
        name: size.width === 390 ? "View room" : "Zoom out",
        exact: true,
      })
      .click();
    for (const [view, label] of [
      ["portrait", "View framed portrait"],
      ["group", "View framed group photo"],
    ]) {
      const frame = page.getByRole("button", { name: label });
      await expect
        .poll(
          async () => (await page.locator(".room-art").boundingBox())!.width,
        )
        .toBeCloseTo(Math.min(size.width, size.height * 1.9), 0);
      const before = (await frame.boundingBox())!;
      await frame.click();
      await expect(root).toHaveAttribute("data-camera", view);
      await expect
        .poll(async () => {
          const box = (await frame.boundingBox())!;
          return (
            box.width > before.width * 3 &&
            Math.abs(box.x + box.width / 2 - size.width / 2) < 3 &&
            Math.abs(box.y + box.height / 2 - size.height / 2) < 3 &&
            box.height < size.height * 0.9 &&
            box.width < size.width * 0.94
          );
        })
        .toBe(true);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(
        page.getByRole("button", { name: "Back to room" }),
      ).toHaveCount(0);
      await frame.click();
      await expect
        .poll(async () =>
          Math.abs((await frame.boundingBox())!.width - before.width),
        )
        .toBeLessThan(2);
    }
    await page.getByRole("button", { name: "Move closer to the TV" }).click();
    await expect(root).not.toHaveAttribute("data-scene", "");
    await page
      .getByRole("navigation", { name: "Desktop shortcuts" })
      .getByRole("link", { name: "Work", exact: true })
      .click();
    await expect(page.locator(".project-grid")).toBeVisible();
  });
}

test("a cold load waits for the desktop font before revealing the room", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  let release!: () => void;
  const blocked = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/jersey-10-400.woff2", async (route) => {
    await blocked;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  try {
    await expect(page.locator("html")).toHaveAttribute("data-camera", "room");
    await expect(page.locator(".monitor")).toBeHidden();
  } finally {
    release();
  }
  await expect(page.locator(".monitor")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-intro", "start");
  expect(
    await page.evaluate(() => document.fonts.check('400 16px "Jersey 10"')),
  ).toBe(true);
});

test("zoom out keeps the first frame sharp and softens each print with distance", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveAttribute("data-scene", "");
  await page.getByRole("button", { name: "Zoom out" }).click();
  for (const label of ["View framed portrait", "View framed group photo"]) {
    const photo = page.getByRole("button", { name: label });
    await photo.click();
    await expect(photo).toHaveCSS("filter", "blur(0px)");
    const samples = await photo.evaluate(async (frame) => {
      const sample = () => ({
        width: frame.getBoundingClientRect().width,
        blur: Number.parseFloat(getComputedStyle(frame).filter.slice(5)),
      });
      document
        .querySelector<HTMLButtonElement>('[aria-label="Zoom out"]')!
        .click();
      const values = [sample()];
      const start = performance.now();
      while (performance.now() - start < 1100) {
        await new Promise(requestAnimationFrame);
        values.push(sample());
      }
      return values;
    });
    expect(samples[0].blur).toBeLessThan(0.03);
    const last = samples[samples.length - 1];
    expect(last.blur).toBeCloseTo(1.8, 2);
    const mid = samples.find((s) => s.blur > 0.25 && s.blur < 1.55);
    expect(mid).toBeDefined();
    const distance =
      (samples[0].width - mid!.width) / (samples[0].width - last.width);
    expect(mid!.blur).toBeCloseTo(distance * 1.8, 1);
  }
});
