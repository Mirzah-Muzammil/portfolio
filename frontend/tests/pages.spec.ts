import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { getPortfolio } from "../src/lib/api/portfolio";
import { gotoScreen } from "./helpers";
const data = getPortfolio();

async function order(page: Page, selectors: string[]) {
  const actual = await page
    .locator(selectors.join(","))
    .evaluateAll(
      (nodes, selectors) =>
        nodes.map((node) =>
          selectors.find((selector) => node.matches(selector)),
        ),
      selectors,
    );
  expect(actual).toEqual(selectors);
}
test("home renders typed data between shortcuts and taskbar", async ({
  page,
}) => {
  await page.goto("/");
  await order(page, [".desktop-icons", ".wallpaper", ".taskbar"]);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(data.name);
  await expect(page.locator(".type-line")).toHaveAttribute(
    "aria-label",
    data.intro,
  );
  await expect(
    page.getByRole("link", { name: "CV", exact: true }),
  ).toHaveAttribute("href", data.cv);
});
test("work index shows every supplied project in order", async ({ page }) => {
  await page.goto("/work/");
  await order(page, [
    ".titlebar",
    ".path",
    ".project-grid",
    ".window-status",
    ".taskbar",
  ]);
  await expect(page.locator(".project-tile strong")).toHaveText(
    data.projects.map((p) => p.title),
  );
  await page.locator(".window-body").evaluate((e) => (e.scrollTop = 250));
  expect(
    await page.locator(".window-body").evaluate((e) => e.scrollTop),
  ).toBeGreaterThan(200);
  const max = page.getByRole("button", { name: "Maximize window" });
  await max.click();
  await expect(page.locator(".app-window")).toHaveClass(/maximized/);
  await page.getByRole("button", { name: "Restore window" }).click();
  await page.getByRole("link", { name: "Close window" }).click();
  await expect(page).toHaveURL(/\/$/);
});
test("about shows biography, process and FAQs in order", async ({ page }) => {
  await page.goto("/about/");
  await order(page, [
    ".about-columns",
    ".portrait",
    ".wizard",
    ".faq:first-of-type",
  ]);
  await expect(page.locator(".about-columns p").first()).toHaveText(
    data.bio[0],
  );
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.locator(".wizard h3")).toHaveText(data.process[1].title);
  await page.getByText(data.faq[0].question, { exact: true }).click();
  await expect(page.getByText(data.faq[0].answer)).toBeVisible();
});
test("services pass the selected service to the contact form", async ({
  page,
}) => {
  await page.goto("/services/");
  await expect(page.locator(".service-row h2")).toHaveText(
    data.services.map((s) => s.title),
  );
  await page.locator(".service-row a").first().click();
  await expect(
    page.getByRole("combobox", { name: "About", exact: true }),
  ).toHaveValue(data.services[0].title);
});
test("contact shows supplied recipient, fields and editable email draft", async ({
  page,
}) => {
  await page.goto("/contact/");
  await order(page, [
    ".titlebar",
    ".path",
    ".composer",
    "aside",
    ".window-status",
  ]);
  await expect(page.locator(".form-line strong")).toHaveText(data.name);
  await expect(page.getByRole("link", { name: data.email })).toHaveAttribute(
    "href",
    "mailto:" + data.email,
  );
  await page.getByLabel("From", { exact: true }).fill("Tester");
  await page.getByLabel("Email", { exact: true }).fill("test@example.org");
  await page
    .getByRole("combobox", { name: "About", exact: true })
    .selectOption(data.services[0].title);
  await page
    .getByLabel("Message", { exact: true })
    .fill("Please tell me more.");
  await page.getByRole("button", { name: "Open email draft" }).click();
  await expect(
    page.getByRole("link", { name: "Reopen draft" }),
  ).toHaveAttribute("href", /Please%20tell%20me%20more/);
});
test("Experience opens from the desktop and lists the roles from the CV", async ({
  page,
}) => {
  await gotoScreen(page);
  await page
    .getByRole("navigation", { name: "Desktop shortcuts" })
    .getByRole("link", { name: "Experience" })
    .click();
  await expect(page).toHaveURL(/\/experience\/$/);
  await order(page, [
    ".titlebar",
    ".path",
    ".career-list",
    ".window-status",
    ".taskbar",
  ]);
  await expect(page.locator(".career-list h2")).toHaveText(
    data.experience.map((job) => job.company),
  );
  await expect(page.locator(".career-dates")).toHaveText(
    data.experience.map((job) => job.period),
  );
  await expect(
    page.getByRole("link", { name: "Open full CV" }),
  ).toHaveAttribute("href", data.cv);
  await expect(page.getByRole("link", { name: "Journal" })).toHaveCount(0);
});
for (const project of data.projects)
  test("project detail: " + project.slug, async ({ page }) => {
    await page.goto("/work/" + project.slug + "/");
    await order(page, [".background-window", ".detail-window", ".taskbar"]);
    const win = page.locator(".detail-window");
    await expect(win.locator("h1")).toHaveText(project.title);
    await expect(win.locator(".lead")).toHaveText(project.summary);
    await win.locator(".cover").first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    if (project.gallery.length > 1) {
      await page.keyboard.press("ArrowRight");
      await expect(page.getByRole("dialog").getByRole("img")).toHaveAttribute(
        "alt",
        project.gallery[1].caption,
      );
    }
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await win.getByRole("link", { name: "Close window" }).click();
    await expect(page).toHaveURL(/\/work\/$/);
  });
