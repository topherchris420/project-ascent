import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const questions = [
  'What does the evidence suggest about value?',
  'Which sales support it?',
  'How reliable and current is the evidence?',
  'Which facts about your home are missing?',
  'What would each choice mean financially?',
  'Which assumptions move each outcome most?',
  'What should you get before deciding?',
];
const brief = (page: Page) => page.getByRole('region', { name: 'Your Home Decision Brief' });
const accessible = async (page: Page) => {
  // A just-pressed button fades its colours over 0.2s; sampled mid-fade, axe reports a contrast failure the
  // settled page does not have. Let running CSS transitions finish (infinite animations are not transitions).
  await page.waitForFunction(() =>
    document.getAnimations().every(a => !(a instanceof CSSTransition) || a.playState !== 'running'),
  );
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(axe.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
};

for (const width of [1440, 390, 320]) {
  test(`the brief answers seven questions with traced figures at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('/demo');
    await expect(page.getByTestId('studio-estimate')).toHaveText('$963,010');
    const panel = brief(page);
    await expect(panel.getByRole('heading', { level: 2, name: 'Your Home Decision Brief' })).toBeVisible();
    for (const question of questions)
      await expect(
        panel.getByRole('heading', { level: 3, name: new RegExp(question.replace('?', '\\?')) }),
      ).toBeVisible();
    await expect(panel.getByText('Practice estimate · fictional data')).toBeVisible();
    await expect(panel.locator('.brief-figure.lead').first()).toContainText('$963,010');
    await expect(panel.locator('.brief-figure.lead').first()).toContainText('Calculation');
    await expect(panel).toContainText('not a confidence interval');
    await expect(panel).toContainText('No choice can be fully computed yet');
    // The jump links work from the keyboard and land on the question.
    const missing = panel
      .getByRole('navigation', { name: 'Brief questions' })
      .getByRole('link', { name: 'Missing facts' });
    await missing.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#brief-missing$/);
    await expect(panel.getByRole('heading', { name: /Which facts about your home are missing/ })).toBeInViewport();
    await accessible(page);
    expect(errors).toEqual([]);
  });
}

for (const width of [1440, 390]) {
  test(`a question bar follows the reader through the brief at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/demo');
    await expect(page.getByTestId('studio-estimate')).toHaveText('$963,010');
    // The text arrives before the page is revealed, and a hidden section has no position to scroll to.
    await expect(page.getByTestId('studio-estimate')).toBeVisible();
    const bar = page.getByRole('navigation', { name: 'Brief progress' });
    const scrollTo = (id: string) =>
      page.evaluate(target => {
        const el = document.getElementById(target)!;
        window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 40);
      }, id);
    // Hidden while the brief's own question links are on screen.
    await expect(bar).toBeHidden();
    await scrollTo('brief-reliability');
    await expect(bar).toBeVisible();
    await expect(bar).toBeInViewport();
    await expect(bar.locator('[aria-current="location"]')).toHaveText('Reliability');
    // A link lands on its question below the bar, not under it.
    await bar.getByRole('link', { name: 'Before deciding' }).click();
    await expect(page).toHaveURL(/#brief-next$/);
    await expect(bar.locator('[aria-current="location"]')).toHaveText('Before deciding');
    const heading = page.getByRole('heading', { name: /What should you get before deciding/ });
    const [headingBox, barBox] = await Promise.all([heading.boundingBox(), bar.boundingBox()]);
    expect(headingBox!.y).toBeGreaterThanOrEqual(barBox!.y + barBox!.height);
    // It leaves with the brief, and stays out of the tab order while hidden.
    await page.evaluate(() => {
      const list = document.querySelector('.brief-questions')!;
      window.scrollTo(0, list.getBoundingClientRect().bottom + window.scrollY + 200);
    });
    await expect(bar).toBeHidden();
    await accessible(page);
  });
}

test('financial inputs flow into the brief, and Ask Ascent explains with references', async ({ page }) => {
  await page.goto('/demo');
  const home = page.getByRole('region', { name: 'Homeowner intelligence dashboard' });
  await home.getByRole('button', { name: 'Compare Decisions', exact: true }).click();
  await home.getByRole('button', { name: 'Try illustrative financial inputs' }).click();
  const panel = brief(page);
  await expect(panel).toContainText('6 of 6 choices can be computed');
  await expect(panel).toContainText('Ascent does not rank them');
  await expect(panel.getByText('Break-even thresholds', { exact: true })).toBeVisible();
  await expect(panel).toContainText('Sale price at which selling matches continuing to own');
  await expect(panel).toContainText('Every setting matches Ascent’s practice defaults');
  // The Compare panel shows the exact re-runs behind those answers.
  await expect(home.getByText('Not included:')).toBeVisible();
  await expect(home.getByRole('heading', { name: 'What would change these results' })).toBeVisible();
  await expect(home.getByRole('table', { name: /Change in net position at month 60/ })).toBeVisible();
  await expect(home.getByRole('table', { name: /Net position at each holding period/ })).toBeVisible();
  await expect(home.getByRole('columnheader', { name: '5 yr (yours)' })).toBeVisible();
  await expect(home.locator('.home-breakevens > div')).toHaveCount(5);
  await accessible(page);
  await home.getByRole('button', { name: 'Ask Ascent', exact: true }).click();
  await home.getByRole('button', { name: 'Why is my home valued this way?', exact: true }).click();
  await expect(home).toContainText('weighted average of 6 recorded sales');
  await expect(home).toContainText('References: valuation');
  await home.getByRole('button', { name: 'Which sale influences the estimate most?', exact: true }).click();
  await expect(home).toContainText('carries the most weight');
  await home.getByRole('button', { name: 'What would I receive after selling costs?', exact: true }).click();
  await expect(home).toContainText('proceeds before your mortgage payoff');
  await accessible(page);
});

