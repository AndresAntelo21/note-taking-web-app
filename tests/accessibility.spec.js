import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("WCAG checks for accounts, notebook, dialogs and preferences", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  async function audit(view) {
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const issues = violations.map((v) => [
      v.id,
      v.nodes.map((n) => n.target.join(" ")),
      v.nodes[0].failureSummary,
    ]);
    if (issues.length) console.log(view, JSON.stringify(issues));
    expect.soft(issues, view).toEqual([]);
  }
  await page.goto("/login");
  await audit("Login");
  await page.goto("/signup");
  await audit("Signup");
  await page.fill("[name=email]", "audit@example.org");
  await page.fill("[name=password]", "example-password");
  await page.click("form .primary");
  await page.waitForSelector(".card");
  await audit("Notes");
  await page.click("#actions [data-action=delete]");
  await audit("Delete");
  await page.keyboard.press("Escape");
  await page.click("header [data-go=settings]");
  await audit("Settings");
  await page.click("[data-setting=password]");
  await audit("Password");
  await page.click("[data-setting=color]");
  await page.click("[value=dark]");
  await page.click("#preferences .primary");
  await page.setViewportSize({ width: 375, height: 667 });
  await page.click("nav [data-go=home]");
  await audit("Mobile dark");
});
