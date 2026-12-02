import { test, expect, chromium, type Page } from '@playwright/test';
import { session } from '../src/test/fixtures';

async function openGame(page: Page, die = 11) {
  await page.addInitScript((die) => { Math.random = () => (die - 0.5) / 20; }, die);
  await page.goto('./');
  await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeEnabled();
}

async function openCatalogue(page: Page) {
  await page.getByRole('button', { name: 'Выбрать другое задание' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Выберите задание' })).toBeVisible();
}

async function chooseTask(page: Page, name: string) {
  await openCatalogue(page);
  await page.getByRole('button', { name: `Выбрать задание: ${name}`, exact: true }).click();
  await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeEnabled();
}

test('work starts automatically, survives reload and can be cancelled into history', async ({ page }) => {
  await page.clock.install();
  await openGame(page);
  await page.getByRole('button', { name: 'Бросить d20' }).click();
  const active = page.getByRole('region', { name: 'Текущая сессия' });
  await expect(active).toContainText('11 + 10 = 21');
  await expect(active.getByRole('timer')).toHaveText('05:00');
  await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeDisabled();
  await page.clock.fastForward(120_000);
  await page.reload();
  await expect(page.getByRole('timer')).toHaveText('03:00');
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
  await openGame(page, 6);
  await page.getByRole('button', { name: 'Бросить d20' }).click();
  const active = page.getByRole('region', { name: 'Текущая сессия' });
  await expect(active).toContainText('Посмотреть мемы');
  await expect(active).toContainText('6 + 10 = 16');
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
  await chooseTask(page, 'Ответить на неприятное письмо или сообщение в чате');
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

for (const width of [320, 800, 1280]) {
  test(`keyboard controls and project resources work at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const failedRequests: string[] = [];
    page.on('requestfailed', (request) => failedRequests.push(request.url()));
    page.on('response', (response) => { if (response.status() >= 400) failedRequests.push(response.url()); });
    await openGame(page);
    const portrait = page.getByRole('complementary', { name: 'Персонаж' }).locator('img');
    await expect(portrait).toHaveJSProperty('complete', true, { timeout: 15_000 });
    await expect(portrait).toHaveJSProperty('naturalWidth', 1199);
    await expect(page.getByRole('region', { name: 'Выбранное задание' })).toHaveCount(1);
    await expect(page.getByRole('button', { name: /^Выбрать задание:/ })).toHaveCount(0);
    await page.screenshot({ path: `.tools/qa/home-${width}.png`, fullPage: true });
    await page.getByRole('button', { name: 'Выбрать другое задание' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1, name: 'Выберите задание' })).toBeFocused();
    await expect(page.getByRole('button', { name: /^Выбрать задание:/ })).toHaveCount(10);
    await expect(page.getByText('10 заданий', { exact: true })).toBeVisible();
    await expect(page.getByText('Сложность 20', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Бросить d20' })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: `.tools/qa/catalog-${width}.png`, fullPage: true });
    const first = page.getByRole('button', { name: 'Выбрать задание: Закрыть мелкую задачу, которую давно откладываешь' });
    await first.focus();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Выбрать задание: Ответить на неприятное письмо или сообщение в чате' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('region', { name: 'Выбранное задание' })).toContainText('Ответить на неприятное письмо или сообщение в чате');
    await expect(page.getByRole('heading', { level: 1, name: 'Один бросок. Один следующий шаг.' })).toBeFocused();
    await page.getByRole('button', { name: 'Бросить d20' }).focus();
    await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeFocused();
    const outline = await page.getByRole('button', { name: 'Бросить d20' }).evaluate((node) => getComputedStyle(node).outlineStyle);
    expect(outline).not.toBe('none');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('timer')).toBeVisible();
    await expect(page.getByRole('timer')).toBeInViewport();
    await expect(page.getByRole('region', { name: 'Текущая сессия' })).toBeFocused();
    // Let the new sheet finish before cancellation changes the image source.
    await expect(portrait).toHaveAttribute('src', /office-fantasy-work-sheet-/);
    await expect(portrait).toHaveJSProperty('complete', true, { timeout: 15_000 });
    await expect(portrait).toHaveJSProperty('naturalWidth', 1199);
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

test('a session started in another tab does not steal focus', async ({ page, context }) => {
  await openGame(page);
  const other = await context.newPage();
  await openGame(other);
  const link = other.getByRole('link', { name: 'Проект на GitHub' });
  await link.focus();
  await page.getByRole('button', { name: 'Бросить d20' }).click();
  await expect(other.getByRole('timer')).toBeVisible();
  await expect(link).toBeFocused();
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
  await expect(page.getByRole('alert')).toBeInViewport();
  await expect(page.getByRole('alert')).toBeFocused();
  await expect(page.getByRole('timer')).toHaveCount(0);
  await page.clock.fastForward(120_000);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByRole('alert')).toContainText('Не удалось сохранить бросок');
  await page.getByRole('button', { name: 'Повторить', exact: true }).click();
  await expect(page.getByRole('timer')).toHaveText('05:00');
  await expect(page.getByRole('region', { name: 'Текущая сессия' })).toContainText('11 + 10 = 21');
  await page.getByRole('button', { name: 'История' }).click();
  await expect(page.getByRole('article')).toHaveCount(1);
});

for (const [name, duration, attribute] of [
  ['Ответить на неприятное письмо или сообщение в чате', '15:00', 'Воля 10'],
  ['Подготовить раздел в отчете', '25:00', 'Внимание 10'],
  ['Проверить короткий текст на опечатки', '05:00', 'Внимание 10'],
]) {
  test(`selected task ${name} starts a ${duration} work timer`, async ({ page }) => {
    await page.clock.install();
    await openGame(page, 20);
    await chooseTask(page, name!);
    await page.getByRole('button', { name: 'Бросить d20' }).click();
    const active = page.getByRole('region', { name: 'Текущая сессия' });
    await expect(active.getByRole('heading', { name })).toBeVisible();
    await expect(active.getByRole('timer')).toHaveText(duration!);
    await expect(active.getByRole('timer')).toBeInViewport();
    await expect(active).toBeFocused();
    await expect(active).toContainText(attribute!);
  });
}

test('a session from the removed catalogue retains its original action, check and ten-minute deadline', async ({ page }) => {
  await page.clock.install();
  await openGame(page);
  await page.evaluate(async (legacy) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('documents-and-deadlines');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const tx = db.transaction(['sessions', 'appState'], 'readwrite');
      const startedAt = Date.now() - 120_000;
      tx.objectStore('sessions').put({ ...legacy, startedAt, endsAt: startedAt + 600_000 });
      tx.objectStore('appState').put({ key: 'active-session', sessionId: legacy.id });
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
        tx.onerror = () => reject(tx.error);
      });
    } finally { db.close(); }
  }, session());
  await page.reload();
  const active = page.getByRole('region', { name: 'Текущая сессия' });
  await expect(active.getByRole('heading', { name: 'Разобрать входящие письма' })).toBeVisible();
  await expect(active).toContainText('11 + 10 = 21');
  await expect(active).toContainText('Внимание 10');
  await expect(active.getByRole('timer')).toHaveText('08:00');
  await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeDisabled();
  await expect(page.getByRole('region', { name: 'Выбранное задание' })).toContainText('Разобрать входящие письма');
  await expect(page.getByRole('button', { name: 'Выбрать другое задание' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Сменить персонажа' })).toBeDisabled();
  await page.goto('./#/characters');
  const characterChoices = page.getByRole('button', { name: /^Выбрать персонажа:/ });
  await expect(characterChoices).toHaveCount(4);
  for (const choice of await characterChoices.all()) await expect(choice).toBeDisabled();
  await expect(page.getByRole('article', { name: 'Страж кофемашины — Человек' })).toContainText('Выбрано');
  await page.goto('./#/tasks');
  const choices = page.getByRole('button', { name: /^Выбрать задание:/ });
  await expect(choices).toHaveCount(10);
  await expect(page.getByText('Выбрано', { exact: true })).toHaveCount(0);
  for (const choice of await choices.all()) await expect(choice).toBeDisabled();
  await page.clock.fastForward(60_000);
  await page.getByRole('button', { name: 'Вернуться к игре' }).click();
  await expect(page.getByRole('timer')).toHaveText('07:00');
  await page.getByRole('button', { name: 'Отменить сессию' }).click();
  await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeEnabled();
  await page.getByRole('button', { name: 'Бросить d20' }).click();
  await expect(page.getByRole('timer')).toHaveText('05:00');
  await page.getByRole('button', { name: 'История' }).click();
  const old = page.getByRole('article').filter({ hasText: 'Разобрать входящие письма' });
  await expect(old).toContainText('Отменена');
  await expect(old).toContainText('10 мин');
  await expect(old).toContainText('Сложность 20');
  await expect(page.getByRole('article')).toHaveCount(2);
  await page.reload();
  await page.getByRole('button', { name: 'История' }).click();
  await expect(page.getByRole('article')).toHaveCount(2);
});

test('task page supports browser navigation, direct refresh and a remembered selection', async ({ page }) => {
  await openGame(page);
  await chooseTask(page, 'Подготовить раздел в отчете');
  await expect(page).toHaveURL(/#\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/tasks$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Выберите задание' })).toBeFocused();
  await page.goForward();
  await expect(page.getByRole('region', { name: 'Выбранное задание' })).toContainText('Подготовить раздел в отчете');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeEnabled();
  await expect(page.getByRole('region', { name: 'Выбранное задание' })).toContainText('Подготовить раздел в отчете');
  await page.goto('./#/tasks');
  await page.reload();
  await expect(page.getByRole('button', { name: /^Выбрать задание:/ })).toHaveCount(10);
  await page.getByRole('button', { name: 'Вернуться к игре' }).click();
  await expect(page.getByRole('region', { name: 'Выбранное задание' })).toContainText('Подготовить раздел в отчете');
  await expect(page.getByRole('timer')).toHaveCount(0);
});

test('the catalogue marks the actual active task started by another tab', async ({ page, context }) => {
  await openGame(page, 20);
  const other = await context.newPage();
  await openGame(other);
  await chooseTask(page, 'Подготовить раздел в отчете');
  await page.getByRole('button', { name: 'Бросить d20' }).click();
  await expect(other.getByRole('timer')).toBeVisible();
  await other.goto('./#/tasks');
  const last = other.getByRole('article', { name: 'Подготовить раздел в отчете' });
  await expect(last.getByText('Выбрано', { exact: true })).toBeVisible();
  await expect(other.getByText('Выбрано', { exact: true })).toHaveCount(1);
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
