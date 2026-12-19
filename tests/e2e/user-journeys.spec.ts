import { expect, test } from "@playwright/test";

test.describe("DevDrill Critical User Journeys", () => {
  test("Landing page renders hero and toggles EN LTR / FA RTL + Dark/Light", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByText("DevDrill").first()).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.getByRole("button", { name: /Switch to Persian/i }).click();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");

    await page.getByRole("button", { name: /Switch to light mode/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });

  test("Setup enforces empty mandatory selections, allows Skill Studio + count changes, and enforces Resume-Based guard", async ({
    page,
  }) => {
    await page.goto("/setup?demo=1");

    // Starts completely empty and disabled until mandatory choices are made
    const launchBtn = page.getByRole("button", { name: /Start Interview/i });
    await expect(launchBtn).toBeDisabled();
    await expect(page.getByTestId("question-count-required-badge")).toBeVisible();

    // Open Skill Studio, pick a skill, and confirm
    await page.getByTestId("open-skill-studio-btn").click();
    const skillModal = page.getByRole("dialog");
    await expect(skillModal).toBeVisible();
    await skillModal.getByRole("button", { name: /React/i }).first().click();
    await skillModal.getByRole("button", { name: /Confirm/i }).click();

    // Choose Experience Level (Mid-Level)
    await page.getByRole("radio", { name: /Mid-Level/i }).click();

    // Choose Question Count (3 -> 5) and verify dynamic duration badge updates
    await page.getByRole("radio", { name: /3/ }).click();
    await expect(page.getByTestId("question-count-badge")).toContainText("10");
    await page.getByRole("radio", { name: /5/ }).click();
    await expect(page.getByTestId("question-count-badge")).toContainText("20");

    // Standard mode now enables Launch without a resume
    await expect(launchBtn).toBeEnabled();

    // Switching to Resume-Based disables Launch until a resume is attached
    await page.getByRole("button", { name: /Resume-Based Interview/i }).click();
    await expect(launchBtn).toBeDisabled();

    // Switching back to Standard re-enables Launch cleanly
    await page.getByRole("button", { name: /Standard Interview/i }).click();
    await expect(launchBtn).toBeEnabled();
  });

  test("Login/Register 3D cube switches cleanly and shows localized Persian validation", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Switch to Persian/i }).click();
    await page.getByRole("button", { name: "ورود", exact: true }).click();
    await expect(
      page.getByText("لطفاً یک آدرس ایمیل معتبر وارد کنید."),
    ).toBeVisible();

    // Switch to Register via persistent 3D cube layout
    await page.getByRole("link", { name: /ایجاد حساب/i }).click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(page.locator(".auth-cube-stage")).toHaveAttribute(
      "data-mode",
      "register",
    );
  });

  test("Health endpoint exposes liveness/readiness without leaking secrets and blocks cross-origin CSRF POST", async ({
    request,
  }) => {
    const res = await request.get("/api/health");
    const body = await res.text();
    expect(body).not.toContain("postgresql://");
    expect(body).not.toContain("GEMINI_API_KEY");
    const json = JSON.parse(body) as { liveness: string; requestId: string };
    expect(json.liveness).toBe("ok");
    expect(json.requestId).toBeTruthy();

    // Cross-origin CSRF mutation attempt must be rejected with 403
    const csrfRes = await request.post("/api/auth/logout", {
      headers: {
        Origin: "https://evil.example",
        "Sec-Fetch-Site": "cross-site",
      },
    });
    expect(csrfRes.status()).toBe(403);
  });
});
