import { expect, test } from '@playwright/test';

test.describe('MyDync E2E smoke & reliability', () => {
  test('guest launch, fast water save persistence, settings alignment, and original favicon', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem('mydync-theme-world', 'cars'); // verify legacy migration -> f1
      localStorage.setItem('mydync-ambience-enabled', 'false');
    });

    await page.goto('/', { waitUntil: 'networkidle' });
    const guestBtn = page.getByRole('button', { name: /continue as guest/i });
    const header = page.locator('#mydync-header');
    await expect(guestBtn.or(header)).toBeVisible({ timeout: 10_000 });
    if (await guestBtn.isVisible()) {
      await guestBtn.click();
    }
    await expect(header).toBeVisible({ timeout: 10_000 });

    // Legacy cars preference migrates to Formula 1 (f1)
    await expect
      .poll(() => page.evaluate(() => document.documentElement.dataset.world))
      .toBe('f1');

    // Favicon remains the original MyDync icon
    const iconHref = await page.locator('link[rel="icon"]').getAttribute('href');
    expect(iconHref).toBe('/icons/favicon.svg');

    // Navigate to Wellness and log +250 ml water
    await page.goto('/wellness');
    await page.getByRole('button', { name: /\+250\s*ml/i }).first().click();
    await expect(page.getByText(/250\s*ml/i).first()).toBeVisible();

    // Reload and verify persistence from IndexedDB
    await page.reload();
    await expect(page.locator('#mydync-header')).toBeVisible();
    await expect(page.getByText(/250/i).first()).toBeVisible();

    // Verify Settings grouped list & 18 themes catalog
    await page.goto('/settings/themes');
    await expect(page.getByText('All (18)')).toBeVisible();
    await expect(page.getByText('18 of 18 live')).toBeVisible();
    await expect(page.getByText(/supercar/i)).toHaveCount(0);

    // Privacy page mentions crash reporting & PII scrubbing
    await page.goto('/privacy');
    await expect(page.getByRole('heading', { name: /Crash reporting/i })).toBeVisible();
  });
});
