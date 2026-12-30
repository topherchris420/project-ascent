import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const DC = '/dc?parcel=3313____0047';
const answer = (page: Page) => page.getByRole('region', { name: 'The short answer' });
const foldTitle = (page: Page, title: string) =>
  page.locator('details[data-studio-fold] > summary').filter({ hasText: title });
const accessible = async (page: Page) => {
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(axe.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
};

for (const [name, path, caution] of [
  ['DC house', DC, /disagree with each other/],
  ['DC condo', '/dc/condos?parcel=2528____2001', /met \d of 9 accuracy criteria/],
  ['Maryland house', '/maryland?parcel=161301059818', /met \d of 9 accuracy criteria/],
] as const)
  test(`${name}: value, reliability, sales and next steps come first on a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    await expect(page.getByTestId('studio-estimate')).toHaveText(/^\$[\d,]+$/);
    const short = answer(page);
    await expect(short.locator('.brief-verdict')).toHaveText(/Estimate with stated limits|Supported by the evidence/);
    // A failed study or a wide disagreement is stated here, never only inside a closed section.
    await expect(short).toContainText(caution);
    await expect(short).toContainText(/\d of \d evidence checks pass/);
    await expect(short).toContainText('The newest recorded sale here is');
    await expect(short.locator('.home-answer-sales > li')).toHaveCount(3);
    await expect(short.locator('.home-answer-sales > li').first()).toContainText(
      /Sold for \$[\d,]+ on \w{3} \d+, \d{4} · [\d.]+ miles? away/,
    );
    await expect(short.locator('.home-answer-steps > li')).toHaveCount(3);
    // Everything else is on the page, closed.
    const folds = page.locator('details[data-studio-fold]');
    await expect(folds).toHaveCount(6);
    expect(await folds.evaluateAll(all => all.map(item => (item as HTMLDetailsElement).open))).toEqual(
      Array(6).fill(false),
    );
    await expect(page.getByRole('link', { name: 'Open professional report', exact: true })).toBeVisible();
    // It was about 33 phone screens; hold the closed page to a third of that.
    const screens = await page.evaluate(() => document.documentElement.scrollHeight / window.innerHeight);
    expect(screens).toBeLessThan(11);
    await accessible(page);
  });

test('one control opens every section and closes them again', async ({ page }) => {
  await page.goto(DC);
  await expect(page.getByRole('region', { name: 'Your Home Decision Brief' })).toBeHidden();
  await page.getByRole('button', { name: 'Open all sections' }).click();
  await expect(page.getByRole('region', { name: 'Your Home Decision Brief' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Homeowner intelligence dashboard' })).toBeVisible();
  await expect(page.getByRole('group', { name: /^Price axis\./ })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Pricing strategy simulator' })).toBeVisible();
  await expect(page.getByLabel('Subject condition rating', { exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Property Evidence Passport' })).toBeVisible();
  await accessible(page);
  await page.getByRole('button', { name: 'Close all sections' }).click();
  await expect(page.getByRole('region', { name: 'Your Home Decision Brief' })).toBeHidden();
});

test('a link into a closed section opens it and goes there, and works again after it is closed', async ({ page }) => {
  await page.goto(DC);
  const sales = answer(page).getByRole('link', { name: 'See every sale and its adjustments' });
  const title = foldTitle(page, 'Every sale and its adjustments');
  await sales.click();
  await expect(page).toHaveURL(/#studio-evidence$/);
  await expect(page.getByRole('group', { name: /^Price axis\./ })).toBeInViewport();
  await title.click();
  await expect(page.getByRole('group', { name: /^Price axis\./ })).toBeHidden();
  // The address already ends in this section, so the browser reports no change.
  await sales.click();
  await expect(page.getByRole('group', { name: /^Price axis\./ })).toBeInViewport();
});

test('an address that ends in a section opens there once the home has loaded', async ({ page }) => {
  await page.goto(`${DC}#homeowner-workbench`);
  await expect(page.getByRole('region', { name: 'Homeowner intelligence dashboard' })).toBeInViewport();
  await page.goto(`${DC}#brief-missing`);
  await expect(page.getByRole('heading', { name: /Which facts about your home are missing/ })).toBeInViewport();
  // An address that names nothing on the page is not an error.
  await page.goto(`${DC}#%E0%A4%A`);
  await expect(answer(page)).toBeVisible();
});

test('the short answer follows a changed assumption and says the result is no longer the original', async ({
  page,
}) => {
  await page.goto(DC);
  await expect(answer(page)).not.toContainText('uses your changes');
  await page.getByRole('button', { name: 'Open all sections' }).click();
  await page.getByLabel('Subject condition rating', { exact: true }).selectOption('3');
  await expect(answer(page)).toContainText('This result uses your changes');
  await page.reload();
  await expect(answer(page)).toContainText('This result uses your changes');
});

test('the registered sample keeps its full layout', async ({ page }) => {
  await page.goto('/demo');
  await expect(page.getByRole('region', { name: 'Your Home Decision Brief' })).toBeVisible();
  await expect(page.locator('details[data-studio-fold]')).toHaveCount(0);
  await expect(answer(page)).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Pricing decision progress' })).toBeVisible();
});

test('a home is shared by its address alone', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }));
  await page.goto(`${DC}&invite=secret#studio-report`);
  await answer(page).getByRole('button', { name: 'Share this home' }).click();
  await expect(answer(page).getByRole('status').filter({ hasText: 'Link copied.' })).toBeVisible();
  const origin = new URL(page.url()).origin;
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${origin}${DC}`);
});

test('a shared home link names the home and never its price', async ({ request }) => {
  for (const [path, title] of [
    [DC, '313 Shepherd Street NW, Washington, DC 20011'],
    ['/maryland?parcel=161301059818', '7300 Maple Ave, Takoma Park, MD 20912'],
    ['/dc/condos?parcel=2528____2001', '2123 California Street NW Unit A1, Washington, DC 20008'],
  ]) {
    const html = await (await request.get(path, { headers: { 'user-agent': 'facebookexternalhit/1.1' } })).text();
    expect(html).toContain(`<meta property="og:title" content="${title}"`);
    const head = html.match(/<meta [^>]*>/g)!.join('\n');
    expect(head).not.toMatch(/\$\d/);
    expect(head).toContain('name="robots" content="noindex"');
  }
});
