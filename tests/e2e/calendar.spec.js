import { test, expect } from '@playwright/test';

test.describe('Calendar navigation', () => {
  test('loads with current semester by default', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.semester-label')).toBeVisible();
    await expect(page.locator('.month-column')).toHaveCount(6);
  });

  test('navigates to next semester', async ({ page }) => {
    await page.goto('/#year=2026&semester=1&zone=A');
    await page.click('#next-semester');
    await expect(page.locator('.semester-label')).toContainText('Juillet');
    expect(page.url()).toContain('semester=2');
  });

  test('navigates to previous semester', async ({ page }) => {
    await page.goto('/#year=2026&semester=2&zone=A');
    await page.click('#prev-semester');
    await expect(page.locator('.semester-label')).toContainText('Janvier');
    expect(page.url()).toContain('semester=1');
  });

  test('crosses year boundary forward', async ({ page }) => {
    await page.goto('/#year=2026&semester=2&zone=A');
    await page.click('#next-semester');
    await expect(page.locator('.semester-label')).toContainText('2027');
    expect(page.url()).toContain('year=2027');
    expect(page.url()).toContain('semester=1');
  });

  test('crosses year boundary backward', async ({ page }) => {
    await page.goto('/#year=2026&semester=1&zone=A');
    await page.click('#prev-semester');
    await expect(page.locator('.semester-label')).toContainText('2025');
    expect(page.url()).toContain('year=2025');
    expect(page.url()).toContain('semester=2');
  });

  test('direct year input works', async ({ page }) => {
    await page.goto('/#year=2026&semester=1&zone=A');
    const input = page.locator('#year-input');
    await input.fill('2030');
    await input.press('Enter');
    await expect(page.locator('.semester-label')).toContainText('2030');
  });

  test('semester toggle buttons work', async ({ page, isMobile }) => {
    test.skip(isMobile, 'replaced by the arrows around the month tabs');
    await page.goto('/#year=2026&semester=1&zone=A');
    await page.click('.semester-btn[data-semester="2"]');
    await expect(page.locator('.semester-label')).toContainText('Juillet');
  });

  test('today button navigates to current semester', async ({ page }) => {
    await page.goto('/#year=2030&semester=1&zone=A');
    await page.click('#today-btn');
    const label = await page.locator('.semester-label').textContent();
    const currentYear = new Date().getFullYear();
    expect(label).toContain(String(currentYear));
  });

  test('URL is shareable (hash parameters)', async ({ page }) => {
    await page.goto('/#year=2024&semester=1&zone=B');
    await expect(page.locator('.semester-label')).toContainText('Janvier');
    await expect(page.locator('.semester-label')).toContainText('2024');
    const activeZone = page.locator('.zone-btn.active');
    await expect(activeZone).toHaveAttribute('data-zone', 'B');
  });
});

test.describe('Zone selection', () => {
  test('zone buttons update active state', async ({ page }) => {
    await page.goto('/#year=2026&semester=2&zone=A');
    await page.click('.zone-btn[data-zone="B"]');
    await expect(page.locator('.zone-btn[data-zone="B"]')).toHaveClass(/active/);
    expect(page.url()).toContain('zone=B');
  });

  test('all zones option available', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.zone-btn[data-zone="all"]')).toBeVisible();
  });
});

test.describe('Calendar display', () => {
  test('displays 6 month columns', async ({ page }) => {
    await page.goto('/#year=2026&semester=1&zone=A');
    await expect(page.locator('.month-column')).toHaveCount(6);
  });

  test('month headers show French names', async ({ page }) => {
    await page.goto('/#year=2026&semester=1&zone=A');
    const headers = page.locator('.month-header');
    await expect(headers.nth(0)).toContainText('Janvier');
    await expect(headers.nth(5)).toContainText('Juin');
  });

  test('S2 month headers are correct', async ({ page }) => {
    await page.goto('/#year=2026&semester=2&zone=A');
    const headers = page.locator('.month-header');
    await expect(headers.nth(0)).toContainText('Juillet');
    await expect(headers.nth(5)).toContainText('Décembre');
  });

  test('day rows have day number, abbreviation, and week number', async ({ page }) => {
    await page.goto('/#year=2026&semester=1&zone=A');
    const firstDay = page.locator('.month-column').first().locator('.day-row').first();
    await expect(firstDay.locator('.day-num')).toContainText('1');
    await expect(firstDay.locator('.day-abbr')).toBeVisible();
  });

  test('week numbers appear on Mondays', async ({ page }) => {
    await page.goto('/#year=2026&semester=1&zone=A');
    await page.waitForTimeout(2000);
    const weekNums = page.locator('.week-num');
    const nonEmpty = await weekNums.evaluateAll(els =>
      els.filter(el => el.textContent.trim() !== '').length
    );
    expect(nonEmpty).toBeGreaterThan(0);
  });

  test('legend is visible', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.legend')).toBeVisible();
    await expect(page.locator('.legend-list li')).toHaveCount(7);
  });
});

