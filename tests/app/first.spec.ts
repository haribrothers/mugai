import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("the page says which Mugai it is, straight from the core", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Mugai" })).toBeVisible();
  await expect(page.getByText(/^Version \d+\.\d+\.\d+ · (Mac|Windows|Linux)$/)).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("without the core it says so, and trying again helps", async ({ page }) => {
  await page.route("**/rpc/app.get", (route) => route.abort());
  await page.goto("/");
  await expect(page.getByRole("alert")).toContainText("no connection");
  await page.unroute("**/rpc/app.get");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText(/^Version /)).toBeVisible();
});
