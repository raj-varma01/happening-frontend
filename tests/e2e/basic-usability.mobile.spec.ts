import { test, expect } from "@playwright/test";

test("public discovery remains usable on a mobile viewport", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/events");
  await expect(page.getByRole("heading", { name: "Browse Events" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Apply Filters" })).toBeVisible();
  expect(errors).toEqual([]);
});
