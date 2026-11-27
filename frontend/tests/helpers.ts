import { expect, type Page } from "@playwright/test";

// The site wakes on the whole room; most tests are about the desktop on the
// screen, so this loads a page and settles the camera on the monitor.
export async function gotoScreen(page: Page, path = "/") {
  await page.goto(path);
  const root = page.locator("html");
  await expect(root).not.toHaveAttribute("data-loading", "");
  // A bare click event, so the test does not count as the visitor's first
  // gesture (which starts the room's ambient sound).
  if ((await root.getAttribute("data-camera")) !== "close")
    await page
      .getByRole("button", { name: "Move closer to the TV" })
      .dispatchEvent("click");
  await expect(root).toHaveAttribute("data-camera", "close");
  await expect(root).not.toHaveAttribute("data-scene", "");
}
