import { test, expect } from '@playwright/test';

const NOW = new Date('2026-12-25T10:00:00+01:00');

const HOLIDAYS = ['A', 'B', 'C'].map(zone => ({
  zones: `Zone ${zone}`, location: 'Test', description: 'Vacances de Noël', population: '-',
  start_date: '2026-12-18T23:00:00+00:00', end_date: '2027-01-03T23:00:00+00:00', annee_scolaire: '2026-2027'
}));

test.describe('Mobile layout', () => {
  test.use({ serviceWorkers: 'block' });

  test.beforeEach(async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile only');
    await page.clock.setFixedTime(NOW);
    await page.route('https://data.education.gouv.fr/**', async route => {
      const where = new URL(route.request().url()).searchParams.get('where');
      const zone = where.match(/zones="([^"]+)"/)?.[1];
      await route.fulfill({ json: { results: HOLIDAYS.filter(h => !zone || h.zones === zone) } });
    });
    await page.route('https://calendrier.api.gouv.fr/**', route => route.fulfill({ json: {} }));
  });

  const tab = (page, name) => page.locator('#month-tabs').getByRole('button', { name, exact: true });
  const column = (page, name) => page.locator('.month-column').filter({ has: page.getByRole('heading', { name }) });

  test('opens on today', async ({ page }) => {
    await page.goto('/');
    await expect(tab(page, 'Décembre')).toHaveClass(/active/);
    await expect(page.locator('.day-row.today')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#today-icon')).toHaveText('25');
  });

  test('shows one full month, without overflowing the page', async ({ page }) => {
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/?w=${width}#year=2027&semester=1&zone=all`);
      await expect(column(page, 'Janvier')).toBeInViewport({ ratio: 0.1 });
      await expect(column(page, 'Février')).not.toBeInViewport();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    }
  });

  test('month tabs and swipe stay in sync', async ({ page }) => {
    await page.goto('/#year=2027&semester=1&zone=all');
    await tab(page, 'Avril').click();
    await expect(column(page, 'Avril')).toBeInViewport({ ratio: 0.1 });
    await expect(tab(page, 'Avril')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('.calendar-grid').evaluate(el => { el.scrollLeft = el.scrollWidth; });
    await expect(tab(page, 'Juin')).toHaveAttribute('aria-pressed', 'true');
  });

  test('arrows go to the adjacent month across semesters', async ({ page }) => {
    await page.goto('/#year=2026&semester=2&zone=A');
    await page.click('#next-semester');
    await expect(page.locator('.semester-label')).toContainText('2027');
    await expect(tab(page, 'Janvier')).toHaveClass(/active/);
    await page.click('#prev-semester');
    await expect(tab(page, 'Décembre')).toHaveClass(/active/);
  });

  test('changing the zone keeps the month', async ({ page }) => {
    await page.goto('/#year=2027&semester=1&zone=A');
    await tab(page, 'Mars').click();
    await expect(column(page, 'Mars')).toBeInViewport({ ratio: 0.1 });
    await page.click('.zone-btn[data-zone="all"]');
    await expect(page.locator('.calendar-grid')).toHaveClass(/all-zones/);
    await expect(tab(page, 'Mars')).toHaveClass(/active/);
    await expect(column(page, 'Mars')).toBeInViewport({ ratio: 0.1 });
  });

  test('holidays of the month are named, zones grouped', async ({ page }) => {
    await page.goto('/#year=2026&semester=2&zone=all');
    const holidays = column(page, 'Décembre').locator('.month-holidays li');
    await expect(holidays).toHaveCount(1);
    await expect(holidays).toContainText('ABC');
    await expect(holidays).toContainText('Vacances de Noël');
    await expect(holidays).toContainText('19/12 → 03/01');
  });

  test('month tabs stay visible when scrolling, and controls are large enough', async ({ page }) => {
    await page.goto('/#year=2027&semester=1&zone=all');
    await expect(page.locator('.zone-card')).toHaveCount(3);
    const sizes = await page.locator('header button:visible, #year-input').evaluateAll(els => els.map(el => {
      const { width, height } = el.getBoundingClientRect();
      return Math.min(width, height);
    }));
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(36);
    await page.locator('.legend').scrollIntoViewIfNeeded();
    await expect(tab(page, 'Janvier')).toBeInViewport({ ratio: 1 });
  });

  test('the calendar is shown without waiting for the official data', async ({ page }) => {
    await page.route('https://data.education.gouv.fr/**', () => {});
    await page.goto('/');
    await expect(page.locator('.day-row.today')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#loading')).toBeVisible();
  });
});
