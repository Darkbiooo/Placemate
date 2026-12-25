import { expect, test } from "@playwright/test";

test.describe("Authentication & Role-Based Access Control", () => {
  test("redirects unauthenticated users from protected dashboards to /login", async ({ page }) => {
    await page.goto("/student/dashboard");
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/recruiter/jobs");
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/admin/users");
    await expect(page).toHaveURL(/\/login/);
  });

  test("student can sign in and is blocked from admin routes", async ({ page }) => {
    await page.goto("/login");
    await page.fill("#email", "student@placemate.edu");
    await page.fill("#password", "Password123!");
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/\/student\/dashboard/);

    await page.goto("/admin/users");
    await expect(page).toHaveURL(/\/student\/dashboard/);
  });
});
