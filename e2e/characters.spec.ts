import { test, expect, type Page } from '@playwright/test';

async function openGame(page: Page, die = 16) {
  await page.addInitScript((die) => { Math.random = () => (die - 0.5) / 20; }, die);
  await page.goto('./');
  await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeEnabled();
}

async function chooseCharacter(page: Page, label: string) {
  await page.getByRole('button', { name: 'Сменить персонажа' }).click();
  await page.getByRole('button', { name: `Выбрать персонажа: ${label}`, exact: true }).click();
  await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeEnabled();
}

async function chooseTask(page: Page, label: string) {
  await page.getByRole('button', { name: 'Выбрать другое задание' }).click();
  await page.getByRole('button', { name: `Выбрать задание: ${label}`, exact: true }).click();
}

for (const [label, task, die, duration, calculation] of [
  ['девочка-дизайнер — Эльфийка', 'Закрыть мелкую задачу, которую давно откладываешь', 8, '03:00', '8 + 8 = 16'],
  ['девочка-дизайнер — Эльфийка', 'Проверить короткий текст на опечатки', 5, '05:00', '5 + 12 = 17'],
  ['Эйтышник — Гном', 'Закрыть мелкую задачу, которую давно откладываешь', 5, '05:00', '5 + 12 = 17'],
  ['Эйтышник — Гном', 'Проверить короткий текст на опечатки', 8, '03:00', '8 + 8 = 16'],
  ['по-Желейный куб', 'Составить пошаговый план задачи', 15, '05:00', '15 + 5 = 20'],
  ['по-Желейный куб', 'Составить пошаговый план задачи', 16, '15:00', '16 + 5 = 21'],
] as const) {
  test(`${label} resolves ${task} with die ${die}`, async ({ page }) => {
    await page.clock.install();
    await openGame(page, die);
    await chooseCharacter(page, label);
    await chooseTask(page, task);
    await page.getByRole('button', { name: 'Бросить d20' }).click();
    const active = page.getByRole('region', { name: 'Текущая сессия' });
    await expect(active).toContainText(calculation);
    await expect(active.getByRole('timer')).toHaveText(duration);
    await expect(page.getByRole('button', { name: 'Сменить персонажа' })).toBeDisabled();
    await page.getByRole('button', { name: 'Отменить сессию' }).click();
    await expect(page.getByRole('button', { name: 'Сменить персонажа' })).toBeEnabled();
    await chooseCharacter(page, 'Страж кофемашины — Человек');
    await page.getByRole('button', { name: 'История' }).click();
    await expect(page.getByRole('article')).toContainText(`Персонаж: ${label}`);
    await expect(page.getByRole('article')).toContainText(calculation);
  });
}