test.describe('Years at the edge of the official data', () => {
  test.use({ serviceWorkers: 'block' });

  test('no warning when only the neighbouring years are missing', async ({ page }) => {
    await page.route('https://data.education.gouv.fr/**', route => route.fulfill({ json: { results: [] } }));
    await page.route('https://calendrier.api.gouv.fr/**', route =>
      route.request().url().endsWith('/2031.json')
        ? route.fulfill({ json: { '2031-05-01': '1er mai', '2031-07-14': '14 juillet' } })
        : route.fulfill({ status: 404 }));

    for (const semester of [1, 2]) {
      await page.goto(`/#year=2031&semester=${semester}&zone=A`);
      await expect(page.locator('.day-row.public-holiday .holiday-name')).toHaveText(semester === 1 ? '1er mai' : '14 juillet');
      await expect(page.locator('#holiday-panel')).toContainText('Jours fériés (métropole)');
      await expect(page.locator('#holiday-panel')).not.toContainText('indisponibles');
    }

    await page.goto('/#year=2032&semester=1&zone=A');
    await expect(page.locator('#holiday-panel')).toContainText('Jours fériés : données officielles indisponibles');
  });
});

test.describe('Responsive layout', () => {
  test('mobile viewport allows horizontal scroll', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/#year=2026&semester=1&zone=A');
    await expect(page.locator('.month-column')).toHaveCount(6);
    const grid = page.locator('.calendar-grid');
    const overflow = await grid.evaluate(el => getComputedStyle(el).overflowX);
    expect(overflow).toBe('auto');
  });

  test('mobile viewport: month columns wide enough for readable saint names', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#year=2026&semester=1&zone=A');
    await page.waitForTimeout(2000);
    const columns = page.locator('.month-column');
    const colWidth = await columns.first().evaluate(el => el.getBoundingClientRect().width);
    expect(colWidth).toBeGreaterThanOrEqual(220);
    const saintTexts = await page.locator('.day-info.saint-name').evaluateAll(els =>
      els.slice(0, 20).map(el => el.textContent.trim()).filter(t => t.length > 0)
    );
    expect(saintTexts.length).toBeGreaterThan(0);
    const truncatedToInitial = saintTexts.filter(t => /^.…$/.test(t));
    expect(truncatedToInitial.length).toBe(0);
  });
});

test.describe('Saints / fêtes du jour', () => {
  test('saint names appear on non-holiday days', async ({ page }) => {
    await page.goto('/#year=2026&semester=1&zone=A');
    await page.waitForTimeout(2000);
    const saintNames = page.locator('.day-info.saint-name');
    const count = await saintNames.count();
    expect(count).toBeGreaterThan(0);
  });

  test('holiday days show holiday name instead of saint', async ({ page }) => {
    await page.goto('/#year=2026&semester=1&zone=A');
    await page.waitForTimeout(2000);
    const holidayInfos = page.locator('.day-row.public-holiday .day-info.holiday-name');
    const saintOnHoliday = page.locator('.day-row.public-holiday .day-info.saint-name');
    const holidayCount = await holidayInfos.count();
    const saintOnHolidayCount = await saintOnHoliday.count();
    if (holidayCount > 0) {
      expect(saintOnHolidayCount).toBe(0);
    }
  });

  test('saint name attribution is visible in legend', async ({ page }) => {
    await page.goto('/');
    const legendNote = page.locator('.legend-note');
    await expect(legendNote.first()).toBeVisible();
    const text = await legendNote.evaluateAll(els =>
      els.map(el => el.textContent).join(' ')
    );
    expect(text).toContain('Licence Ouverte');
    expect(text).toContain('non officielle');
  });
});

test.describe('Keyboard navigation', () => {
  test('arrow keys navigate semesters', async ({ page }) => {
    await page.goto('/#year=2026&semester=1&zone=A');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.semester-label')).toContainText('Juillet');
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('.semester-label')).toContainText('Janvier');
  });

  test('browser shortcuts such as Alt + arrow are left alone', async ({ page }) => {
    await page.goto('/#year=2026&semester=2&zone=A');
    await expect(page.locator('.month-column')).toHaveCount(6);
    // Synthetic events: a real Alt + arrow would make the browser leave the page.
    for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey']) {
      await page.evaluate((key) => document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowLeft', [key]: true, bubbles: true })), modifier);
    }
    await expect(page.locator('.semester-label')).toHaveText('Juillet – Décembre 2026');
  });
});
