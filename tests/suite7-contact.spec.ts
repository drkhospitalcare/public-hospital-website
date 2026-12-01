import { test, expect } from "@playwright/test";
import { HOSPITAL_INFO } from "../src/lib/hospital-info";
import { DEFAULT_LOCATION_MAPS } from "../src/lib/cms-defaults";

const PUBLIC_BASE = "http://localhost:8000";

test.describe("SUITE 7 – Contact and Location Tests", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${PUBLIC_BASE}/contact`);
  });

  test("CONTACT-001: Contact details load", async ({ page }) => {
    const address = page.locator('text=Tiruttani, Tamil Nadu').first();
    await expect(address).toBeVisible();
  });

  test("CONTACT-002: Phone number links work", async ({ page }) => {
    const phoneLinks = page.locator('a[href^="tel:"]');
    const count = await phoneLinks.count();
    expect(count).toBeGreaterThan(0);
    const href = await phoneLinks.first().getAttribute("href");
    expect(href).toMatch(/^tel:\+?[0-9]+/);
  });

  test("CONTACT-003: All WhatsApp links use official +91 8248257296 and telephone links preserve +91 6380517153", async ({ page }) => {
    const waLinks = await page.locator('a[href*="wa.me"]').all();
    expect(waLinks.length).toBeGreaterThan(0);
    for (const waLink of waLinks) {
      const href = await waLink.getAttribute("href");
      expect(href).toContain("https://wa.me/918248257296");
      expect(href).not.toContain("6380517153");
      expect(href).not.toContain("9876543210");
    }

    // Verify Call Hospital links still use 6380517153
    const telLinks = await page.locator('a[href^="tel:"]').all();
    expect(telLinks.length).toBeGreaterThan(0);
    for (const telLink of telLinks) {
      const href = await telLink.getAttribute("href");
      expect(href).toContain("6380517153");
    }

    // Check mobile navigation menu WhatsApp Enquiry button
    await page.setViewportSize({ width: 375, height: 812 });
    await page.locator('button[aria-label="Open menu"]').click();
    const mobileWa = page.locator('#mobile-navigation-menu a[href*="wa.me"]');
    await expect(mobileWa).toBeVisible();
    const mobileWaHref = await mobileWa.getAttribute("href");
    expect(mobileWaHref).toContain("https://wa.me/918248257296");
    const mobileTel = page.locator('#mobile-navigation-menu a[href^="tel:"]');
    await expect(mobileTel).toBeVisible();
    const mobileTelHref = await mobileTel.getAttribute("href");
    expect(mobileTelHref).toContain("6380517153");
  });

  test("CONTACT-004: Email links work", async ({ page }) => {
    const emailLinks = page.locator('a[href^="mailto:"]');
    const count = await emailLinks.count();
    expect(count).toBeGreaterThan(0);
    const href = await emailLinks.first().getAttribute("href");
    expect(href).toContain("@");
  });

  test("CONTACT-005: Opening hours display", async ({ page }) => {
    const weekdayHours = page.locator('text=9:00 AM').first();
    await expect(weekdayHours).toBeVisible();
  });

  test("CONTACT-006 & CONTACT-008: Enquiry form is cleanly removed from contact page", async ({ page }) => {
    // Verify no "Send Us a Message" heading exists
    const formHeading = page.locator('h2:has-text("Send Us a Message")');
    await expect(formHeading).toHaveCount(0);

    // Verify no enquiry form or submit button exists
    const submitBtn = page.locator('button[type="submit"]', { hasText: /Send Hospital Enquiry/i });
    await expect(submitBtn).toHaveCount(0);

    const nameInput = page.locator('#fullName');
    await expect(nameInput).toHaveCount(0);
  });

  test("CONTACT-007: Patient visiting advisories are displayed", async ({ page }) => {
    const advisoryHeading = page.locator('h3:has-text("Patient Visiting Advisories")').first();
    await expect(advisoryHeading).toBeVisible();

    const walkInInfo = page.locator('text=Walk-in Consultations').first();
    await expect(walkInInfo).toBeVisible();
  });

  test("CONTACT-009: Google Maps link works with valid embed and directions listing", async ({ page }) => {
    const mapIframe = page.locator('iframe[title*="Google Maps"]').first();
    await expect(mapIframe).toBeVisible();

    const src = await mapIframe.getAttribute("src");
    expect(src).not.toBeNull();
    // Must NOT be a shortened maps.app.goo.gl link
    expect(src).not.toContain("maps.app.goo.gl");
    expect(src).not.toContain("goo.gl");
    // Must contain embed parameter and correct coordinates
    expect(src).toMatch(/output=embed|embed/);
    expect(src).toContain("13.1756454");
    expect(src).toContain("79.6116292");

    // Verify loading and referrerPolicy attributes
    expect(await mapIframe.getAttribute("loading")).toBe("lazy");
    expect(await mapIframe.getAttribute("referrerpolicy")).toBe("no-referrer-when-downgrade");

    const directionsLink = page.locator('a:has-text("Directions"), a[href*="google.com/maps"], a[href*="maps.google.com"]').first();
    await expect(directionsLink).toBeVisible();
    const href = await directionsLink.getAttribute("href");
    expect(href).toContain("DRK+Dental+Skin+%26+Hair+Hospital+Private+Limited");
    expect(href).toContain("13.1756454");
    expect(href).toContain("79.6116292");
  });

  test("CONTACT-010: Location settings persist correctly", async ({ page }) => {
    const addressCard = page.getByText("Tamil Nadu").first();
    await expect(addressCard).toBeVisible();
  });

  test("CONTACT-012: Hospital GPS coordinates are verified to 13.1756454, 79.6116292", () => {
    expect(HOSPITAL_INFO.coordinates.latitude).toBe(13.1756454);
    expect(HOSPITAL_INFO.coordinates.longitude).toBe(79.6116292);
    expect(HOSPITAL_INFO.geo.latitude).toBe(13.1756454);
    expect(HOSPITAL_INFO.geo.longitude).toBe(79.6116292);

    expect(DEFAULT_LOCATION_MAPS.latitude).toBe("13.1756454");
    expect(DEFAULT_LOCATION_MAPS.longitude).toBe("79.6116292");
    expect(DEFAULT_LOCATION_MAPS.embedUrl).toContain("13.1756454");
    expect(DEFAULT_LOCATION_MAPS.embedUrl).toContain("79.6116292");
    expect(DEFAULT_LOCATION_MAPS.embedUrl).not.toContain("maps.app.goo.gl");
  });

  test("CONTACT-011: Patient Coordination number (+91 98765 43210) is completely removed", async ({ page }) => {
    // 1. Confirm +91 98765 43210 is completely absent from the Contact page
    await expect(page.locator("body")).not.toContainText("98765");
    await expect(page.locator("body")).not.toContainText("Patient Coordination");

    // 2. Confirm Main Hospital Helpline is displayed
    await expect(page.locator("body")).toContainText("Main Hospital Helpline");
    await expect(page.locator("body")).toContainText("63805");

    // 3. Confirm telephone links on page do not contain 98765
    const telLinks = await page.locator('a[href^="tel:"]').all();
    for (const link of telLinks) {
      const href = await link.getAttribute("href");
      expect(href).not.toContain("98765");
    }
  });
});

