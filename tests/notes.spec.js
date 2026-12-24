import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (e) => {
    throw e;
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
});
async function create(page, name) {
  await page.click("#create");
  await page.fill("#title", name);
  await page.fill("#tags", "Travel, Personal");
  await page.fill("#content", "My notes");
  await page.click(
    "#editor .primary:visible, .controls>button:last-child:visible",
  );
  await expect(page.locator(".card strong").first()).toHaveText(name);
}
test("guest notes and preferences", async ({ page }) => {
  await page.goto("/");
  await create(page, "Travel journal");
  await page.reload();
  await expect(page.locator("#title")).toHaveValue("Travel journal");
  await page.click("#actions [data-action=archive]");
  await page.click("#confirm");
  await page.click("#side [data-go=archive]");
  await page.click("#actions [data-action=restore]");
  await page.fill("input[type=search]", "Travel journal");
  await expect(page.locator(".card")).toHaveCount(1);
  await page.click("#actions [data-action=delete]");
  await page.click("#confirm");
  await expect(page.locator(".card")).toHaveCount(0);
  await page.click("header [data-go=settings]");
  await page.click("[value=dark]");
  await page.click("#preferences .primary");
  await expect(page.locator("body")).toHaveAttribute("data-theme", "dark");
});
test("account notes survive sign out and new password", async ({ page }) => {
  await page.goto("/signup");
  await page.fill("[name=email]", "tester@example.com");
  await page.fill("[name=password]", "samplePassword123");
  await page.click(".primary");
  await expect(page.locator("#create")).toBeVisible();
  await create(page, "Private");
  await expect(page.locator("#toast")).toContainText("saved");
  await page.click("header [data-go=settings]");
  await page.click("[data-setting=password]");
  for (const [i, v] of [
    "samplePassword123",
    "changedPassword123",
    "changedPassword123",
  ].entries())
    await page.fill("[name=pw" + i + "]", v);
  await page.click("#preferences .primary");
  await expect(page.locator("#toast")).toContainText("Password changed");
  await page.click("[data-account=logout]");
  await page.waitForURL("**/login");
  await page.fill("[name=email]", "tester@example.com");
  await page.fill("[name=password]", "changedPassword123");
  await page.click(".primary");
  await expect(page.locator("#title")).toHaveValue("Private");
});
for (const width of [768, 375])
  test("responsive " + width, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: width === 768 ? 1024 : 812 });
    await page.goto("/");
    await page.click(".card");
    await expect(page.locator("#title")).toBeVisible();
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    await page.click(".controls [data-back]");
    await create(page, "Mobile");
    await page.click("nav [data-go=tag]");
    await page.click("#items .row");
    await expect(page.locator(".card").first()).toBeVisible();
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
  });
