import { test, expect } from "@playwright/test";

test.describe("Authentication & Portal Separation", () => {
  test("unauthenticated root redirects to /login", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText("Investigator Portal")).toBeVisible();
  });

  test("invalid credentials show error", async ({ page }) => {
    await page.goto("/login");
    await page.getByPlaceholder("investigator@sentrix.ai").fill("investigator@sentrix.ai");
    await page.getByPlaceholder("••••••••").fill("WrongPassword!");
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page.getByText(/Invalid email or password/i)).toBeVisible();
  });

  test("admin login, dashboard access, and logout", async ({ page }) => {
    await page.goto("/admin/login");
    await expect(page.getByText("Administrator Portal")).toBeVisible();
    await page.getByPlaceholder("admin@sentrix.ai").fill("admin@sentrix.ai");
    await page.getByPlaceholder("••••••••").fill("AdminPass123!");
    await page.getByRole("button", { name: /Sign In to Admin Console/i }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: "Admin Control Center" })).toBeVisible();

    await page.getByRole("button", { name: "Logout" }).click();
    await expect(page).toHaveURL(/\/login/);
  });

  test("investigator login, dashboard access, and logout", async ({ page }) => {
    await page.goto("/login");
    await page.getByPlaceholder("investigator@sentrix.ai").fill("investigator@sentrix.ai");
    await page.getByPlaceholder("••••••••").fill("InvestigatorPass123!");
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page).toHaveURL(/\/app$/);

    await page.getByRole("button", { name: "Logout" }).click();
    await expect(page).toHaveURL(/\/login/);
  });

  test("investigator signup creates pending account", async ({ page }) => {
    const uniqueEmail = `e2e.inv.${Date.now()}@sentrix.ai`;
    await page.goto("/signup");
    await page.getByPlaceholder("Alex Mercer").fill("E2E Investigator");
    await page.getByPlaceholder("alex.mercer@agency.gov").fill(uniqueEmail);
    await page.getByPlaceholder("••••••••").first().fill("StrongPass123");
    await page.getByPlaceholder("••••••••").nth(1).fill("StrongPass123");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: /Register Investigator Account/i }).click();
    await expect(page.getByText(/Pending Approval/i)).toBeVisible();
  });
});

test.describe("Investigator & Admin Workflows + Security", () => {
  test("investigator can run orchestration workflow and see COMPLETED + PDF", async ({ page }) => {
    await page.goto("/login");
    await page.getByPlaceholder("investigator@sentrix.ai").fill("investigator@sentrix.ai");
    await page.getByPlaceholder("••••••••").fill("InvestigatorPass123!");
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page).toHaveURL(/\/app$/);

    await page.getByRole("link", { name: "Investigations", exact: true }).click();
    await expect(page).toHaveURL(/\/app\/investigations$/);
    await page.getByPlaceholder(/Paste complaint text/i).fill(
      "Suspicious phishing link https://verify-login.example/auth from 198.51.100.44"
    );
    await page.getByRole("button", { name: /Run Orchestration Workflow/i }).click();
    await expect(page.getByText("COMPLETED").first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole("button", { name: "PDF" }).first()).toBeVisible();
  });

  test("investigator cannot access /admin routes or admin APIs", async ({ page, request }) => {
    await page.goto("/login");
    await page.getByPlaceholder("investigator@sentrix.ai").fill("investigator@sentrix.ai");
    await page.getByPlaceholder("••••••••").fill("InvestigatorPass123!");
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page).toHaveURL(/\/app$/);

    await page.goto("/admin/users");
    await expect(page).not.toHaveURL(/\/admin/);

    const unauthPdf = await request.get("http://localhost:8000/api/investigations/INV-2026-001/report/pdf");
    expect(unauthPdf.status()).toBe(401);
  });

  test("admin can view agents and provider health", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByPlaceholder("admin@sentrix.ai").fill("admin@sentrix.ai");
    await page.getByPlaceholder("••••••••").fill("AdminPass123!");
    await page.getByRole("button", { name: /Sign In to Admin Console/i }).click();
    await expect(page).toHaveURL(/\/admin$/);

    await page.getByRole("link", { name: "AI Agent Monitor", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/agents$/);
    await expect(page.getByText("Complaint Intelligence Agent")).toBeVisible();
    await expect(page.getByText("URL Intelligence Agent")).toBeVisible();
  });

  test("investigator can register evidence and verify SHA-256 integrity", async ({ page }) => {
    await page.goto("/login");
    await page.getByPlaceholder("investigator@sentrix.ai").fill("investigator@sentrix.ai");
    await page.getByPlaceholder("••••••••").fill("InvestigatorPass123!");
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page).toHaveURL(/\/app$/);

    await page.getByRole("link", { name: "Investigations", exact: true }).click();
    await expect(page).toHaveURL(/\/app\/investigations$/);

    await page.getByPlaceholder(/Paste raw evidence artifact/i).fill("E2E Forensic Header Sample");
    await page.getByRole("button", { name: /Register Evidence/i }).click();
    await expect(page.getByRole("button", { name: /Verify Hash/i }).first()).toBeVisible();
    await page.getByRole("button", { name: /Verify Hash/i }).first().click();
    await expect(page.getByText(/SHA-256 integrity intact/i)).toBeVisible();
  });

  test("investigator can view correlation graph and filter controls", async ({ page }) => {
    await page.goto("/login");
    await page.getByPlaceholder("investigator@sentrix.ai").fill("investigator@sentrix.ai");
    await page.getByPlaceholder("••••••••").fill("InvestigatorPass123!");
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page).toHaveURL(/\/app$/);

    await page.getByRole("link", { name: "Correlation Graph", exact: true }).click();
    await expect(page).toHaveURL(/\/app\/correlation-graph$/);
    await expect(page.getByLabel("Indicator Type Filter")).toBeVisible();
    await expect(page.getByLabel("Minimum Confidence Filter")).toBeVisible();
  });

  test("investigator can view forensics timeline and filter controls", async ({ page }) => {
    await page.goto("/login");
    await page.getByPlaceholder("investigator@sentrix.ai").fill("investigator@sentrix.ai");
    await page.getByPlaceholder("••••••••").fill("InvestigatorPass123!");
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page).toHaveURL(/\/app$/);

    await page.getByRole("link", { name: "Investigation Timeline", exact: true }).click();
    await expect(page).toHaveURL(/\/app\/timeline$/);
    await expect(page.getByLabel("Timeline Category Filter")).toBeVisible();
    await expect(page.getByLabel("Timeline Sort Order")).toBeVisible();
  });
});
