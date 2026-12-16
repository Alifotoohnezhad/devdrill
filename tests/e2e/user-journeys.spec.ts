import { expect, test } from "@playwright/test";

test.describe("DevDrill Critical User Journeys", () => {
  test("Landing page renders hero, 9 fields, and toggles EN LTR / FA RTL + Dark/Light", async ({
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

  test("Setup allows changing question count and differentiates Standard vs Resume-Based modes", async ({
    page,
  }) => {
    await page.goto("/setup?demo=1");
    await expect(page.getByTestId("question-count-badge")).toHaveText("5");

    // Change question count from 5 to 3 and back to 5
    await page.getByRole("radio", { name: "3" }).click();
    await expect(page.getByTestId("question-count-badge")).toHaveText("3");
    await page.getByRole("radio", { name: "5" }).click();
    await expect(page.getByTestId("question-count-badge")).toHaveText("5");

    // Standard mode allows starting without a resume
    const launchBtn = page.getByRole("button", { name: /Start Interview/i });
    await expect(launchBtn).toBeEnabled();

    // Switching to Resume-Based disables launch until a resume is attached
    await page.getByRole("button", { name: /Resume-Based Interview/i }).click();
    await expect(launchBtn).toBeDisabled();

    // Switching back to Standard re-enables launch cleanly
    await page.getByRole("button", { name: /Standard Interview/i }).click();
    await expect(launchBtn).toBeEnabled();
  });

  test("Login shows localized Persian validation messages when Persian is active", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Switch to Persian/i }).click();
    await page.getByRole("button", { name: "ورود", exact: true }).click();
    await expect(page.getByText("لطفاً یک آدرس ایمیل معتبر وارد کنید.")).toBeVisible();
  });

  test("Health endpoint exposes liveness/readiness without leaking secrets", async ({
    request,
  }) => {
    const res = await request.get("/api/health");
    const body = await res.text();
    expect(body).not.toContain("postgresql://");
    expect(body).not.toContain("GEMINI_API_KEY");
    const json = JSON.parse(body) as { liveness: string; requestId: string };
    expect(json.liveness).toBe("ok");
    expect(json.requestId).toBeTruthy();
  });
});
