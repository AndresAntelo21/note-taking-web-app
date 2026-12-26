import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (e) => {
    throw e;
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
});
async function expectFrame(locator, expected) {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  for (const [key, value] of Object.entries(expected))
    expect(Math.abs(box[key] - value), key).toBeLessThanOrEqual(1);
}

async function register(page, email = "member@example.org") {
  await page.goto("/signup");
  await page.fill("[name=email]", email);
  await page.fill("[name=password]", "local-test-123");
  await page.click("form .primary");
  await page.waitForURL("/");
}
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
test("local notes and preferences", async ({ page }) => {
  await register(page);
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
for (const width of [768, 375])
  test("responsive " + width, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: width === 768 ? 1024 : 812 });
    await register(page);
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
  await register(page);
  await page.fill("#title", "Unsaved");
  await page.locator(".card").nth(1).click();
  await expect(page.locator("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#title")).toHaveValue("Unsaved");
  await page.fill("input[type=search]", "Japan");
  await page.click("#confirm");
  await expect(page.locator("#title")).toHaveValue("Japan Travel Planning");
});
test("Figma desktop layout and motion settle", async ({ page }) => {
  await register(page);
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
    await expectFrame(page.locator(selector).first(), {
      x,
      y,
      width,
      height,
    });
  }
});
test("the Notes feather is the favicon", async ({ page }) => {
  await register(page);
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute(
    "href",
    "/favicon.svg",
  );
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
  await register(page);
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
  await expectFrame(page.locator("#preferences>label").first(), {
    x: 16,
    y: 185,
    width: 343,
    height: 72,
  });
});
test("mobile lists scroll independently and keep the create button accessible", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await register(page);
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
  await register(page);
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
  await register(page);
  await page.waitForSelector(".card");
  await page.evaluate(() => document.fonts.ready);
  await page.click("#actions [data-action=delete]");
  await expectFrame(page.locator("dialog"), {
    x: 500,
    y: 363,
    width: 440,
    height: 175,
  });
  await page.keyboard.press("Escape");
  await page.click("header [data-go=settings]");
  await expectFrame(page.locator("#preferences .primary"), {
    x: 958,
    y: 457,
    width: 132,
    height: 41,
  });
});

test("keeps existing notes and settings across reloads without server requests", async ({
  page,
}) => {
  const requests = [];
  page.on("request", (request) => {
    if (["fetch", "xhr"].includes(request.resourceType()))
      requests.push(request.url());
  });
  await register(page);
  await page.evaluate(() =>
    localStorage.setItem(
      "notes-v1:" + localStorage.getItem("notes-active"),
      JSON.stringify({
        notes: [
          {
            title: "Previous note",
            content: "Saved locally",
            tags: ["Test"],
            lastEdited: "2026-01-01T12:00:00Z",
            isArchived: false,
          },
        ],
        theme: "dark",
        font: "NotoSerif",
      }),
    ),
  );
  await page.reload();
  await expect(page.locator("#title")).toHaveValue("Previous note");
  await expect(page.locator("body")).toHaveAttribute("data-theme", "dark");
  await page.click("header [data-go=settings]");
  await expect(page.locator("#entries [data-setting]")).toHaveCount(3);
  await page.click("[data-setting=font]");
  await expect(page.locator("[value=NotoSerif]")).toBeChecked();
  await page.click("[value=Inter]");
  await page.click("#preferences .primary");
  await page.reload();
  await expect(page.locator("#title")).toHaveValue("Previous note");
  expect(
    await page.evaluate(
      () =>
        JSON.parse(
          localStorage.getItem(
            "notes-v1:" + localStorage.getItem("notes-active"),
          ),
        ).font,
    ),
  ).toBe("Inter");
  expect(requests).toEqual([]);
});
test("local signup, logout and login keep profiles separate", async ({
  page,
}) => {
  await register(page);
  await create(page, "First account");
  async function settings(action) {
    await page.click("header [data-go=settings]");
    await page.click("[data-account=" + action + "]");
  }
  async function submit(password) {
    await page.fill("[name=email]", "test@example.org");
    await page.fill("[name=password]", password);
    await page.click("form .primary");
  }
  await settings("logout");
  await page.click('a[href="/signup"]');
  await submit("local-test-123");
  await expect(page.locator(".card").first()).toBeVisible();
  await expect(page.locator(".card")).not.toContainText(["First account"]);
  await create(page, "Account only");
  await settings("logout");
  await submit("wrong-pass");
  await expect(page.locator("[role=alert]")).toContainText("Incorrect");
  await submit("local-test-123");
  await expect(page.locator(".card strong").first()).toHaveText("Account only");
  await page.reload();
  await settings("logout");
  await expect(page).toHaveURL(/login\/?$/);
});

test("visitors must log in even with the old guest URL", async ({ page }) => {
  for (const url of ["/", "/?guest=1"]) {
    await page.goto(url);
    await expect(page).toHaveURL(/login\/?$/);
    await expect(page.locator("h1")).toHaveText("Welcome to Notes");
    await expect(page.locator('a[href*="guest"]')).toHaveCount(0);
  }
  await page.click('a[href="/signup"]');
  await expect(page.locator('a[href*="guest"]')).toHaveCount(0);
});