test('with fewer than three eligible sales the brief and headline decline to state a value', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      'ascent.practice-studio.v1',
      JSON.stringify({
        assumptions: {
          sqftRate: 110,
          bedroomValue: 12000,
          bathroomValue: 15000,
          conditionValue: 14000,
          monthlyTrend: 0,
          maxDistanceMiles: 3,
          maxAgeDays: 180,
          maxSizeRatio: 1.35,
        },
        exclusions: ['landing-c1', 'landing-c2', 'landing-c3', 'landing-c4'].map(id => ({
          id,
          reason: 'Removed to test abstention',
        })),
        listPrice: null,
        commissionPercent: 2.5,
        closingPercent: 1,
        concessions: 0,
        payoff: 0,
      }),
    ),
  );
  await page.goto('/demo');
  await expect(page.getByText('Draft restored on this device.')).toBeVisible();
  await expect(page.getByTestId('studio-estimate')).toHaveText('Not stated');
  const panel = brief(page);
  await expect(panel.locator('.brief-verdict')).toHaveText(/Value not stated/);
  await expect(panel.getByRole('heading', { name: 'Why no value is stated' })).toBeVisible();
  await expect(panel).toContainText('Only 2 eligible recorded sales');
  await expect(panel).toContainText('licensed appraisal');
  await expect(page.getByRole('region', { name: 'Pricing strategy simulator' })).toContainText(
    'Ascent is not stating a value for this home',
  );
  await expect(page.getByRole('region', { name: 'Homeowner intelligence dashboard' })).toContainText('Not stated');
  await accessible(page);
  await page.getByRole('button', { name: 'Reset to original' }).click();
  await expect(page.getByTestId('studio-estimate')).toHaveText('$963,010');
});

for (const [name, path, verdict, expected] of [
  ['DC', '/dc?parcel=3313____0047', /Supported by the evidence|Estimate with stated limits/, 'Calibrated 80% range'],
  ['Maryland', '/maryland?parcel=161301059818', /Estimate with stated limits/, 'Bedroom and bathroom counts'],
  ['DC condo', '/dc/condos?parcel=2528____2001', /Estimate with stated limits/, 'HOA dues'],
] as const)
  test(`${name}: the brief follows the property's market evidence`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(path);
    await expect(page.getByTestId('studio-estimate')).toHaveText(/^\$[\d,]+$/);
    await page.getByRole('button', { name: 'Open all sections' }).click();
    const panel = brief(page);
    await expect(panel.locator('.brief-verdict')).toHaveText(verdict);
    await expect(panel).toContainText(expected);
    await expect(panel).toContainText('this is a snapshot, not a live feed');
    if (name !== 'DC') await expect(panel).toContainText('did not pass');
    await accessible(page);
  });

test('brief navigation reveals focused links and restores the current question', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/demo');
  await expect(page.getByTestId('studio-estimate')).toHaveText('$963,010');
  await expect(page.getByTestId('studio-estimate')).toBeVisible();
  const bar = page.getByRole('navigation', { name: 'Brief progress' });
  await page.evaluate(() => {
    const el = document.getElementById('brief-next')!;
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 40);
  });
  await expect(bar).toBeVisible();
  await expect(bar.locator('[aria-current="location"]')).toHaveText('Before deciding');
  const first = bar.getByRole('link', { name: 'Value', exact: true });
  const current = bar.getByRole('link', { name: 'Before deciding', exact: true });
  const inset = (el: Element) => {
    const link = el.getBoundingClientRect();
    const row = el.closest('ol')!.getBoundingClientRect();
    return link.left >= row.left + 3 && link.right <= row.right - 3 && link.top >= row.top + 3 && link.bottom <= row.bottom - 3;
  };
  const y = await page.evaluate(() => window.scrollY);
  await first.focus();
  await expect(first).toBeFocused();
  await expect.poll(() => first.evaluate(inset)).toBe(true);
  expect(await current.evaluate(inset)).toBe(false);
  await first.evaluate(el => (el as HTMLElement).blur());
  await expect.poll(() => current.evaluate(inset)).toBe(true);
  await first.focus();
  await expect.poll(() => first.evaluate(inset)).toBe(true);
  for (const name of ['Sales', 'Reliability', 'Missing facts', 'Choices', 'What moves it', 'Before deciding']) {
    await page.keyboard.press('Tab');
    const link = bar.getByRole('link', { name, exact: true });
    await expect(link).toBeFocused();
    await expect.poll(() => link.evaluate(inset)).toBe(true);
  }
  expect(Math.abs(await page.evaluate(() => window.scrollY) - y)).toBeLessThanOrEqual(1);
});
