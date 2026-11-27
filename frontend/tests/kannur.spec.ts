import { expect, test, type Page } from "@playwright/test";
import { gotoScreen } from "./helpers";

async function enter(page: Page, name: string) {
  await gotoScreen(page, "/arcade/kannur/");
  const game = page.getByRole("region", { name: "Kannur Trip" });
  await game.getByLabel("Your name").fill(name);
  await game
    .getByRole("button", { name: /Start at Kannur Railway Station/ })
    .click();
  return game;
}

test("visitors chat with everyone or privately, and ride the bus to Azhikkal", async ({
  page,
  context,
}) => {
  const asha = await enter(page, "Asha");
  await expect(
    asha.getByText(/Bus stop: Kannur Railway Station/),
  ).toBeVisible();
  const rahul = await enter(await context.newPage(), "Rahul");
  const ben = await enter(await context.newPage(), "Ben");

  // Everyone hears a message to everyone, as a bubble and in the chat.
  await rahul.getByRole("button", { name: /^Chat/ }).click();
  const rahulChat = rahul.getByRole("dialog", { name: "Chat" });
  await expect(rahulChat.getByRole("tab", { name: "Asha" })).toBeVisible();
  await rahulChat.getByLabel("Message everyone").fill("Hi all!");
  await rahulChat.getByRole("button", { name: "Send" }).click();
  await expect(asha.getByText("Hi all!")).toBeVisible();
  await expect(ben.getByText("Hi all!")).toBeVisible();

  // A private message reaches only the person it was sent to.
  await rahulChat.getByRole("tab", { name: "Asha" }).click();
  await rahulChat.getByLabel("Private message").fill("Just for you");
  await rahulChat.getByRole("button", { name: "Send" }).click();
  await asha.getByRole("button", { name: /^Chat/ }).click();
  const ashaChat = asha.getByRole("dialog", { name: "Chat" });
  await ashaChat.getByRole("tab", { name: /Rahul/ }).click();
  await expect(ashaChat.getByText("Just for you")).toBeVisible();
  await ben.getByRole("button", { name: /^Chat/ }).click();
  const benChat = ben.getByRole("dialog", { name: "Chat" });
  await benChat.getByRole("tab", { name: /Rahul/ }).click();
  await expect(benChat.getByText("Just for you")).toHaveCount(0);
  await ashaChat.getByRole("button", { name: "Close chat" }).click();

  // Any bus stop takes you anywhere along the real roads.
  await asha.getByRole("button", { name: "Use" }).click();
  await asha
    .getByRole("dialog", { name: "Choose a bus" })
    .getByRole("button", { name: /Azhikkal Beach/ })
    .click();
  await expect(
    asha.getByText(/On the bus to Azhikkal Beach|Stop: /),
  ).toBeVisible();
  await asha.getByRole("button", { name: /Skip/ }).click();
  await expect(asha.getByText(/Bus stop: Azhikkal Beach/)).toBeVisible();
  // Mirzah lives here: when he is not online he is at home by the beach.
  await expect(asha.getByLabel(/Places visited: \d+ of 19/)).toBeVisible();
});

test("holding a walking key does not select text", async ({ page }) => {
  const game = await enter(page, "Asha");
  const key = game.getByRole("button", { name: "Walk left" });
  expect(await key.evaluate((el) => getComputedStyle(el).userSelect)).toBe(
    "none",
  );
});
