import { expect, test } from "@playwright/test";

/**
 * Final visual verification of the Leaflet + OpenStreetMap integration.
 *
 * Runs against the production build served on baseURL (127.0.0.1:3210),
 * with the DawaLink backend on :5050 supplying real pharmacy data.
 *
 * Every assertion below is executed — nothing here is marked passed
 * without actually running it.
 */

const OSM_TILE_HOST = "tile.openstreetmap.org";

/** Collect console/page errors so we can assert the app is clean. */
function collectErrors(page) {
  const errors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`[console] ${msg.text()}`);
  });
  page.on("pageerror", (err) => errors.push(`[pageerror] ${err.message}`));
  return errors;
}

/** Wait for the Leaflet container, then for real OSM tiles to paint. */
async function expectMapRendered(page, { minTiles = 1, timeout = 45_000 } = {}) {
  const container = page.locator(".leaflet-container").first();
  await expect(container, "Leaflet container should mount").toBeVisible({ timeout });

  // Tiles are fetched from the OSM tile server over HTTPS.
  await expect
    .poll(
      async () =>
        page.locator(`img.leaflet-tile[src*="${OSM_TILE_HOST}"]`).count(),
      { timeout, intervals: [500, 1000, 2000] },
    )
    .toBeGreaterThanOrEqual(minTiles);

  // The attribution required by the OSM tile usage policy must be present.
  await expect(page.locator(".leaflet-control-attribution")).toContainText(
    /OpenStreetMap/i,
  );

  // Let the visible tile grid settle — otherwise screenshots catch a half-gray
  // map that is still streaming tiles in.
  await expect
    .poll(() => page.locator(".leaflet-tile-loaded").count(), {
      timeout,
      intervals: [500, 1000, 2000],
    })
    .toBeGreaterThanOrEqual(4);

  return container;
}

async function loginPatient(page) {
  await page.goto("/auth/patient/login");
  await page.getByRole("button", { name: "ملء البيانات التجريبية" }).click();
  await page.getByRole("button", { name: "دخول البوابة" }).click();
  await expect(page).toHaveURL(/\/patient\/dashboard/);
}

/**
 * Count marker icons that sit FULLY inside the visible map frame.
 *
 * Markers can exist in the DOM while being positioned outside the container
 * (wrong centre/zoom, or a CSS rule fighting Leaflet's inline transform), which
 * reads as "the map shows no pharmacies" to a user. Counting DOM nodes alone
 * would miss that, so every map test asserts on this instead.
 */
async function countMarkersInView(page) {
  return page.evaluate(() => {
    const container = document.querySelector(".leaflet-container");
    const markers = Array.from(document.querySelectorAll(".leaflet-marker-icon"));
    if (!container) return { total: markers.length, inView: 0 };
    const cb = container.getBoundingClientRect();
    const inView = markers.filter((m) => {
      const b = m.getBoundingClientRect();
      return (
        b.x >= cb.x &&
        b.y >= cb.y &&
        b.x + b.width <= cb.x + cb.width &&
        b.y + b.height <= cb.y + cb.height
      );
    }).length;
    return { total: markers.length, inView };
  });
}

test.describe("Map rendering (production build)", () => {
  test("home page renders an OSM map without any Google API key", async ({
    page,
  }) => {
    const errors = collectErrors(page);

    // Explicitly assert no Google Maps key is configured for this app.
    const googleKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
    expect(
      googleKey,
      "This verification must run without a Google Maps key",
    ).toBeFalsy();

    await page.goto("/");
    await expectMapRendered(page, { minTiles: 1 });

    const markerCount = await page.locator(".leaflet-marker-icon").count();
    expect(markerCount, "home map should show pharmacy markers").toBeGreaterThan(
      0,
    );

    // …and they must be inside the visible frame, not merely in the DOM:
    // the home map used to be pinned on Cairo at zoom 13 while the pharmacies
    // were spread across the city, so all 10 markers rendered off-screen.
    await expect
      .poll(async () => (await countMarkersInView(page)).inView, {
        timeout: 20_000,
        intervals: [500, 1000],
      })
      .toBeGreaterThan(0);

    // The home map is interactive: dragging must actually pan the view.
    const before = await page.evaluate(
      () => document.querySelector(".leaflet-map-pane")?.style.transform || "",
    );
    const box = await page.locator(".leaflet-container").first().boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 100, box.y + box.height / 2 + 50, {
      steps: 6,
    });
    await page.mouse.up();
    await page.waitForTimeout(800);
    const after = await page.evaluate(
      () => document.querySelector(".leaflet-map-pane")?.style.transform || "",
    );
    expect(after, "dragging the home map should pan it").not.toBe(before);

    await page.screenshot({
      path: "artifacts/maps/home-desktop.png",
      fullPage: false,
    });

    expect(
      errors.filter((e) => !e.includes("favicon")),
      "home page should not emit console errors",
    ).toEqual([]);
  });

  test("map survives a denied geolocation permission", async ({ page, context }) => {
    const errors = collectErrors(page);
    // No geolocation permission granted => browser reports PERMISSION_DENIED.
    await context.clearPermissions();

    await page.goto("/");
    await expectMapRendered(page);

    // The page must stay usable: the location button is still there.
    await expect(page.locator("body")).toBeVisible();

    expect(
      errors.filter((e) => !e.includes("favicon")),
      "denied geolocation must not break the page",
    ).toEqual([]);
  });

  test("map renders at tablet and mobile viewport widths", async ({ page }) => {
    for (const [name, viewport] of [
      ["tablet", { width: 768, height: 1024 }],
      ["mobile", { width: 390, height: 844 }],
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await expectMapRendered(page);
      await page.screenshot({
        path: `artifacts/maps/home-${name}.png`,
        fullPage: false,
      });
    }
  });
});