for (const width of [320, 800, 1280]) {
  test(`character page is keyboard accessible and fits ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openGame(page);
    await page.getByRole('button', { name: 'Сменить персонажа' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1, name: 'Выберите персонажа' })).toBeFocused();
    await expect(page.getByRole('button', { name: /^Выбрать персонажа:/ })).toHaveCount(4);
    for (const card of await page.getByRole('article').all()) {
      const artwork = card.locator('img');
      await expect(artwork).toBeVisible();
      await expect(artwork).toHaveJSProperty('complete', true);
      expect(await artwork.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `.tools/qa/characters-${width}.png`, fullPage: true });
    await page.getByRole('button', { name: 'Выбрать персонажа: по-Желейный куб', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1, name: 'Один бросок. Один следующий шаг.' })).toBeFocused();
    await expect(page.getByRole('complementary', { name: 'Персонаж' })).toContainText('по-Желейный куб');
    const portrait = page.getByRole('complementary', { name: 'Персонаж' }).locator('img');
    await expect(portrait).toBeVisible();
    await expect(portrait).toHaveJSProperty('complete', true);
    expect(await portrait.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `.tools/qa/cube-${width}.png`, fullPage: true });
  });
}

test('character selection supports reselection, reload, direct entry and browser navigation', async ({ page }) => {
  await openGame(page);
  await chooseCharacter(page, 'Эйтышник — Гном');
  await chooseCharacter(page, 'Эйтышник — Гном');
  await page.goBack();
  await expect(page).toHaveURL(/#\/characters$/);
  await expect(page.getByRole('article', { name: 'Эйтышник — Гном' })).toContainText('Выбрано');
  await page.goForward();
  await page.reload();
  await expect(page.getByRole('complementary', { name: 'Персонаж' })).toContainText('Эйтышник');
  await page.goto('./#/characters');
  await page.reload();
  await expect(page.getByRole('button', { name: /^Выбрать персонажа:/ })).toHaveCount(4);
  await page.getByRole('button', { name: 'Вернуться к игре' }).click();
  await expect(page.getByRole('complementary', { name: 'Персонаж' })).toContainText('Эйтышник');
  await expect(page.getByRole('timer')).toHaveCount(0);
});

test('an active character from another tab overrides this tabs preferred cube', async ({ page, context }) => {
  await openGame(page, 20);
  const other = await context.newPage();
  await openGame(other);
  await chooseCharacter(other, 'по-Желейный куб');
  await chooseCharacter(page, 'девочка-дизайнер — Эльфийка');
  await chooseTask(page, 'Проверить короткий текст на опечатки');
  await page.getByRole('button', { name: 'Бросить d20' }).click();
  await expect(other.getByRole('timer')).toBeVisible();
  await expect(other.getByRole('complementary', { name: 'Персонаж' })).toContainText('девочка-дизайнер');
  await expect(other.getByRole('complementary', { name: 'Персонаж' }).locator('img')).toHaveAttribute('src', /office-fantasy-work-sheet-/);
  await other.goto('./#/characters');
  const choices = other.getByRole('button', { name: /^Выбрать персонажа:/ });
  await expect(choices).toHaveCount(4);
  for (const button of await choices.all()) await expect(button).toBeDisabled();
  await expect(other.getByRole('article', { name: 'девочка-дизайнер — Эльфийка' })).toContainText('Выбрано');
  await expect(other.getByText('Выбрано', { exact: true })).toHaveCount(1);
});

test('a failed cube write blocks character changes and retries the original snapshot', async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => {
    const original = IDBObjectStore.prototype.add;
    let failed = false;
    IDBObjectStore.prototype.add = function(this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
      if (this.name === 'sessions' && !failed) { failed = true; throw new DOMException('Full', 'QuotaExceededError'); }
      return original.call(this, value, key);
    };
  });
  await openGame(page, 15);
  await chooseCharacter(page, 'по-Желейный куб');
  await chooseTask(page, 'Составить пошаговый план задачи');
  await page.getByRole('button', { name: 'Бросить d20' }).click();
  await expect(page.getByRole('alert')).toContainText('Не удалось сохранить бросок');
  await page.goto('./#/characters');
  const choices = page.getByRole('button', { name: /^Выбрать персонажа:/ });
  await expect(choices).toHaveCount(4);
  for (const button of await choices.all()) await expect(button).toBeDisabled();
  await page.clock.fastForward(120_000);
  await page.getByRole('button', { name: 'Повторить', exact: true }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByRole('timer')).toHaveText('05:00');
  await expect(page.getByRole('region', { name: 'Текущая сессия' })).toBeFocused();
  await expect(page.getByRole('region', { name: 'Текущая сессия' })).toContainText('15 + 5 = 20');
  await page.getByRole('button', { name: 'История' }).click();
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page.getByRole('article')).toContainText('Персонаж: по-Желейный куб · Воля 5 · Внимание 5');
});

test('retrying during another characters session preserves the rejected cube roll', async ({ page, context }) => {
  await page.addInitScript(() => {
    const original = IDBObjectStore.prototype.add;
    let failed = false;
    IDBObjectStore.prototype.add = function(this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
      if (this.name === 'sessions' && !failed) { failed = true; throw new DOMException('Full', 'QuotaExceededError'); }
      return original.call(this, value, key);
    };
  });
  await openGame(page, 15);
  await chooseCharacter(page, 'по-Желейный куб');
  await chooseTask(page, 'Составить пошаговый план задачи');
  await page.getByRole('button', { name: 'Бросить d20' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.goto('./#/characters');
  const other = await context.newPage();
  await openGame(other, 5);
  await chooseCharacter(other, 'девочка-дизайнер — Эльфийка');
  await chooseTask(other, 'Проверить короткий текст на опечатки');
  await other.getByRole('button', { name: 'Бросить d20' }).click();
  await expect(other.getByRole('timer')).toBeVisible();
  await page.getByRole('button', { name: 'Повторить', exact: true }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByRole('alert')).toContainText('исходного броска');
  await expect(page.getByRole('complementary', { name: 'Персонаж' })).toContainText('девочка-дизайнер');
  await other.getByRole('button', { name: 'Отменить сессию' }).click();
  await expect(page.getByRole('timer')).toHaveCount(0);
  await page.getByRole('button', { name: 'Повторить', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Текущая сессия' })).toContainText('15 + 5 = 20');
  await expect(page.getByRole('complementary', { name: 'Персонаж' })).toContainText('по-Желейный куб');
  await page.getByRole('button', { name: 'История' }).click();
  await expect(page.getByRole('article')).toHaveCount(2);
  await expect(page.getByRole('article').filter({ hasText: 'Персонаж: по-Желейный куб' })).toContainText('15 + 5 = 20');
});
