import { expect, test } from "@playwright/test";
import { getVisitorLetter } from "../src/lib/api/visitor-letter";
import { gotoScreen } from "./helpers";

for (const width of [1440]) {
  test(
    "the ejected disk opens Mirzah’s monochrome letter at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await gotoScreen(page);
      await expect(page.locator("html")).toHaveAttribute(
        "data-camera",
        "close",
      );
      const disk = page.getByRole("button", {
        name: "Read the letter on the floppy disk",
      });
      await page
        .getByRole("button", {
          name: width === 390 ? "View room" : "Zoom out",
          exact: true,
        })
        .click();
      await expect(disk).toBeDisabled();
      await page.getByRole("button", { name: "Eject floppy disk" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-camera", "room");
      await disk.click();
      await expect(page).toHaveURL(/\/letter\/$/);
      await expect(page.locator("html")).toHaveAttribute(
        "data-camera",
        "close",
      );
      const note = getVisitorLetter();
      await expect(page.locator(".visitor-letter h1")).toHaveText(
        note.greeting,
      );
      await expect(page.locator(".visitor-letter p")).toHaveText(
        note.paragraphs,
      );
      await expect(page.locator(".visitor-letter footer strong")).toHaveText(
        note.signature,
      );
      await expect(page.locator(".app-window")).toHaveCSS(
        "filter",
        "grayscale(1)",
      );
      await expect(
        page
          .locator(".visitor-letter > *")
          .evaluateAll((nodes) => nodes.map((el) => el.tagName)),
      ).resolves.toEqual(["H1", "P", "P", "P", "FOOTER"]);
      await page.getByRole("link", { name: "Close window" }).click();
      await page
        .getByRole("button", {
          name: width === 390 ? "View room" : "Zoom out",
          exact: true,
        })
        .click();
      await page.getByRole("button", { name: "Insert floppy disk" }).click();
      await expect(disk).toBeDisabled();
    },
  );
}

test("the floppy drive in the phone camera view opens the letter", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-camera", "close");
  await page.getByRole("button", { name: "View room", exact: true }).click();
  await page
    .getByRole("button", { name: "Read the letter on the floppy disk" })
    .click();
  await expect(page).toHaveURL(/\/letter\/$/);
  await expect(page.locator(".visitor-letter h1")).toHaveText(
    getVisitorLetter().greeting,
  );
});