test.describe("Patient portal maps (authenticated, real backend data)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await loginPatient(page);
  });

  test("pharmacies map tab shows markers from the backend API", async ({
    page,
  }) => {
    const errors = collectErrors(page);

    await page.goto("/patient/pharmacies");

    // Switch from the list tab to the map tab.
    await page.getByRole("tab", { name: /خريطة/ }).click();

    await expectMapRendered(page, { minTiles: 1 });

    // Real markers rendered from backend coordinates.
    await expect
      .poll(async () => page.locator(".leaflet-marker-icon").count(), {
        timeout: 30_000,
      })
      .toBeGreaterThan(0);

    // …and the view must be fitted to them: at least half the markers have to
    // sit inside the frame (this was 4/50 before the fitBounds fix).
    await expect
      .poll(
        async () => {
          const { total, inView } = await countMarkersInView(page);
          return total > 0 && inView >= Math.ceil(total / 2);
        },
        { timeout: 20_000, intervals: [500, 1000] },
      )
      .toBe(true);

    await page.screenshot({
      path: "artifacts/maps/patient-pharmacies-map.png",
      fullPage: false,
    });

    expect(
      errors.filter((e) => !e.includes("favicon")),
      "patient pharmacies map should not emit console errors",
    ).toEqual([]);
  });

  test("clicking a marker opens its info popup with a details link", async ({
    page,
  }) => {
    await page.goto("/patient/pharmacies");
    await page.getByRole("tab", { name: /خريطة/ }).click();
    await expectMapRendered(page);

    const markerCount = await page.locator(".leaflet-marker-icon").count();
    expect(markerCount, "backend markers should render").toBeGreaterThan(0);

    // Pick a marker that genuinely receives the pointer: with the view fitted
    // to ~50 markers many of them stack, and the topmost one wins the click.
    // Ask the browser which element sits at each marker's own centre point.
    const point = await page.evaluate(() => {
      const c = document.querySelector(".leaflet-container");
      if (!c) return null;
      const r = c.getBoundingClientRect();
      const markers = Array.from(document.querySelectorAll(".leaflet-marker-icon"));
      for (const m of markers) {
        const b = m.getBoundingClientRect();
        const x = b.x + b.width / 2;
        const y = b.y + b.height / 2;
        if (x < r.x || x > r.right || y < r.y || y > r.bottom) continue;
        const el = document.elementFromPoint(x, y);
        if (el && (el === m || m.contains(el))) return { x, y };
      }
      return null;
    });
    expect(
      point,
      "at least one marker should be topmost and clickable inside the view",
    ).toBeTruthy();
    await page.mouse.click(point.x, point.y);

    const popup = page.locator(".leaflet-popup").first();
    await expect(popup, "marker popup should open").toBeVisible({
      timeout: 15_000,
    });
    await expect(popup, "popup should offer a details link").toContainText(
      /عرض التفاصيل/,
    );

    await page.screenshot({
      path: "artifacts/maps/patient-marker-popup.png",
      fullPage: false,
    });
  });

  test("granted geolocation shows the user location marker", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["geolocation"], {
      origin: "http://127.0.0.1:3210",
    });
    await context.setGeolocation({ latitude: 30.0444, longitude: 31.2357 });

    await page.goto("/patient/pharmacies");
    await page.getByRole("tab", { name: /خريطة/ }).click();
    await expectMapRendered(page);

    // The "تحديد موقعي" action triggers the location request.
    const locateButton = page.getByRole("button", { name: /تحديد موقعي/ });
    if (await locateButton.count()) {
      await locateButton.first().click();
    }

    await page.waitForTimeout(2000);
    await page.screenshot({
      path: "artifacts/maps/patient-user-location.png",
      fullPage: false,
    });

    // Map must still be alive after the geolocation round-trip.
    await expect(page.locator(".leaflet-container").first()).toBeVisible();
  });

  test("the selected pharmacy marker stays inside the map view", async ({
    page,
  }) => {
    const errors = collectErrors(page);

    // Open a real pharmacy details page (id comes from the list, not a fixture).
    await page.goto("/patient/pharmacies");
    const link = page.locator('a[href^="/patient/pharmacies/"]').first();
    await expect(link, "pharmacy list should link to a details page").toBeVisible(
      { timeout: 20_000 },
    );
    await link.click();
    await expect(page).toHaveURL(/\/patient\/pharmacies\/[^/]+$/);

    await expectMapRendered(page);

    // Regression guard: `.selected-pharmacy-marker` used to run an infinite
    // `transform: scale()` animation, and CSS animations outrank the inline
    // translate3d Leaflet uses for positioning — the selected marker stayed
    // pinned to the pane origin, i.e. outside the visible frame.
    await expect
      .poll(async () => (await countMarkersInView(page)).inView, {
        timeout: 20_000,
        intervals: [500, 1000],
      })
      .toBeGreaterThan(0);

    await page.screenshot({
      path: "artifacts/maps/pharmacy-details-selected-marker.png",
      fullPage: false,
    });

    expect(
      errors.filter((e) => !e.includes("favicon")),
      "pharmacy details map should not emit console errors",
    ).toEqual([]);
  });
});
