import { devices, expect, test } from "@playwright/test";

test.describe("WebGL globe", () => {
  test("centers, rotates, zooms and resets the rendered globe", async ({ page }) => {
    await page.goto("/?date=2026-08-14");
    await expect(page.getByRole("heading", { name: "Pakistan", exact: true })).toBeVisible();
    const texture = page.waitForResponse((response) => new URL(response.url()).pathname === "/blue-marble.webp" && response.ok());
    await page.getByRole("button", { name: "Show Pakistan on the globe" }).click();
    await expect(page.getByText("Globe centered on Pakistan.")).toBeVisible();
    await (await texture).finished();

    const canvas = page.locator(".globe-stage canvas");
    await expect(canvas).toBeVisible();
    const focused = await canvas.screenshot();
    await page.getByRole("button", { name: "Rotate globe right" }).click();
    await expect.poll(async () => (await canvas.screenshot()).equals(focused)).toBe(false);
    const rotated = await canvas.screenshot();
    await page.getByRole("button", { name: "Zoom in" }).click();
    await expect.poll(async () => (await canvas.screenshot()).equals(rotated)).toBe(false);
    const zoomed = await canvas.screenshot();
    await page.getByRole("button", { name: "Reset globe view" }).click();
    await expect(page.getByText("Globe centered on Pakistan.")).toHaveCount(0);
    await expect.poll(async () => (await canvas.screenshot()).equals(zoomed)).toBe(false);
  });
});

test("updates a date and copies a share link from the explorer", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/?date=2026-08-14");
  await expect(page.getByRole("heading", { name: "Pakistan", exact: true })).toBeVisible();
  const results = page.waitForResponse((response) => response.url().endsWith("/api/holidays?date=2026-08-15") && response.ok());
  await page.getByRole("button", { name: "Next day" }).click();
  await results;
  await expect(page.getByLabel("Explore a date")).toHaveValue("2026-08-15");
  await expect(page.getByRole("heading", { name: "India", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pakistan", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Copy date link" }).click();
  await expect(page.getByText("Date link copied.")).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(link).searchParams.get("date")).toBe("2026-08-15");
});

test.describe("Mobile country directory", () => {
  const { viewport, deviceScaleFactor, isMobile, hasTouch, userAgent } = devices["Pixel 7"];
  test.use({ viewport, deviceScaleFactor, isMobile, hasTouch, userAgent });

  test("filters calendars and preserves the selected year on reload", async ({ page }) => {
    await page.goto("/countries?year=2027");
    const year = page.getByLabel("Calendar year");
    const search = page.getByRole("searchbox");
    await expect(year).toHaveValue("2027");
    await search.fill("LK");
    await expect(page.getByRole("link", { name: "Sri Lanka", exact: true })).toHaveAttribute("href", "/countries/lk/2027");
    await year.selectOption("2030");
    await expect(page).toHaveURL(/\/countries\?year=2030$/);
    await expect(page.getByText("Partial holiday data")).toBeVisible();
    await page.reload();
    await expect(year).toHaveValue("2030");
    await search.fill("LK");
    await page.getByRole("link", { name: /Sri Lanka/ }).click();
    await expect(page.getByRole("heading", { name: "Sri Lanka public holidays 2030" })).toBeVisible();
    await expect(page.getByText(/Partial holiday data/)).toBeVisible();
  });
});

test("persists followed calendars and read updates across reloads", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/saved?calendar=market%3AXNAS");
  await page.getByRole("button", { name: "Follow calendar" }).click();
  await page.getByRole("button", { name: "Copy subscription link" }).click();
  await expect(page.getByText("Subscription link copied for Nasdaq Stock Market.")).toBeVisible();
  const feed = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(feed).pathname).toBe("/api/v1/feeds/market%3AXNAS");
  await page.getByRole("button", { name: "Mark all as read" }).click();
  await expect(page.getByText("0 unread calendar updates")).toBeVisible();
  await page.reload();
  await expect(page.getByText("0 unread calendar updates")).toBeVisible();
  await page.getByRole("button", { name: "Unfollow Nasdaq Stock Market" }).click();
  await expect(page.getByRole("heading", { name: "Calendar updates" })).toHaveCount(0);
});

test("uses bundled weekend defaults and submits working-hour settings", async ({ page }) => {
  await page.goto("/planner?start=2026-08-16&end=2026-08-16");
  const first = page.getByRole("group", { name: "Pakistan", exact: true });
  await first.getByRole("combobox", { name: "Calendar", exact: true }).selectOption("country:BD", { timeout: 10_000 });
  const bangladesh = page.getByRole("group", { name: "Bangladesh", exact: true });
  await expect(bangladesh.getByRole("checkbox", { name: "Fri" })).toBeChecked();
  await expect(bangladesh.getByRole("checkbox", { name: "Sat" })).toBeChecked();
  await expect(bangladesh.getByRole("checkbox", { name: "Sun" })).not.toBeChecked();
  await expect(bangladesh.getByLabel("Time zone")).toHaveValue("Asia/Dhaka");
  await page.getByRole("button", { name: "Find shared hours" }).click();
  await expect(page.getByRole("heading", { name: "Working windows in UTC" })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Bangladesh" })).toBeVisible();
});
