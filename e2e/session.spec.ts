import { test, expect, chromium, type Page } from '@playwright/test';

async function openGame(page: Page, die = 11) {
  await page.addInitScript((die) => { Math.random = () => (die - 0.5) / 20; }, die);
  await page.goto('./');
  await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeEnabled();
}

test('work starts automatically, survives reload and can be cancelled into history', async ({ page }) => {
  await page.clock.install();
  await openGame(page);
  await page.getByRole('button', { name: 'Бросить d20' }).click();
  const active = page.getByRole('region', { name: 'Текущая сессия' });
  await expect(active).toContainText('11 + 10 = 21');
  await expect(active.getByRole('timer')).toHaveText('10:00');
  await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeDisabled();
  await page.clock.fastForward(120_000);
  await page.reload();
  await expect(page.getByRole('timer')).toHaveText('08:00');
  await page.getByRole('button', { name: 'История' }).click();
  await expect(page.getByText('Идёт', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Игра', exact: true }).click();
  await page.getByRole('button', { name: 'Отменить сессию' }).click();
  await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeEnabled();
  await page.getByRole('button', { name: 'История' }).click();
  await expect(page.getByText('Отменена', { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'История' }).click();
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page.getByRole('article')).toContainText('11 + 10 = 21');
});

test('equality selects the three-minute alternative and expiry creates no duplicate', async ({ page }) => {
  await page.clock.install();
  await openGame(page, 10);
  await page.getByRole('button', { name: 'Бросить d20' }).click();
  const active = page.getByRole('region', { name: 'Текущая сессия' });
  await expect(active).toContainText('Посмотреть короткое видео');
  await expect(active).toContainText('10 + 10 = 20');
  await expect(page.getByRole('timer')).toHaveText('03:00');
  await expect(page.getByRole('timer')).toHaveAttribute('aria-live', 'off');
  await page.clock.fastForward(181_000);
  await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeEnabled();
  await page.reload();
  await page.getByRole('button', { name: 'История' }).click();
  await expect(page.getByText('Завершена', { exact: true })).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(1);
});

test('the will pair chooses five-minute procrastination and reopens as completed after deadline', async ({ page }) => {
  await page.clock.install();
  await openGame(page, 1);
  await page.getByRole('radio', { name: 'Начать отложенную задачу' }).check();
  await page.getByRole('button', { name: 'Бросить d20' }).click();
  await expect(page.getByRole('timer')).toHaveText('05:00');
  await expect(page.getByRole('region', { name: 'Текущая сессия' })).toContainText('Воля 10');
  await page.clock.pauseAt(new Date(Date.now() + 601_000));
  await page.reload();
  await page.clock.resume();
  await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeEnabled();
  await page.getByRole('button', { name: 'История' }).click();
  await expect(page.getByText('Завершена', { exact: true })).toBeVisible();
  await expect(page.getByRole('article')).toContainText('Полистать развлекательную ленту');
});

test('two tabs and a double click accept only one session', async ({ page, context }) => {
  await openGame(page);
  const other = await context.newPage();
  await openGame(other, 10);
  await Promise.all([
    page.getByRole('button', { name: 'Бросить d20' }).evaluate((button: HTMLButtonElement) => { button.click(); button.click(); }),
    other.getByRole('button', { name: 'Бросить d20' }).click({ force: true }),
  ]);
  await expect(page.getByRole('timer')).toBeVisible();
  await expect(other.getByRole('timer')).toBeVisible();
  await page.getByRole('button', { name: 'История' }).click();
  await other.getByRole('button', { name: 'История' }).click();
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(other.getByRole('article')).toHaveCount(1);
  const original = await page.getByRole('article').textContent();
  await expect(other.getByRole('article')).toHaveText(original!);
});

for (const width of [320, 1280]) {
  test(`keyboard controls and project resources work at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const failedRequests: string[] = [];
    page.on('requestfailed', (request) => failedRequests.push(request.url()));
    page.on('response', (response) => { if (response.status() >= 400) failedRequests.push(response.url()); });
    await openGame(page);
    const first = page.getByRole('radio', { name: 'Разобрать входящие письма' });
    await first.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: 'Начать отложенную задачу' })).toBeChecked();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeFocused();
    const outline = await page.getByRole('button', { name: 'Бросить d20' }).evaluate((node) => getComputedStyle(node).outlineStyle);
    expect(outline).not.toBe('none');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('timer')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: `.tools/qa/game-${width}.png`, fullPage: true });
    await page.getByRole('button', { name: 'Отменить сессию' }).focus();
    await page.keyboard.press('Space');
    await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeEnabled();
    await page.getByRole('button', { name: 'История' }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: `.tools/qa/history-${width}.png`, fullPage: true });
    expect(failedRequests).toEqual([]);
  });
}

test('an empty profile has its own empty history', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'История' }).click();
  await expect(page.getByText('Пока нет сессий')).toBeVisible();
});

test('a failed IndexedDB write retains the same roll and retry after returning to the tab', async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => {
    const original = IDBObjectStore.prototype.add;
    let failed = false;
    IDBObjectStore.prototype.add = function(this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
      if (this.name === 'sessions' && !failed) {
        failed = true;
        throw new DOMException('Simulated full storage', 'QuotaExceededError');
      }
      return original.call(this, value, key);
    };
  });
  await openGame(page);
  await page.getByRole('button', { name: 'Бросить d20' }).click();
  await expect(page.getByRole('alert')).toContainText('Не удалось сохранить бросок');
  await expect(page.getByRole('timer')).toHaveCount(0);
  await page.clock.fastForward(120_000);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByRole('alert')).toContainText('Не удалось сохранить бросок');
  await page.getByRole('button', { name: 'Повторить', exact: true }).click();
  await expect(page.getByRole('timer')).toHaveText('10:00');
  await expect(page.getByRole('region', { name: 'Текущая сессия' })).toContainText('11 + 10 = 21');
  await page.getByRole('button', { name: 'История' }).click();
  await expect(page.getByRole('article')).toHaveCount(1);
});

test('a full browser restart preserves the active session and its original roll', async ({}, testInfo) => {
  const profile = testInfo.outputPath('persistent-profile');
  let browser = await chromium.launchPersistentContext(profile, { baseURL: testInfo.project.use.baseURL });
  try {
    const first = await browser.newPage();
    await first.addInitScript(() => { Math.random = () => 0.525; });
    await first.goto('./');
    await expect(first.getByRole('button', { name: 'Бросить d20' })).toBeEnabled();
    await first.getByRole('button', { name: 'Бросить d20' }).click();
    await expect(first.getByRole('timer')).toBeVisible();
    await browser.close();
    browser = await chromium.launchPersistentContext(profile, { baseURL: testInfo.project.use.baseURL });
    const reopened = await browser.newPage();
    await reopened.goto('./');
    await expect(reopened.getByRole('timer')).toBeVisible();
    await expect(reopened.getByRole('region', { name: 'Текущая сессия' })).toContainText('11 + 10 = 21');
    await reopened.getByRole('button', { name: 'История' }).click();
    await expect(reopened.getByRole('article')).toHaveCount(1);
    await expect(reopened.getByText('Идёт', { exact: true })).toBeVisible();
  } finally { await browser.close(); }
});