test("protect unsaved edits and respect cancellation", async ({ page }) => {
  await page.goto("/");
  await page.fill("#title", "Unsaved");
  await page.locator(".card").nth(1).click();
  await expect(page.locator("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#title")).toHaveValue("Unsaved");
  await page.fill("input[type=search]", "Japan");
  await page.click("#confirm");
  await expect(page.locator("#title")).toHaveValue("Japan Travel Planning");
});
test("account storage rejects anonymous writes", async ({ request }) => {
  const response = await request.put("/api/notebook", { data: { notes: [] } });
  expect(response.status()).toBe(401);
});
test("Figma desktop layout and motion settle", async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector(".card");
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      document.getAnimations().map((a) => a.finished.catch(() => {})),
    );
  });
  for (const [selector, x, y, width, height] of [
    ["#title", 586, 101, 540, 29],
    [".card", 304, 158, 242, 110],
    ["#search", 1050, 18.5, 300, 44],
    ["#editor footer", 586, 839, 540, 41],
  ]) {
    expect(await page.locator(selector).first().boundingBox()).toEqual({
      x,
      y,
      width,
      height,
    });
  }
});
test("account screens match the desktop frames and work on mobile", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [route, height] of [
    ["login", 623],
    ["signup", 646],
    ["reset", 476],
  ]) {
    await page.goto("/" + route);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator(".account")).toBeVisible();
    expect((await page.locator(".account").boundingBox()).height).toBe(height);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  for (const route of ["login", "signup", "forgot", "reset"]) {
    await page.goto("/" + route);
    await expect(page.locator(".account .primary")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(375);
  }
});
test("the Notes feather is the favicon across routes", async ({ page }) => {
  for (const route of ["/", "/login", "/signup", "/reset", "/forgot"]) {
    await page.goto(route);
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute(
      "href",
      "/favicon.svg",
    );
  }
  const result = await page.evaluate(async () => {
    const image = new Image();
    image.src = "/favicon.svg";
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 28;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, 0, 0);
    const data = ctx.getImageData(0, 0, 28, 28).data;
    return [
      image.naturalWidth,
      image.naturalHeight,
      data.some(
        (v, i) =>
          i % 4 === 3 &&
          v === 255 &&
          data[i - 3] === 51 &&
          data[i - 2] === 92 &&
          data[i - 1] === 255,
      ),
    ];
  });
  expect(result).toEqual([28, 28, true]);
});
test("mobile tags, draft and settings match the light frames", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.click("nav [data-go=tag]");
  await page.click("#items [data-tag=Dev]");
  await expect(page.locator(".tag-back")).toBeVisible();
  await page.click(".tag-back");
  await page.click("#create");
  await expect(page.locator("#tags")).toBeVisible();
  expect(
    await page
      .locator("#tags")
      .evaluate((el) => el.scrollHeight <= el.clientHeight),
  ).toBe(true);
  await page.click(".controls [data-back]");
  await page.click("nav [data-go=settings]");
  await page.click("[data-setting=color]");
  expect(
    await page.locator("#preferences>label").first().boundingBox(),
  ).toEqual({ x: 16, y: 185, width: 343, height: 72 });
});
test("login inline validation", async ({ page }) => {
  await page.goto("/login");
  await page.fill("[name=email]", "email@examplecom");
  await page.fill("[name=password]", "notarealpassword");
  await page.click(".primary");
  await expect(page.locator("#email-error")).toBeVisible();
  await page.fill("[name=email]", "test@example.com");
  await expect(page.locator("#email-error")).toBeHidden();
});
test("auth cards stay centered and transition between the dark Figma states", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: width === 375 ? 812 : 1024 });
    await page.goto("/login");
    await page.evaluate(() => document.fonts.ready);
    for (const route of ["login", "signup"]) {
      const card = page.locator(".account");
      const checkLayout = async (expectedHeight) => {
        await card.evaluate(async (node) => {
          getComputedStyle(node).width;
          await Promise.all(
            node
              .getAnimations({ subtree: true })
              .map((a) => a.finished.catch(() => {})),
          );
        });
        const rect = await card.boundingBox();
        expect(rect.height).toBe(expectedHeight);
        expect(rect.x + rect.width / 2).toBe(width / 2);
        expect(rect.y + rect.height / 2).toBe(page.viewportSize().height / 2);
      };
      const focused =
        route === "signup"
          ? width === 375
            ? 665
            : 646
          : width === 375
            ? 624
            : 623;
      await page.locator("[name=email]").focus();
      await checkLayout(focused);
      await page.locator(".primary").hover();
      await checkLayout(focused);
      await page.locator("[data-eye]").click();
      await checkLayout(route === "login" ? 624 : focused);
      const mark = page.locator("#google i");
      await expect(mark).toHaveCSS("background-color", "rgb(255, 255, 255)");
      await expect(mark).toHaveCSS("mask-image", /icon-google/);
      await expect(page.locator("#google")).toHaveCSS("opacity", "1");
      await page.locator(".switch a").click();
      await page.waitForURL(route === "login" ? "**/signup" : "**/login");
      await page.evaluate(async () => {
        await document.fonts.ready;
        await document.activeViewTransition?.finished;
      });
    }
  }
});
test("mobile lists scroll independently and keep the create button accessible", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.waitForSelector(".card");
  const scroll = page.locator("#entries");
  await scroll.evaluate((el) => (el.scrollTop = el.scrollHeight));
  expect(await scroll.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await expect(page.locator(".card").last()).toBeInViewport();
  await expect(page.locator("#create")).toBeInViewport();
  await page.click("nav [data-go=archive]");
  expect(await scroll.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(
    0,
  );
});
test("archived search result and return to mobile results", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.click("nav [data-go=settings]");
  await page.click("[data-setting=color]");
  await page.click("[value=dark]");
  await page.click("#preferences .primary");
  await page.click("#dismiss");
  await page.click("nav [data-go=search]");
  await page.fill("input[type=search]", "Dev");
  await page
    .getByText("TypeScript Migration Guide", { exact: true })
    .first()
    .click();
  await expect(page.locator("#status")).toBeVisible();
  expect((await page.locator("aside").boundingBox()).height).toBe(54);
  expect((await page.locator("#title").boundingBox()).y).toBe(73);
  await page.click(".controls [data-back]");
  await expect(page.locator(".card.selected")).toContainText(
    "TypeScript Migration Guide",
  );
  expect((await page.locator("h1").boundingBox()).y).toBe(98);
});
test("desktop dialog and settings actions align to whole pixels", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
  await page.goto("/");
  await page.waitForSelector(".card");
  await page.evaluate(() => document.fonts.ready);
  await page.click("#actions [data-action=delete]");
  expect(await page.locator("dialog").boundingBox()).toEqual({
    x: 500,
    y: 363,
    width: 440,
    height: 175,
  });
  await page.keyboard.press("Escape");
  await page.click("header [data-go=settings]");
  expect(await page.locator("#preferences .primary").boundingBox()).toEqual({
    x: 958,
    y: 457,
    width: 132,
    height: 41,
  });
});
