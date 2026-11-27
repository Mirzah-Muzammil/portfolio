import { test, expect } from "@playwright/test";
import { gotoScreen } from "./helpers";

for (const size of [{ width: 1440, height: 900 }]) {
  test(`the camera visits both framed prints and the TV at ${size.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const root = page.locator("html");
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(root).toHaveAttribute("data-camera", "room");
    // The eyes open on the room itself; no automatic flight to the monitor.
    await expect(root).toHaveAttribute("data-eyes", "opening");
    await expect(root).not.toHaveAttribute("data-eyes", { timeout: 6000 });
    await expect(root).toHaveAttribute("data-camera", "room");
    for (const [view, label] of [
      ["portrait", "View framed portrait"],
      ["group", "View framed group photo"],
    ]) {
      const frame = page.getByRole("button", { name: label });
      await expect
        .poll(
          async () => (await page.locator(".room-art").boundingBox())!.width,
        )
        .toBeCloseTo(Math.min(size.width * 1.48, size.height * 2.15), 0);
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
  await expect(page.locator("html")).toHaveAttribute("data-camera", "room");
  await expect(page.locator("html")).toHaveAttribute("data-eyes", "opening");
  expect(
    await page.evaluate(() => document.fonts.check('400 16px "Jersey 10"')),
  ).toBe(true);
});

test("zoom out keeps the first frame sharp and softens each print with distance", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await gotoScreen(page);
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
    expect(last.blur).toBeCloseTo(0.9, 2);
    const mid = samples.find((s) => s.blur > 0.1 && s.blur < 0.8);
    expect(mid).toBeDefined();
    const distance =
      (samples[0].width - mid!.width) / (samples[0].width - last.width);
    expect(mid!.blur).toBeCloseTo(distance * 0.9, 1);
  }
});

const stations = [
  { name: "Test FM", codec: "MP3", url_resolved: "https://radio.test/one.mp3" },
  {
    name: "Kerala Waves",
    codec: "MP3",
    url_resolved: "https://radio.test/two.mp3",
  },
];
for (const width of [390, 1440]) {
  test(
    "the desk radio has channels, its own mute and a power switch at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.route("https://*.api.radio-browser.info/**", (route) =>
        route.fulfill({ json: stations }),
      );
      await page.route("https://radio.test/*.mp3", (route) =>
        route.fulfill({
          path: "public/audio/radio-ident.mp3",
          contentType: "audio/mpeg",
        }),
      );
      await gotoScreen(page);
      const roomButton = width === 390 ? "View room" : "Zoom out";
      await page.getByRole("button", { name: roomButton, exact: true }).click();
      const radio = page.getByRole("button", { name: "Play the desk radio" });
      const power = page.getByRole("button", { name: "Radio power switch" });
      const label = page.locator(".radio-station:visible");
      await radio.click();
      await expect(power).toHaveAttribute("aria-pressed", "true");
      await expect(label).toHaveText("CH 1 · Test FM");
      await page.getByRole("button", { name: "Next radio channel" }).click();
      await expect(label).toHaveText("CH 2 · Kerala Waves");
      await page.getByRole("button", { name: "Next radio channel" }).click();
      await expect(label).toHaveText("CH 1 · Test FM");

      // The radio mute is its own; the monitor speaker does not touch it.
      const mute = page.getByRole("button", { name: "Mute the radio" });
      await mute.click();
      await expect(mute).toHaveAttribute("aria-pressed", "true");
      await expect(label).toContainText("muted");
      await mute.click();
      await expect(mute).toHaveAttribute("aria-pressed", "false");

      // It keeps playing while you go back to the monitor.
      await page
        .getByRole("button", {
          name: width === 390 ? "Back to screen" : "Zoom in",
          exact: true,
        })
        .click();
      await expect(page.locator("html")).toHaveAttribute(
        "data-camera",
        "close",
      );
      await page.getByRole("button", { name: roomButton, exact: true }).click();
      await expect(power).toHaveAttribute("aria-pressed", "true");

      // Clicking the radio again keeps it playing; only the switch turns it off.
      await radio.click();
      await expect(power).toHaveAttribute("aria-pressed", "true");
      await power.click();
      await expect(power).toHaveAttribute("aria-pressed", "false");
      await expect(label).toHaveCount(0);
      // Any knob wakes it back up.
      await page.getByRole("button", { name: "Next radio channel" }).click();
      await expect(power).toHaveAttribute("aria-pressed", "true");
      await power.click();
      await expect(power).toHaveAttribute("aria-pressed", "false");
    },
  );
}

for (const width of [390, 1440]) {
  test(
    "the paper on the desk sends a handwritten note at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      let sent = "";
      await page.route("https://ntfy.sh/**", (route) => {
        sent = route.request().postData() ?? "";
        return route.fulfill({ json: {} });
      });
      await gotoScreen(page);
      await page
        .getByRole("button", {
          name: width === 390 ? "View room" : "Zoom out",
          exact: true,
        })
        .click();
      await page.getByRole("button", { name: "Write Mirzah a note" }).click();
      const pad = page.getByRole("dialog", { name: "Write Mirzah a note" });
      await expect(pad).toBeVisible();
      await page.keyboard.type("Hello from the desk");
      await expect(pad.locator(".ink")).toHaveCount(19);
      await pad.getByPlaceholder("your name or email").fill("Asha");
      await pad.getByRole("button", { name: "Seal & send" }).click();
      await expect(pad).toContainText("Sealed and sent");
      expect(sent).toContain("Hello from the desk");
      expect(sent).toContain("Asha");
      await expect(pad).toHaveCount(0, { timeout: 5000 });
    },
  );
}

for (const width of [390, 1440]) {
  test(
    "the blue book leaves the shelf and opens only for its code at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.goto("/");
      await expect(page.locator("html")).not.toHaveAttribute(
        "data-loading",
        "",
      );
      if (width === 390)
        await page
          .getByRole("button", { name: "View room", exact: true })
          .click();
      const shelf = page.getByRole("button", { name: "Open the blue book" });
      // One click does nothing: the book is a secret.
      await shelf.click();
      await page.waitForTimeout(500);
      await expect(shelf).toHaveAttribute("data-out", "false");
      await shelf.dblclick();
      await expect(shelf).toHaveAttribute("data-out", "true");
      const book = page.getByRole("dialog", { name: "The blue book" });
      const code = book.getByLabel("Book code");
      await code.fill("ABCD");
      await expect(book).toContainText("Not quite");
      await expect(book.getByRole("img")).toHaveCount(0);
      await expect(code).toHaveValue("");
      await code.fill("rifa");
      const photo = book.getByRole("img", {
        name: "A photo kept inside the book",
      });
      await expect(photo).toBeVisible();
      expect(
        await photo.evaluate((el) => getComputedStyle(el).backgroundImage),
      ).toContain("blob:");
      await expect(book.locator(".book")).toHaveAttribute("data-stage", "open");
      // There is no close button: tapping anywhere around the book puts it back.
      await page.mouse.click(6, 300);
      // The cover swings shut before the book flies back.
      await expect(book.locator(".book")).toHaveAttribute(
        "data-stage",
        "closing",
      );
      // The slot stays empty until the book is back on the shelf.
      await expect(book).toHaveCount(0);
      await expect(shelf).toHaveAttribute("data-out", "false");
    },
  );
}
