import { test, expect } from '@playwright/test';

const ACADEMIES = { A: ['Lyon', 'Bordeaux'], B: ['Lille', 'Nice'], C: ['Paris', 'Toulouse'] };

const record = (zone, location, description, start, end, annee = '2026-2027', population = '-') => ({
  zones: zone, location, description, population, start_date: start, end_date: end, annee_scolaire: annee
});

const forZone = (zone, ...rest) => ACADEMIES[zone].map(a => record(`Zone ${zone}`, a, ...rest));

const RECORDS = [
  ...['A', 'B', 'C'].flatMap(z =>
    forZone(z, "Vacances d'Été", '2026-07-03T22:00:00+00:00', '2026-08-31T22:00:00+00:00', '2025-2026', 'Élèves')),
  ...forZone('C', "Vacances d'Hiver", '2027-02-05T23:00:00+00:00', '2027-02-21T23:00:00+00:00'),
  ...forZone('A', "Vacances d'Hiver", '2027-02-12T23:00:00+00:00', '2027-02-28T23:00:00+00:00'),
  ...forZone('B', "Vacances d'Hiver", '2027-02-19T23:00:00+00:00', '2027-03-07T23:00:00+00:00'),
  record('Corse', 'Corse', "Vacances d'Hiver", '2027-02-12T23:00:00+00:00', '2027-02-28T23:00:00+00:00')
];

// Answers like the real API: only the school years and the zone asked for.
async function mockApis(page) {
  await page.route('https://data.education.gouv.fr/**', route => {
    const where = new URL(route.request().url()).searchParams.get('where');
    const zone = where.match(/zones="([^"]+)"/)?.[1];
    const results = RECORDS.filter(r =>
      where.includes(`annee_scolaire="${r.annee_scolaire}"`) && (!zone || r.zones === zone));
    return route.fulfill({ json: { results } });
  });
  await page.route('https://calendrier.api.gouv.fr/**', route =>
    route.fulfill({ json: { '2026-07-14': '14 juillet' } }));
}

const day = (page, month, d) => page.locator('.month-column').nth(month - 1).locator('.day-row').nth(d - 1);

test.describe('School holiday zones', () => {
  test.use({ serviceWorkers: 'block' });
  test.beforeEach(({ page }) => mockApis(page));

  test('each zone has its own colour and lane, without overlap', async ({ page }) => {
    await page.goto('/#year=2027&semester=1&zone=all');
    const bars = day(page, 2, 20).locator('.zone-bar');
    await expect(bars).toHaveCount(3);
    const lanes = await bars.evaluateAll(els => els.map(el => {
      const { left, right } = el.getBoundingClientRect();
      return { left, right, color: getComputedStyle(el).backgroundColor };
    }));
    expect(new Set(lanes.map(l => l.color)).size).toBe(3);
    expect(lanes[1].left - lanes[0].right).toBeCloseTo(1);
    expect(lanes[2].left - lanes[1].right).toBeCloseTo(1);
  });

  test('only the zones on holiday are coloured', async ({ page }) => {
    await page.goto('/#year=2027&semester=1&zone=all');
    await expect(day(page, 2, 6).locator('.zone-bar')).toHaveCount(3);
    await expect(day(page, 2, 6).locator('.zone-c')).toHaveCount(1);
    await expect(day(page, 2, 6).locator('.zone-a, .zone-b')).toHaveCount(0);
    await expect(day(page, 2, 6)).toHaveAttribute('title', "Vacances d'Hiver (zone C)");
    await expect(day(page, 3, 8).locator('.zone-bar')).toHaveCount(0);
  });

  test('summer holidays are shown in July and August, public holidays included', async ({ page }) => {
    await page.goto('/#year=2026&semester=2&zone=A');
    await expect(day(page, 1, 3).locator('.zone-a')).toHaveCount(0);
    await expect(day(page, 1, 4).locator('.zone-a')).toHaveCount(1);
    await expect(day(page, 1, 14)).toHaveClass(/public-holiday/);
    await expect(day(page, 1, 14).locator('.zone-a')).toBeVisible();
    await expect(day(page, 2, 31).locator('.zone-a')).toHaveCount(1);
    await expect(day(page, 3, 1).locator('.zone-a')).toHaveCount(0);
  });

  test('summary lists the academies of each zone', async ({ page }) => {
    await page.goto('/#year=2027&semester=1&zone=all');
    const cards = page.locator('.zone-card');
    await expect(cards).toHaveCount(3);
    await expect(cards.nth(0)).toContainText('Académies : Bordeaux, Lyon');
    await expect(cards.nth(1)).toContainText('Académies : Lille, Nice');
    await expect(cards.nth(2)).toContainText('Académies : Paris, Toulouse');
    await expect(cards.nth(2)).toContainText('06/02/2027 → 21/02/2027');
    await expect(page.locator('.other-territories')).toContainText('Corse');

    await page.click('.zone-btn[data-zone="B"]');
    await expect(cards).toHaveCount(1);
    await expect(cards).toContainText('Zone B');
  });
});

