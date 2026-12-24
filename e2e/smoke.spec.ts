import { test, expect, type Page } from '@playwright/test';
import { races2026, drivers2024, teams2025, circuits } from '../src/data/wecData';

// Sample detail routes derived directly from the app's own data layer
const sampleRace = races2026[0];
const sampleDriver = drivers2024[0];
const sampleTeam = teams2025[0];
const sampleCircuit = circuits[0];

const routes: Array<{ path: string; expectedText: string | RegExp }> = [
  { path: '/', expectedText: /Season Stats|Hypercar|Last Race/i },
  { path: '/schedule', expectedText: 'Race Calendar' },
  { path: '/standings', expectedText: 'Championship Standings' },
  { path: '/drivers', expectedText: 'Drivers' },
  { path: '/teams', expectedText: /WEC Teams/i },
  { path: '/circuits', expectedText: 'Circuits' },
  { path: '/manufacturers', expectedText: /MANUFACTURERS/i },
  { path: '/championship', expectedText: /Championship|Manufacturers Championship|Standings/i },
  { path: '/timeline', expectedText: /Timeline|Season/i },
  { path: '/compare', expectedText: 'Driver Comparison' },
  { path: `/race/${sampleRace.id}`, expectedText: sampleRace.name },
  { path: `/drivers/${sampleDriver.id}`, expectedText: sampleDriver.lastName },
  { path: `/teams/${sampleTeam.id}`, expectedText: sampleTeam.name },
  { path: `/circuit/${sampleCircuit.id}`, expectedText: sampleCircuit.name },
];

async function assertNot404(page: Page, routeLabel: string) {
  await expect(
    page.getByText('You are off track', { exact: false }),
    `${routeLabel} should not render "You are off track" 404 heading`,
  ).toHaveCount(0);

  await expect(
    page.getByText('Off the Racing Line', { exact: false }),
    `${routeLabel} should not render "Off the Racing Line" 404 heading`,
  ).toHaveCount(0);

  await expect(
    page.locator('span').filter({ hasText: /^404$/ }),
    `${routeLabel} should not render the 404 marker`,
  ).toHaveCount(0);
}

async function waitForPageReady(page: Page) {
  await page.waitForLoadState('networkidle');
  // Wait for lazy route chunks (and NotFound if triggered) to mount before asserting.
  await expect(page.locator('h1').first()).toBeAttached();
  // /manufacturers omits a <main> landmark, so fall back to #root for the non-empty check.
  const mainCount = await page.locator('main').count();
  const container = mainCount > 0 ? page.locator('main').first() : page.locator('#root');
  await expect(container).toBeVisible();
  const bodyText = (await container.innerText()).trim();
  expect(bodyText.length, 'Expected page content container to render non-empty text').toBeGreaterThan(0);
}

test.describe('Route smoke tests — all routes render real content and not 404', () => {
  for (const route of routes) {
    test(`route ${route.path} renders content and not 404`, async ({ page }) => {
      await page.goto(route.path);
      await waitForPageReady(page);
      await assertNot404(page, route.path);
      await expect(page.locator('#root')).toContainText(route.expectedText);
    });
  }
});

