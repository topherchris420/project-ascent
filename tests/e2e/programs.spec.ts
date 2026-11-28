import { test, expect } from '@playwright/test';

test('Prince George’s screens against current county limits without guessing the property type', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/programs');
  await page.getByRole('radio', { name: 'Prince George’s County, MD' }).check();
  const pathway = page.getByRole('article', { name: 'Pathway to Purchase' });
  const price = page.getByLabel('Price you expect to pay ($)');
  await price.fill('460000');
  await expect(pathway.getByText(/within the new-construction limit only/)).toBeVisible();
  await price.fill('486000');
  await expect(pathway.getByText(/over both published limits/)).toBeVisible();
  await expect(pathway.getByRole('link', { name: /Official page/ })).toHaveAttribute(
    'href',
    /princegeorgescountymd\.gov.*pathway-to-purchase/,
  );
  await page.getByLabel('People in your household').fill('4');
  await page.getByLabel('Yearly household income before taxes ($)').fill('199301');
  await expect(
    page.getByRole('article', { name: 'Homeownership Equity Program' }).getByText(/is over \$199,300/),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