test.describe('Theme', () => {
  test.use({ serviceWorkers: 'block', colorScheme: 'light' });
  test.beforeEach(({ page }) => mockApis(page));

  const background = page => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

  test('toggle switches the theme and the choice is kept', async ({ page }) => {
    await page.goto('/');
    const light = await background(page);
    await page.click('#theme-btn');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(await background(page)).not.toBe(light);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.click('#theme-btn');
    expect(await background(page)).toBe(light);
  });

  test('follows the system by default', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });
});

test.describe('PWA', () => {
  test('manifest and its icons are served', async ({ page, request }) => {
    await page.goto('/');
    const href = await page.locator('link[rel="manifest"]').getAttribute('href');
    const manifest = await (await request.get(href)).json();
    expect(manifest.display).toBe('standalone');
    for (const icon of manifest.icons) {
      expect((await request.get(icon.src)).headers()['content-type']).toBe('image/png');
    }
  });

  test('the application opens offline', async ({ page, context }) => {
    await page.goto('/#year=2026&semester=2&zone=A');
    test.skip(!await page.evaluate(() => isSecureContext), 'service workers need HTTPS or localhost');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('.month-column')).toHaveCount(6);
    await expect(page.locator('.saint-name').first()).toBeVisible();
  });
});

test.describe('Install banner', () => {
  test.use({ serviceWorkers: 'block' });
  test.beforeEach(({ page }) => mockApis(page));

  const fireInstallPrompt = (page, outcome) => page.evaluate((result) => {
    const event = new Event('beforeinstallprompt', { cancelable: true });
    event.prompt = async () => { window.prompted = true; return { outcome: result }; };
    window.dispatchEvent(event);
  }, outcome);

  test('Android: offered automatically, installs on click', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile only');
    await page.goto('/');
    await expect(page.locator('.month-column')).toHaveCount(6);
    await fireInstallPrompt(page, 'accepted');
    await expect(page.locator('#install-banner')).toBeVisible();
    await page.click('#install-btn');
    expect(await page.evaluate(() => window.prompted)).toBe(true);
    await expect(page.locator('#install-banner')).toBeHidden();
  });

  test('Android: stays closed once dismissed', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile only');
    await page.goto('/');
    await expect(page.locator('.month-column')).toHaveCount(6);
    await fireInstallPrompt(page, 'accepted');
    await page.click('#install-close');
    await page.reload();
    await expect(page.locator('.month-column')).toHaveCount(6);
    await fireInstallPrompt(page, 'accepted');
    await expect(page.locator('#install-banner')).toBeHidden();
  });

  test('not offered on desktop', async ({ page, isMobile }) => {
    test.skip(isMobile, 'desktop only');
    await page.goto('/');
    await expect(page.locator('.month-column')).toHaveCount(6);
    await fireInstallPrompt(page, 'accepted');
    await expect(page.locator('#install-banner')).toBeHidden();
  });

  test.describe('iOS', () => {
    test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });

    test('explains how to install', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('#install-banner')).toContainText('Sur l’écran d’accueil');
      await expect(page.locator('#install-btn')).toBeHidden();
    });
  });
});
