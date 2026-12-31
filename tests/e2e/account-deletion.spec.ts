import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { randomUUID } from 'node:crypto';

test('review, cancel, correct a mistake, delete and return signed out on mobile', async ({ page, baseURL }) => {
  test.skip(
    baseURL !== 'http://localhost:3040' || process.env.ASCENT_VERIFY_CACHED_LIVE === 'true',
    'Local synthetic only',
  );
  const email = randomUUID() + '@example.test';
  const password = 'browser synthetic password';
  const response = await page.request.post('/api/auth/register', {
    headers: { origin: baseURL! },
    data: { email, password, name: 'Disposable Browser' },
  });
  expect(response.status()).toBe(200);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/account/security');
  const review = page.getByRole('button', { name: 'Review what will be deleted' });
  await review.click();
  const section = page.getByRole('region', { name: 'Delete account' });
  await expect(section).toContainText('entire workspace');
  const confirmation = section.getByLabel(/Type DELETE/);
  await confirmation.fill('mistake');
  await section.getByRole('button', { name: 'Cancel' }).click();
  await review.click();
  await expect(confirmation).toHaveValue('');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  const submit = section.getByRole('button', { name: 'Permanently delete my account' });
  await section.getByLabel('Current password').fill(password);
  await confirmation.fill('DELETE');
  await submit.click();
  await expect(section.getByRole('alert')).toContainText('exactly');
  await confirmation.fill('DELETE ' + email);
  await submit.click();
  await expect(page.getByRole('heading', { name: 'Account deleted' })).toBeVisible();
  expect((await page.context().cookies()).some(item => item.name === 'ascent_session')).toBe(false);
  expect(await (await page.request.get('/api/auth/me')).json()).toEqual({ user: null });
});

test('MFA deletion with a lost response never claims success or automatically resubmits', async ({ page, baseURL }) => {
  test.skip(
    baseURL !== 'http://localhost:3040' || process.env.ASCENT_VERIFY_CACHED_LIVE === 'true',
    'Local synthetic only',
  );
  const { TOTP, Secret } = await import('otpauth');
  const email = randomUUID() + '@example.test';
  const password = 'browser disposable credentials';
  const post = async (path: string, data: Record<string, string>) => {
    const response = await page.request.post(path, { headers: { origin: baseURL! }, data });
    expect(response.status()).toBe(200);
    return response.json();
  };
  await post('/api/auth/register', { email, password, name: 'MFA Browser' });
  const { secret } = await post('/api/account/security', { action: 'setup', password });
  const { recoveryCodes } = await post('/api/account/security', {
    action: 'enable',
    code: new TOTP({ secret: Secret.fromBase32(secret) }).generate(),
  });
  await post('/api/auth/login', { email, password, code: recoveryCodes[0] });
  await page.goto('/account/security');
  await page.getByRole('button', { name: 'Review what will be deleted' }).click();
  const section = page.getByRole('region', { name: 'Delete account' });
  await section.getByLabel('Current password').fill(password);
  await section.getByLabel('Fresh authenticator or unused recovery code').fill(recoveryCodes[1]);
  await section.getByLabel(/Type DELETE/).fill('DELETE ' + email);
  let attempts = 0;
  await page.route('**/api/account/delete', async route => {
    attempts++;
    const result = await route.fetch({ maxRetries: 0 });
    expect(result.status()).toBe(200);
    await route.abort('connectionreset');
  });
  await section.getByRole('button', { name: 'Permanently delete my account' }).click();
  await expect(section.getByRole('alert')).toContainText('could not be confirmed');
  await expect(section.getByLabel('Current password')).toHaveValue('');
  await expect(section.getByLabel('Fresh authenticator or unused recovery code')).toHaveValue('');
  expect(
    (
      await page.request.post('/api/auth/login', {
        headers: { origin: baseURL! },
        data: { email, password, code: recoveryCodes[2] },
      })
    ).status(),
  ).toBe(401);
  expect(attempts).toBe(1);
});
