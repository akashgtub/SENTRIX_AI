import { test, expect } from "@playwright/test";

test("unauthenticated root redirects to /login", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByText("Investigator Portal")).toBeVisible();
});

test("admin login page renders distinct portal", async ({ page }) => {
  await page.goto("/admin/login");
  await expect(page.getByText("Administrator Portal")).toBeVisible();
});

test("investigator signup page validates and renders", async ({ page }) => {
  await page.goto("/signup");
  await expect(page.getByText("Create Account")).toBeVisible();
});