test("signup reports missing and incomplete credentials", async ({ page }) => {
  await page.goto("/signup");
  const submit = page.locator("form .primary");
  await submit.click();
  await expect(page.locator("#email-error")).toBeVisible();
  await page.fill("[name=email]", "member@example.org");
  await submit.click();
  await expect(page.getByRole("alert")).toHaveText("Please enter a password.");
  await page.fill("[name=password]", "short");
  await submit.click();
  await expect(page.getByRole("alert")).toContainText("at least 8 characters");
  await expect(page).toHaveURL(/signup\/?$/);
});

test("edit an existing note and search its title, tags and body independently", async ({
  page,
}) => {
  await register(page);
  await page.fill("#title", "Lighthouse itinerary");
  await page.fill("#tags", "Coastline");
  await page.fill("#content", "Pack binoculars");
  await page.click("#editor .primary");
  await expect(page.locator(".card strong").first()).toHaveText(
    "Lighthouse itinerary",
  );
  await page.reload();
  await expect(page.locator("#title")).toHaveValue("Lighthouse itinerary");
  await expect(page.locator("#content")).toHaveValue("Pack binoculars");
  for (const term of ["lighthouse", "coastline", "binoculars"]) {
    await page.fill("input[type=search]", term);
    await expect(page.locator(".card")).toHaveCount(1);
    await expect(page.locator(".card strong")).toHaveText(
      "Lighthouse itinerary",
    );
  }
});

test("create and save a note with the keyboard", async ({ page }) => {
  await register(page);
  const key = (key) => page.keyboard.press(key);
  await page.locator("input[type=search]").focus();
  await key("Tab");
  await expect(page.locator("header [data-go=settings]")).toBeFocused();
  await key("Tab");
  await expect(page.locator("#create")).toBeFocused();
  await key("Enter");
  await expect(page.locator("#title")).toBeFocused();
  await page.keyboard.type("Keyboard note");
  await key("Enter");
  await expect(page.locator("#tags")).toBeFocused();
  await key("Tab");
  await expect(page.locator("#content")).toBeFocused();
  await page.keyboard.type("Written without a mouse");
  await key("Tab");
  await expect(page.locator("#editor .primary")).toBeFocused();
  await key("Enter");
  await expect(page.locator(".card strong").first()).toHaveText(
    "Keyboard note",
  );
});

test("the note list adapts to short phones and landscape tablets", async ({
  page,
}) => {
  await register(page);
  for (const [width, height] of [
    [320, 480],
    [844, 390],
    [768, 1100],
  ]) {
    await page.setViewportSize({ width, height });
    const list = page.locator("#entries");
    await expect(list).toBeVisible();
    await list.evaluate((el) => (el.scrollTop = el.scrollHeight));
    await expect(page.locator(".card").last()).toBeInViewport();
    await expect(page.locator("nav")).toBeInViewport();
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight),
    ).toBeLessThanOrEqual(height);
  }
});

test("changing a local password keeps the notebook and rejects the old password", async ({
  page,
}) => {
  await register(page);
  await create(page, "Keep this notebook");
  await page.click("header [data-go=settings]");
  await page.click("[data-setting=password]");
  await page.fill("[name=current]", "wrong-password");
  await page.fill("[name=next]", "updated-password");
  await page.fill("[name=confirm]", "updated-password");
  await page.click(".password-fields .primary");
  await expect(page.getByRole("alert")).toHaveText(
    "Incorrect current password.",
  );
  await page.fill("[name=current]", "local-test-123");
  await page.click(".password-fields .primary");
  await expect(page.locator("#toast span")).toHaveText("Password changed.");
  await page.click("[data-account=logout]");
  await page.fill("[name=email]", "member@example.org");
  await page.fill("[name=password]", "local-test-123");
  await page.click("form .primary");
  await expect(page.getByRole("alert")).toContainText("Incorrect");
  await page.fill("[name=password]", "updated-password");
  await page.click("form .primary");
  await expect(page.locator(".card strong").first()).toHaveText(
    "Keep this notebook",
  );
});

test("invalid notebook data survives a failed save", async ({ page }) => {
  await register(page);
  const key = await page.evaluate(
    () => "notes-v1:" + localStorage.getItem("notes-active"),
  );
  const raw = JSON.stringify({
    notes: [
      {
        title: "Original",
        content: "Keep",
        tags: [],
        isArchived: false,
        lastEdited: "invalid",
      },
    ],
  });
  await page.evaluate(
    ([key, raw]) => localStorage.setItem(key, raw),
    [key, raw],
  );
  await page.reload();
  await expect(page.locator("#toast span")).toContainText(
    "original data is untouched",
  );
  await create(page, "Temporary note");
  await expect(page.locator("#toast span")).toContainText(
    "Storage unavailable",
  );
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(
    raw,
  );
});

test("required note fields reject empty and whitespace-only values", async ({
  page,
}) => {
  await register(page);
  await page.click("#create");
  const save = page.locator("#editor .primary");
  await save.click();
  await expect(page.locator("#title")).toBeFocused();
  await page.fill("#title", "   ");
  await save.click();
  expect(
    await page.locator("#title").evaluate((el) => el.validationMessage),
  ).toBe("Enter a title.");
  await page.fill("#title", "Valid title");
  await page.fill("#content", "   ");
  await save.click();
  await expect(page.locator("#content")).toBeFocused();
  expect(
    await page.locator("#content").evaluate((el) => el.validationMessage),
  ).toBe("Enter note content.");
  await expect(page.locator(".draft")).toBeVisible();
});
