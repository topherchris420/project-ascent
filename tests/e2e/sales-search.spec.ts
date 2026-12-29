import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { activeSalesVersion, SALES_SNAPSHOT_DIR } from '../../src/lib/market-search-data';

const DC_CONDOS = '/sales?dataset=original&q=2+bed+condos+in+20009+under+%24700k+in+the+last+6+months';
const MD_HOUSES = '/sales?dataset=original&q=Houses+in+Silver+Spring+between+%24500k+and+%24750k';

const salesTable = (page: Page) =>
  page.getByRole('table').filter({ has: page.getByRole('columnheader', { name: 'Living area', exact: true }) });
const accessible = async (page: Page) => {
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(axe.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))).toEqual([]);
};

for (const width of [390, 320]) {
  test(`on a ${width}px phone every sale shows its price without scrolling sideways`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(MD_HOUSES);
    const table = salesTable(page);
    const first = table.getByRole('row').nth(1);
    await first.scrollIntoViewIfNeeded();
    // Rendered text (innerText) is what a reader sees: each cell carries a desktop and a phone wording, one hidden.
    // The row keeps its table semantics while it is laid out as a card.
    await expect(first.getByRole('rowheader')).toContainText('Silver Spring, MD');
    const cells = first.getByRole('cell');
    await expect(cells).toHaveCount(5);
    await expect(cells.nth(1)).toHaveText(/^\$\d{3},\d{3}$/, { useInnerText: true });
    await expect(cells.nth(1)).toBeInViewport({ ratio: 1 });
    await expect(cells.nth(0)).toHaveText(/^Sold \w{3} \d{1,2}, \d{4}$/, { useInnerText: true });
    // Maryland records carry no room count; the phone layout names the gap instead of a bare "Not recorded".
    await expect(cells.nth(2)).toHaveText('No room count', { useInnerText: true });
    await expect(cells.nth(4)).toHaveText(/^\$\d+\/sq ft$/, { useInnerText: true });
    const sideways = await page.locator('.sales-table-wrap').evaluate(el => el.scrollWidth - el.clientWidth);
    expect(sideways).toBeLessThanOrEqual(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await accessible(page);
  });
}

test('on a desktop the sales stay a six-column table under their headings', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(DC_CONDOS);
  const table = salesTable(page);
  for (const heading of ['Home', 'Sold', 'Price', 'Rooms', 'Living area', '$/sq ft'])
    await expect(table.getByRole('columnheader', { name: heading, exact: true })).toBeVisible();
  const first = table.getByRole('row').nth(1);
  // No phone-only labels leak into the columns.
  await expect(first.getByRole('cell').nth(0)).toHaveText(/^\w{3} \d{1,2}, \d{4}$/, { useInnerText: true });
  await expect(first.getByRole('cell').nth(4)).toHaveText(/^\$\d+$/, { useInnerText: true });
  await page.goto(MD_HOUSES);
  await expect(salesTable(page).getByRole('row').nth(1).getByRole('cell').nth(2)).toHaveText('Not recorded', {
    useInnerText: true,
  });
  await accessible(page);
});

test('sales search is explicit about dates, coverage and partial answers', async ({ page }) => {
  await page.goto('/sales?' + new URLSearchParams({ q: 'houses in Arlington, VA under $700k' }));
  await expect(page.getByText(/Virginia is outside this sales snapshot/)).toBeVisible();
  await expect(page.getByText(/No covered sales can be searched/)).toBeVisible();
  await expect(salesTable(page)).toHaveCount(0);

  const search = page.getByRole('searchbox', { name: 'Describe the sales you want to see' });
  await search.fill('DC houses sold before 2025');
  await search.press('Enter');
  await expect(page.getByText('Sold through Dec 31, 2024, using all earlier records available')).toBeVisible();
  await expect(salesTable(page).getByRole('row').nth(1).getByRole('cell').first()).toHaveText(/2024/);

  await search.fill('DC houses with a garage');
  await search.press('Enter');
  await expect(page.getByText('These results only reflect the filters listed above.')).toBeVisible();
  await expect(page.getByText(/Sale records do not record parking or garages/)).toBeVisible();
});

test('a buyer can browse sales, revisit a result page and start a fresh sort on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(MD_HOUSES);
  await page.getByRole('link', { name: 'View individual sales' }).click();
  const heading = page.locator('#sales-list-title');
  await expect(heading).toBeInViewport();
  await expect(heading).toHaveText(/^Sales 1–50 of /);
  const nav = page.getByRole('navigation', { name: 'Sales result pages' }).first();
  await expect(nav.getByRole('link', { name: 'Previous page' })).toHaveCount(0);
  const lowestPrice = page.getByRole('link', { name: 'Lowest price', exact: true });
  await lowestPrice.click();
  await expect(lowestPrice).toHaveAttribute('aria-current', 'true');
  const row = salesTable(page).getByRole('row').nth(1);
  const firstHome = await row.innerText();
  await nav.getByRole('link', { name: 'Next page' }).click();
  await expect(heading).toHaveText(/^Sales 51–100 of /);
  await expect(heading).toBeInViewport();
  await expect(row).not.toHaveText(firstHome, { useInnerText: true });
  expect(new URL(page.url()).searchParams.get('sort')).toBe('price-low');
  const pageTwo = page.url();
  await page.reload();
  await expect(heading).toHaveText(/^Sales 51–100 of /);
  await nav.getByRole('link', { name: 'Previous page' }).click();
  await expect(heading).toHaveText(/^Sales 1–50 of /);
  await expect(row).toHaveText(firstHome, { useInnerText: true });
  await page.goBack();
  await expect(page).toHaveURL(pageTwo);
  await expect(heading).toHaveText(/^Sales 51–100 of /);
  await page.getByRole('link', { name: 'Newest first' }).click();
  await expect(heading).toHaveText(/^Sales 1–50 of /);
});

