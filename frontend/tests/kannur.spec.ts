import { expect, test } from "@playwright/test";
import { gotoScreen } from "./helpers";

test("two visitors at Kannur station meet, chat, and ride the bus to Azhikkal", async ({
  page,
  context,
}) => {
  const enter = async (p: typeof page, name: string) => {
    await gotoScreen(p, "/arcade/kannur/");
    const game = p.getByRole("region", { name: "Kannur Trip" });
    await game.getByLabel("Your name").fill(name);
    await game
      .getByRole("button", { name: /Start at Kannur Railway Station/ })
      .click();
    return game;
  };
  const asha = await enter(page, "Asha");
  // Nobody else is here yet, so there is no one to talk to.
  await expect(
    asha.getByLabel("Say something to visitors nearby"),
  ).toBeDisabled();
  await expect(
    asha.getByText(/Bus stop: Kannur Railway Station/),
  ).toBeVisible();

  const other = await context.newPage();
  const rahul = await enter(other, "Rahul");
  const say = rahul.getByLabel("Say something to visitors nearby");
  await expect(say).toBeEnabled();
  await expect(say).toHaveAttribute("placeholder", /Asha/);
  await say.fill("Hi Asha!");
  await rahul.getByRole("button", { name: "Say" }).click();
  await expect(asha.getByText("Hi Asha!")).toBeVisible();

  await asha.getByRole("button", { name: "Use" }).click();
  const buses = asha.getByRole("dialog", { name: "Choose a bus" });
  await buses.getByRole("button", { name: /Azhikkal Beach/ }).click();
  await expect(asha.getByText(/On the bus to Azhikkal Beach/)).toBeVisible();
  await asha.getByRole("button", { name: /Skip ride/ }).click();
  await expect(asha.getByText(/Bus stop: Azhikkal Beach/)).toBeVisible();
  await expect(asha.getByLabel(/Places visited: \d+ of 19/)).toBeVisible();
});
