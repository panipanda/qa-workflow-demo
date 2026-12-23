import { test, expect } from '@playwright/test';

test('S2 draft → publish → withdraw across three public locales', async ({ page, browser, baseURL }) => {
  const local = 'http://127.0.0.1:8095';
  expect(baseURL).toBe(local);
  await page.context().route('**/*', route =>
    new URL(route.request().url()).origin === local ? route.continue() : route.abort());
  const visitor = await browser.newContext({ baseURL: local, serviceWorkers: 'block' });
  // Independent fixtures for repeated executions in the same disposable database.
  const suffix = String(test.info().repeatEachIndex).replace(/\d/g, digit => String.fromCharCode(97 + Number(digit)));
  const names = { ru: 'Кот Кварц', en: 'Qaquartz' + suffix, sr: 'Mačak Kvarc' };
  const slug = names.en.toLowerCase();
  async function checkPublic(visible: boolean) {
    for (const [lang, name] of Object.entries(names)) {
      const list = '/' + lang + '/cats';
      const catalogue = await visitor.request.get(list, { maxRedirects: 0 });
      expect(catalogue.status(), list).toBe(200);
      expect((await catalogue.text()).includes('/cats/' + slug + '"'), list).toBe(visible);
      const profile = await visitor.request.get(list + '/' + slug, { maxRedirects: 0 });
      expect(profile.status(), lang).toBe(visible ? 200 : 404);
      if (visible) expect(await profile.text()).toContain(name);
    }
  }
  try {
    await page.goto('/admin');
    await expect(page).toHaveURL(local + '/admin/login');
    await page.locator('input[name=password]').fill('dev-password-123'); // public devAdmin fixture
    await page.locator('form[action="/admin/login"] button[type=submit]').click();
    await page.locator('a[href="/admin/cats/new"]').click();
    for (const [lang, name] of Object.entries(names)) {
      await page.locator('[name=name_' + lang + ']').fill(name);
      await page.locator('[name=description_' + lang + ']').fill('QA fixture ' + lang);
    }
    await page.locator('[name=location]').selectOption('IN_SHELTER');
    await page.locator('[name=adoptionStage]').selectOption('FOR_ADOPTION');
    for (const [step, visible] of [false, true, false].entries()) {
      await test.step(['Draft', 'Publish', 'Withdraw'][step], async () => {
        const status = page.locator('select[name=published]');
        await status.selectOption(String(visible));
        await Promise.all([
          page.waitForEvent('framenavigated', frame => frame === page.mainFrame()),
          page.locator('form.admin-form:has(select[name=published]) button[type=submit]').click(),
        ]);
        await expect(page).toHaveURL(/\/admin\/cats\/\d+\?msg=(created|saved)$/);
        await expect(status).toHaveValue(String(visible));
        await checkPublic(visible);
      });
    }
    await page.locator('form[action="/admin/logout"] button').click();
    await page.goto('/admin');
    await expect(page).toHaveURL(local + '/admin/login');
  } finally {
    await visitor.close();
  }
});