test("monitor power, keyboard wake, camera and ambient audio", async ({
  page,
}) => {
  await gotoScreen(page);
  await page.locator(".case-power button").click();
  await expect(page.locator(".screen-content")).toHaveAttribute("inert", "");
  await page.keyboard.press("k");
  await expect(page.locator(".screen-content")).not.toHaveAttribute(
    "inert",
    "",
  );
  await page.getByRole("button", { name: "Zoom out" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-camera", "room");
  await page.locator(".physical-power").click();
  await expect(page.locator("html")).toHaveAttribute("data-power", "off");
  await page.locator(".physical-power").click();
  await page.keyboard.press("Equal");
  await expect(page.locator("html")).toHaveAttribute("data-camera", "close");
  await page.locator(".sound").click();
  await expect(page.locator(".sound")).toHaveAttribute("aria-pressed", "false");
  await page.reload();
  await page
    .getByRole("button", { name: "Move closer to the TV" })
    .dispatchEvent("click");
  await page.locator(".sound").click();
  await expect(page.locator(".sound")).toHaveAttribute("aria-pressed", "true");
});
for (const [width, height] of [
  [390, 844],
  [768, 1024],
  [1024, 768],
  [320, 640],
]) {
  test("responsive shortcuts and navigation at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await gotoScreen(page);
    for (const selector of [".shortcut", ".sound", ".clock"]) {
      for (const item of await page.locator(selector).all()) {
        const rect = await item.boundingBox();
        expect(rect).not.toBeNull();
        expect(rect!.x).toBeGreaterThanOrEqual(0);
        expect(rect!.x + rect!.width).toBeLessThanOrEqual(width);
      }
    }
    await page
      .getByRole("navigation", { name: "Desktop shortcuts" })
      .getByRole("link", { name: "Work", exact: true })
      .click();
    await expect(page.locator(".project-grid")).toBeVisible();
    await page.locator(".project-tile").first().click();
    await expect(page.locator(".detail-window h1")).toHaveText(
      data.projects[0].title,
    );
  });
}
test("drag, double-click maximize and restore a title bar", async ({
  page,
}) => {
  await page.goto("/work/");
  await expect(page.locator("html")).toHaveAttribute("data-camera", "close");
  const bar = page.locator(".titlebar");
  const before = (await bar.boundingBox())!;
  await page.mouse.move(before.x + 60, before.y + 15);
  await page.mouse.down();
  await page.mouse.move(before.x + 110, before.y + 35, { steps: 5 });
  await page.mouse.up();
  const moved = (await bar.boundingBox())!;
  expect(Math.abs(moved.x - before.x - 50)).toBeLessThan(2);
  await bar.dblclick({ position: { x: 60, y: 15 } });
  await expect(page.locator(".app-window")).toHaveClass(/maximized/);
  await bar.dblclick({ position: { x: 60, y: 15 } });
  expect((await bar.boundingBox())!.x).toBeCloseTo(moved.x, 0);
});
test("the eyes open on the room and the camera moves only when asked", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-eyes", "opening", { timeout: 6000 });
  await expect(root).toHaveAttribute("data-camera", "room");
  await expect(root).not.toHaveAttribute("data-eyes", { timeout: 6000 });
  // Waking up does not fly to the monitor.
  await expect(root).toHaveAttribute("data-camera", "room");
  expect(Math.round((await page.locator(".screen").boundingBox())!.width)).toBe(
    489,
  );
  await page.getByRole("button", { name: "Move closer to the TV" }).click();
  expect(
    await root.evaluate((e) => getComputedStyle(e).transitionDuration),
  ).toContain("0.95s");
  await expect
    .poll(async () =>
      Math.round((await page.locator(".screen").boundingBox())!.width),
    )
    .toBe(1123);
  expect((await page.locator(".screen").boundingBox())!.height).toBeCloseTo(
    790,
    0,
  );
  await page.getByRole("button", { name: "Zoom out" }).click();
  await expect
    .poll(async () =>
      Math.round((await page.locator(".screen").boundingBox())!.width),
    )
    .toBe(489);
  await page.getByRole("button", { name: "Monitor power switch" }).click();
  expect(
    await page
      .locator(".screen-content")
      .evaluate((e) => getComputedStyle(e).animationDuration),
  ).toBe("2.6s");
  await page.keyboard.press("z");
  expect(
    await page
      .locator(".screen-content")
      .evaluate((e) => getComputedStyle(e).animationDuration),
  ).toBe("1.9s");
});
