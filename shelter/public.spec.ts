import { test, expect } from '@playwright/test';

test('S1 Russian home links to a populated cat catalogue and profile', async ({ page, baseURL }) => {
  await page.route('**/*', route => {
    const req = route.request();
    return req.method() === 'GET' && new URL(req.url()).origin === baseURL &&
      ['document', 'stylesheet'].includes(req.resourceType()) ? route.continue() : route.abort();
  });
  expect((await page.goto('/ru'))?.status()).toBe(200);
  await expect(page.locator('h1')).toContainText('Pro Anima');
  await expect(page.locator('a[href="/ru/cats"]').first()).toBeAttached();
  expect((await page.goto('/ru/cats'))?.status()).toBe(200);
  const card = page.locator('a.cat-card[href^="/ru/cats/"]').first();
  await expect(card).toBeVisible();
  const name = await card.locator('.cat-card-name').innerText();
  expect(name.trim()).not.toBe('');
  const path = await card.getAttribute('href');
  await card.click();
  await expect(page).toHaveURL(baseURL + path);
  await expect(page.locator('h1')).toHaveText(name);
});
