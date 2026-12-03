import { test, expect, type Page } from '@playwright/test';

test.use({ reducedMotion: 'no-preference' });
const startTime = Date.UTC(2026, 11, 3, 12);

async function openGame(page: Page, die = 7) {
  await page.clock.install({ time: startTime });
  await page.goto('./');
  await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeEnabled();
  await page.evaluate((die) => { Math.random = () => (die - .5) / 20; }, die);
}
const portrait = (page: Page) => page.getByRole('complementary', { name: 'Персонаж' }).locator('img');

for (const width of [320, 800, 1280]) {
  for (const [die, outcome] of [[7, 'work'], [6, 'procrastination']] as const) {
    test(`drawn die reveals ${outcome} once with keyboard at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openGame(page, die);
      await expect(portrait(page)).toHaveJSProperty('complete', true, { timeout: 15_000 });
      await page.clock.pauseAt(startTime + 60_000);
      await expect(page.getByRole('img', { name: 'Кубик d20' })).toBeVisible();
      const button = page.getByRole('button', { name: 'Бросить d20' });
      await button.focus();
      await page.keyboard.press('Enter');
      const rolling = page.getByRole('img', { name: 'Кубик d20 катится' });
      await expect(rolling).toBeVisible();
      expect(await rolling.locator('g').evaluate((node) => getComputedStyle(node).animationName)).not.toBe('none');
      await expect(page.getByRole('timer')).toHaveCount(0);
      await expect(portrait(page)).toHaveAttribute('src', /office-fantasy-sheet-/);
      await expect(button).toBeDisabled();
      await expect(page.getByRole('button', { name: 'Сменить персонажа' })).toBeDisabled();
      await page.clock.runFor(500);
      await expect(rolling).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: `.tools/qa/dice-rolling-${outcome}-${width}.png`, fullPage: true });
      await page.clock.runFor(600);
      await page.clock.resume();
      const active = page.getByRole('region', { name: 'Текущая сессия' });
      await expect(active).toBeFocused();
      await expect(page.getByRole('img', { name: `На кубике ${die}` })).toBeVisible();
      await expect(portrait(page)).toHaveAttribute('src', new RegExp(`office-fantasy-${outcome}-sheet-`));
      await expect(portrait(page)).toHaveJSProperty('complete', true, { timeout: 15_000 });
      await expect(active).toContainText(`${die} + 10 = ${die + 10}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: `.tools/qa/dice-result-${outcome}-${width}.png`, fullPage: true });
      await page.getByRole('button', { name: 'Отменить сессию' }).click();
      await expect(button).toBeEnabled();
      await expect(page.getByRole('img', { name: 'Кубик d20' })).toBeVisible();
      await page.getByRole('button', { name: 'История' }).click();
      await expect(page.getByRole('article')).toHaveCount(1);
    });
  }
}

for (const die of [1, 20]) {
  test(`reduced motion reveals boundary ${die} immediately`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openGame(page, die);
    await page.getByRole('button', { name: 'Бросить d20' }).click();
    await expect(page.getByRole('img', { name: 'Кубик d20 катится' })).toHaveCount(0);
    await expect(page.getByRole('img', { name: `На кубике ${die}` })).toBeVisible();
    await expect(page.getByRole('timer')).toHaveText(die === 20 ? '05:00' : '03:00');
  });
}

test('refresh during animation restores the stored result without replay', async ({ page }) => {
  await openGame(page);
  await page.clock.pauseAt(startTime + 60_000);
  await page.getByRole('button', { name: 'Бросить d20' }).click();
  await expect(page.getByRole('img', { name: 'Кубик d20 катится' })).toBeVisible();
  await expect.poll(() => page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('documents-and-deadlines');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<number | null>((resolve, reject) => {
        const request = db.transaction('sessions').objectStore('sessions').getAll();
        request.onsuccess = () => resolve(request.result.find((item) => item.status === 'active')?.check.die ?? null);
        request.onerror = () => reject(request.error);
      });
    } finally { db.close(); }
  })).toBe(7);
  await expect(page.getByRole('img', { name: 'Кубик d20 катится' })).toBeVisible();
  await page.reload();
  await page.clock.resume();
  await expect(page.getByRole('img', { name: 'На кубике 7' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Кубик d20 катится' })).toHaveCount(0);
  await page.getByRole('button', { name: 'История' }).click();
  await expect(page.getByRole('article')).toHaveCount(1);
});

test('leaving the game stops presentation and returning does not replay', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Бросить d20' }).click();
  await expect(page.getByRole('img', { name: 'Кубик d20 катится' })).toBeVisible();
  await page.getByRole('button', { name: 'История' }).click();
  await expect(page.getByRole('article')).toHaveCount(1);
  await page.getByRole('button', { name: 'Игра' }).click();
  await expect(page.getByRole('img', { name: 'На кубике 7' })).toBeVisible();
});

test('enabling reduced motion finishes an in-progress reveal', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Бросить d20' }).click();
  await expect(page.getByRole('img', { name: 'Кубик d20 катится' })).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.getByRole('img', { name: 'На кубике 7' })).toBeVisible();
});

test('failed save retries without rerolling or replaying the animation', async ({ page }) => {
  await page.addInitScript(() => {
    const original = IDBObjectStore.prototype.add;
    let failed = false;
    IDBObjectStore.prototype.add = function(this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
      if (this.name === 'sessions' && !failed) { failed = true; throw new DOMException('Full', 'QuotaExceededError'); }
      return original.call(this, value, key);
    };
  });
  await openGame(page, 6);
  await page.getByRole('button', { name: 'Бросить d20' }).click();
  await expect(page.getByRole('alert')).toContainText('Не удалось сохранить бросок');
  await expect(page.getByRole('img', { name: 'Кубик d20 катится' })).toHaveCount(0);
  await page.evaluate(() => { Math.random = () => .975; });
  await page.getByRole('button', { name: 'Повторить', exact: true }).click();
  await expect(page.getByRole('img', { name: 'На кубике 6' })).toBeVisible();
  await expect(page.getByRole('timer')).toHaveText('03:00');
});

test('another tab receives the active die immediately without a local animation', async ({ page, context }) => {
  await openGame(page);
  const other = await context.newPage();
  await openGame(other);
  await page.getByRole('button', { name: 'Бросить d20' }).click();
  await expect(page.getByRole('img', { name: 'Кубик d20 катится' })).toBeVisible();
  await expect(other.getByRole('img', { name: 'На кубике 7' })).toBeVisible();
  await expect(other.getByRole('img', { name: 'Кубик d20 катится' })).toHaveCount(0);
});