test('the film stays pinned while current search and pagination use the refreshed release', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(MD_HOUSES);
  const heading = page.locator('#sales-list-title');
  await expect(heading).toHaveText('Sales 1–50 of 934');
  await expect(page.getByText('$625,000', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Sep 25, 2025 – Sep 24, 2026', { exact: true }).first()).toBeVisible();

  await page.goto(MD_HOUSES.replace('dataset=original&', ''));
  const active = activeSalesVersion();
  await expect(page).toHaveURL(url => url.searchParams.get('dataset') === active);

  const release = readdirSync(join(SALES_SNAPSHOT_DIR, 'releases'))[0].split('.')[0];
  await page.goto(MD_HOUSES.replace('dataset=original', `dataset=${release}`));
  await expect(page.getByText('Refreshed recorded-sales dataset.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Refresh provenance' })).toBeVisible();
  const version = new URL(page.url()).searchParams.get('dataset');
  expect(version).toBe(release);
  const row = salesTable(page).getByRole('row').nth(1);
  await expect(row.getByRole('link', { name: 'Refresh source' })).toHaveAttribute('href', '#md-sdat-assessments');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await accessible(page);
  const next = page.getByRole('link', { name: 'Next page' }).first();
  await next.click();
  await expect(heading).toHaveText(/^Sales 51–100 of /);
  await expect(heading).toBeInViewport();
  expect(new URL(page.url()).searchParams.get('dataset')).toBe(version);
  await page.reload();
  await expect(heading).toHaveText(/^Sales 51–100 of /);
  await page.getByRole('link', { name: 'Highest price', exact: true }).click();
  await expect(heading).toHaveText(/^Sales 1–50 of /);
  expect(new URL(page.url()).searchParams.get('dataset')).toBe(version);
  await page.goto('/sales?dataset=unknown');
  await expect(page.getByRole('heading', { name: 'This page isn’t here.', exact: true })).toBeVisible();
  await expect(salesTable(page)).toHaveCount(0);
});

test('a dead end offers searches that find sales, with counts that hold', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/sales?dataset=original&q=3+bedroom+houses+in+Bethesda');
  await expect(page.getByRole('heading', { name: 'Searches that do find sales' })).toBeVisible();
  await accessible(page);
  const option = page.getByRole('link', { name: /Homes of every size, without the room filter/ });
  const count = (await option.innerText()).match(/([\d,]+) sales/)![1];
  await option.click();
  await expect(
    page.getByRole('heading', { name: 'How Ascent read “houses in Bethesda last 12 months”' }),
  ).toBeInViewport();
  await expect(page.locator('.sales-tiles dd').first()).toHaveText(count);
  await expect(page.getByText(/Maryland results include homes of every size/)).toBeVisible();
  await expect(page.getByRole('searchbox')).toHaveValue('houses in Bethesda last 12 months');
  expect(new URL(page.url()).searchParams.get('dataset')).toBe('original');
});

test('filters are changed by tapping, and Back restores the earlier search', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(`${DC_CONDOS}&sort=price-low`);
  const remove = page.getByRole('link', { name: 'Remove filter: Exactly 2 bedrooms' });
  await remove.click();
  await expect(remove).toHaveCount(0);
  await expect(page.getByText('ZIP 20009', { exact: true })).toBeVisible();
  expect(new URL(page.url()).searchParams.get('sort')).toBe('price-low');

  const lookBack = page.getByRole('navigation', { name: 'Change how far back to look' });
  await expect(lookBack.getByRole('link', { name: '6 months' })).toHaveAttribute('aria-current', 'true');
  await lookBack.getByRole('link', { name: '2 years' }).click();
  await expect(lookBack.getByRole('link', { name: '2 years' })).toHaveAttribute('aria-current', 'true');
  await page.getByRole('link', { name: 'Up to $800,000' }).click();
  await expect(page.getByText('Sold for $800,000 or less', { exact: true })).toBeVisible();

  const band = page.getByRole('row').filter({ has: page.getByRole('link', { name: '$300k–$500k' }) });
  const count = (await band.getByRole('cell').first().innerText()).trim();
  await band.getByRole('link').click();
  await expect(page.getByText('Sold for $300,000 to $499,999', { exact: true })).toBeVisible();
  await expect(page.locator('.sales-tiles dd').first()).toHaveText(count);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await accessible(page);
  await page.goBack();
  await expect(page.getByText('Sold for $800,000 or less', { exact: true })).toBeVisible();
});