test.describe('Content and live-bug smoke checks', () => {
  test('every race card on /schedule shows a date and a duration, none blank', async ({ page }) => {
    await page.goto('/schedule');
    await waitForPageReady(page);
    await assertNot404(page, '/schedule');

    const raceCards = page.locator('main a[href^="/race/"]');
    await expect(raceCards.first()).toBeVisible();

    const count = await raceCards.count();
    expect(count, 'Expected /schedule to render at least one race card').toBeGreaterThan(0);

    const problems: string[] = [];
    for (let i = 0; i < count; i++) {
      const card = raceCards.nth(i);
      const href = (await card.getAttribute('href')) ?? `(card #${i})`;
      const name = (await card.locator('h3').first().innerText().catch(() => '')).trim() || href;

      // Date sits next to the Calendar icon; duration sits next to the Clock icon.
      const dateText = (
        await card.locator('svg.lucide-calendar').locator('xpath=following-sibling::span[1]').innerText().catch(() => '')
      ).trim();
      const durationText = (
        await card.locator('svg.lucide-clock').locator('xpath=following-sibling::span[1]').innerText().catch(() => '')
      ).trim();

      if (!dateText || /invalid date/i.test(dateText)) {
        problems.push(`${name} (${href}): blank or invalid date ("${dateText}")`);
      }
      if (!durationText) {
        problems.push(`${name} (${href}): blank duration`);
      }
    }

    expect(problems, `Race cards missing date or duration:\n${problems.join('\n')}`).toEqual([]);
  });

  test('clicking the first race card on /schedule lands on a real race page, not 404', async ({ page }) => {
    await page.goto('/schedule');
    await waitForPageReady(page);

    const firstRaceCard = page.locator('main a[href^="/race/"]').first();
    await expect(firstRaceCard).toBeVisible();
    const targetHref = await firstRaceCard.getAttribute('href');

    await firstRaceCard.click();
    await page.waitForURL(new RegExp(`${targetHref?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
    // Wait until the previous /schedule page unmounts and the lazy RaceProfile/NotFound chunk renders an h1.
    await expect(page.getByRole('heading', { name: 'Race Calendar' })).toHaveCount(0);
    await expect(page.locator('h1').first()).toBeVisible();
    await waitForPageReady(page);
    await assertNot404(page, targetHref ?? 'first race card target');
  });

  test('home Last Race card shows a winner, not an empty card under the race name', async ({ page }) => {
    await page.goto('/');
    await waitForPageReady(page);

    const lastRaceCard = page
      .locator('div.glass-card')
      .filter({ has: page.getByRole('heading', { name: 'Last Race Result' }) })
      .first();
    await expect(lastRaceCard).toBeVisible();

    const raceName = (await lastRaceCard.locator('h4').first().innerText()).trim();
    expect(raceName.length, 'Last Race card should display a race name').toBeGreaterThan(0);

    const winnerLabel = lastRaceCard.getByText('Overall Winner', { exact: true });
    await expect(
      winnerLabel,
      `Last Race card for "${raceName}" should show an "Overall Winner" section`,
    ).toBeVisible();

    const winnerBlock = winnerLabel.locator('xpath=ancestor::div[1]/..');
    const winnerText = (await winnerBlock.locator('p').first().innerText()).trim();
    expect(winnerText.length, `Last Race card for "${raceName}" should show a non-empty winner name`).toBeGreaterThan(0);
  });

  test('home hero and Last Race card name the same race', async ({ page }) => {
    await page.goto('/');
    await waitForPageReady(page);

    const lastRaceCard = page
      .locator('div.glass-card')
      .filter({ has: page.getByRole('heading', { name: 'Last Race Result' }) })
      .first();
    await expect(lastRaceCard).toBeVisible();
    const cardRaceName = (await lastRaceCard.locator('h4').first().innerText()).trim();

    const heroLastRace = page.getByText(/^Last Race:\s*/);
    await expect(heroLastRace, 'Home hero should display a "Last Race:" reference when season is complete').toBeVisible();
    const heroText = (await heroLastRace.first().innerText()).trim();
    const heroRaceName = heroText.replace(/^Last Race:\s*/i, '').trim();

    expect(
      heroRaceName,
      `Home hero names "${heroRaceName}" while Last Race card names "${cardRaceName}"`,
    ).toBe(cardRaceName);
  });

  test('home 2026 standings card does not display "Round 2 / 8"', async ({ page }) => {
    await page.goto('/');
    await waitForPageReady(page);

    const standingsCard = page
      .locator('div.glass-card')
      .filter({ has: page.getByRole('heading', { name: 'Hypercar' }) })
      .first();
    await expect(standingsCard).toBeVisible();

    await expect(
      standingsCard.getByText('Round 2 / 8'),
      '2026 standings card on home page should not display stale "Round 2 / 8" badge',
    ).toHaveCount(0);
  });

  test('on /standings the 2026 season shows the champion on 115 points', async ({ page }) => {
    await page.goto('/standings');
    await waitForPageReady(page);

    await expect(page.getByText('2026 FIA World Endurance Championship')).toBeVisible();

    const championRow = page.locator('main a[href^="/drivers/"]').first();
    await expect(championRow, 'Expected at least one Hypercar driver standing row on /standings').toBeVisible();
    // The row's first font-racing span is the position ("1"); the points span is the bold, foreground-coloured
    // one, so target that instead of relying on span order.
    await expect(championRow.locator('span.font-racing.text-foreground')).toHaveText('115');
  });

  test('no uncaught page errors and no console errors on load on / and /schedule', async ({ page }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    // Vercel injects these two endpoints at the edge; vite preview returns 404 for them.
    const vercelPreviewPaths = [
      '/_vercel/insights/script.js',
      '/_vercel/speed-insights/script.js',
    ];

    page.on('pageerror', (err) => {
      pageErrors.push(`[${page.url()}] ${err.message}`);
    });
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const locationUrl = msg.location().url ?? '';
      const isVercelPreview404 =
        /status of 404/i.test(msg.text()) &&
        vercelPreviewPaths.some((path) => locationUrl.endsWith(path));
      if (isVercelPreview404) return;
      consoleErrors.push(`[${page.url()}] ${msg.text()}${locationUrl ? ` (${locationUrl})` : ''}`);
    });

    await page.goto('/');
    await waitForPageReady(page);

    await page.goto('/schedule');
    await waitForPageReady(page);

    expect(pageErrors, `Uncaught page errors:\n${pageErrors.join('\n')}`).toEqual([]);
    const embedErrors = consoleErrors.filter((err) =>
      /more than one relationship|race_results.*cars|PGRST201/i.test(err),
    );
    expect(
      embedErrors,
      `Ambiguous race_results/cars embed errors:\n${embedErrors.join('\n')}`,
    ).toEqual([]);
    expect(consoleErrors, `Console errors:\n${consoleErrors.join('\n')}`).toEqual([]);
  });

  test('every race card on /schedule lands on a real race page, not 404', async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto('/schedule');
    await waitForPageReady(page);
    await assertNot404(page, '/schedule');

    const raceCards = page.locator('main a[href^="/race/"]');
    await expect(raceCards.first()).toBeVisible();
    const hrefs = await raceCards.evaluateAll((els) =>
      els.map((el) => el.getAttribute('href')).filter((h): h is string => Boolean(h)),
    );
    expect(hrefs.length, 'Expected /schedule to link to at least one race page').toBeGreaterThan(0);

    for (const href of hrefs) {
      await page.goto(href);
      await waitForPageReady(page);
      await assertNot404(page, href);
      await expect(page.locator('h1').first(), `${href} should render a race heading`).toBeVisible();
    }
  });

  test('schedule shows no ROUND UNDEFINED', async ({ page }) => {
    await page.goto('/schedule');
    await waitForPageReady(page);
    await assertNot404(page, '/schedule');

    const text = await page.locator('main').innerText();
    expect(text, '/schedule must not render "ROUND UNDEFINED"').not.toMatch(/round\s+undefined/i);
  });
});
