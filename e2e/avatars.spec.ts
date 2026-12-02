import { test, expect, type Locator } from '@playwright/test';

const actors = [
  { label: 'Страж кофемашины — Человек', id: 'guardian', success: 7, equality: 6, width: 320 },
  { label: 'девочка-дизайнер — Эльфийка', id: 'elf', success: 9, equality: 8, width: 800 },
  { label: 'Эйтышник — Гном', id: 'gnome', success: 5, equality: 4, width: 1280 },
  { label: 'по-Желейный куб', id: 'cube', success: 12, equality: 11, width: 320 },
];

async function expectLoaded(art: Locator, outcome: 'idle' | 'work' | 'procrastination') {
  const file = outcome === 'idle' ? /office-fantasy-sheet-[^/]+\.png$/ : new RegExp(`office-fantasy-${outcome}-sheet-[^/]+\\.png$`);
  await expect(art).toHaveAttribute('src', file);
  // The full-resolution sheet can take longer on a cold public CDN connection.
  await expect(art).toHaveJSProperty('complete', true, { timeout: 15_000 });
  expect(await art.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1199);
  expect(await art.evaluate((img: HTMLImageElement) => img.naturalHeight)).toBe(1312);
}

for (const actor of actors) {
  for (const outcome of ['work', 'procrastination'] as const) {
    test(`${actor.label} avatar follows ${outcome}, restore, cancel and expiry`, async ({ page }) => {
      await page.setViewportSize({ width: actor.width, height: 900 });
      await page.clock.install();
      await page.addInitScript((die) => { Math.random = () => (die - 0.5) / 20; }, outcome === 'work' ? actor.success : actor.equality);
      await page.goto('./#/characters');
      await expect(page.getByRole('button', { name: `Выбрать персонажа: ${actor.label}`, exact: true })).toBeEnabled();
      await page.getByRole('button', { name: `Выбрать персонажа: ${actor.label}`, exact: true }).click();
      const card = page.getByRole('complementary', { name: 'Персонаж' });
      const art = card.locator('img');
      await expectLoaded(art, 'idle');
      const frame = await art.locator('..').boundingBox();
      await page.getByRole('button', { name: 'Бросить d20' }).click();
      await expect(page.getByRole('timer')).toBeVisible();
      await expectLoaded(art, outcome);
      const activeFrame = await art.locator('..').boundingBox();
      expect(activeFrame?.width).toBe(frame?.width);
      expect(activeFrame?.height).toBe(frame?.height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: `.tools/qa/avatar-${actor.id}-${outcome}-${actor.width}.png`, fullPage: true });

      await page.goto('./#/characters');
      await expectLoaded(art, outcome);
      for (const option of await page.getByRole('article').all()) await expectLoaded(option.locator('img'), 'idle');
      await page.goto('./#/');
      await page.reload();
      await expect(page.getByRole('timer')).toBeVisible();
      await expectLoaded(art, outcome);
      await page.getByRole('button', { name: 'Отменить сессию' }).click();
      await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeEnabled();
      await expectLoaded(art, 'idle');

      await page.getByRole('button', { name: 'Бросить d20' }).click();
      await expectLoaded(art, outcome);
      await page.clock.fastForward(outcome === 'work' ? 300_000 : 180_000);
      await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeEnabled();
      await expectLoaded(art, 'idle');
      await page.reload();
      await expect(page.getByRole('button', { name: 'Бросить d20' })).toBeEnabled();
      await expectLoaded(art, 'idle');
    });
  }
}
