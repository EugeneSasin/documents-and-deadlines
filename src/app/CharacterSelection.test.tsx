import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { testDependencies } from '../test/dependencies';
import { GameDatabase } from '../data/db';

const opened: GameDatabase[] = [];
beforeEach(() => { window.history.replaceState(null, '', window.location.pathname); localStorage.clear(); });
afterEach(async () => {
  vi.restoreAllMocks();
  for (const db of opened) { db.close(); await GameDatabase.delete(db.name); }
  opened.length = 0;
});

async function setup(die = 16) {
  const context = testDependencies(die);
  opened.push(context.db);
  render(<App dependencies={context.dependencies}/>);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Бросить d20' })).toBeEnabled());
  return { ...context, user: userEvent.setup() };
}

async function chooseCharacter(user: ReturnType<typeof userEvent.setup>, label: string) {
  await user.click(screen.getByRole('button', { name: 'Сменить персонажа' }));
  await user.click(await screen.findByRole('button', { name: `Выбрать персонажа: ${label}` }));
}

async function chooseTask(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole('button', { name: 'Выбрать другое задание' }));
  await user.click(await screen.findByRole('button', { name: `Выбрать задание: ${name}` }));
}

describe('character selection', () => {
  it('offers the four exact professions and races with their agreed attributes', async () => {
    const { user } = await setup();
    await user.click(screen.getByRole('button', { name: 'Сменить персонажа' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Выберите персонажа' })).toBeVisible();
    expect(screen.getAllByRole('button', { name: /^Выбрать персонажа:/ })).toHaveLength(4);
    for (const [label, will, attention] of [
      ['Страж кофемашины — Человек', '10', '10'], ['девочка-дизайнер — Эльфийка', '8', '12'],
      ['Эйтышник — Гном', '12', '8'], ['по-Желейный куб', '5', '5'],
    ]) {
      const card = screen.getByRole('article', { name: label });
      expect(within(card).getAllByRole('definition').map((node) => node.textContent)).toEqual([will, attention]);
    }
  });

  it.each([
    ['девочка-дизайнер — Эльфийка', 'Закрыть мелкую задачу, которую давно откладываешь', 8, '03:00', '8 + 8 = 16'],
    ['девочка-дизайнер — Эльфийка', 'Проверить короткий текст на опечатки', 5, '05:00', '5 + 12 = 17'],
    ['Эйтышник — Гном', 'Закрыть мелкую задачу, которую давно откладываешь', 5, '05:00', '5 + 12 = 17'],
    ['Эйтышник — Гном', 'Проверить короткий текст на опечатки', 8, '03:00', '8 + 8 = 16'],
    ['по-Желейный куб', 'Составить пошаговый план задачи', 15, '05:00', '15 + 5 = 20'],
    ['по-Желейный куб', 'Составить пошаговый план задачи', 16, '15:00', '16 + 5 = 21'],
  ])('rolls as %s on %s using die %i', async (label, task, die, duration, calculation) => {
    const { user, repository } = await setup(die);
    await chooseCharacter(user, label);
    await chooseTask(user, task);
    await user.click(screen.getByRole('button', { name: 'Бросить d20' }));
    const active = await screen.findByRole('region', { name: 'Текущая сессия' });
    expect(within(active).getByRole('timer')).toHaveTextContent(duration);
    expect(active).toHaveTextContent(calculation);
    expect(screen.getByRole('button', { name: 'Сменить персонажа' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Отменить сессию' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Сменить персонажа' })).toBeEnabled());
    await chooseCharacter(user, 'Страж кофемашины — Человек');
    await user.click(screen.getByRole('button', { name: 'История' }));
    expect(screen.getByRole('article')).toHaveTextContent(`Персонаж: ${label}`);
    expect((await repository.readState()).history).toHaveLength(1);
  });

  it('remembers the character and permits reselection without creating a session', async () => {
    localStorage.setItem('documents-and-deadlines:selected-character', 'gnome-eytyshnik');
    const { user, repository } = await setup();
    expect(screen.getByRole('complementary', { name: 'Персонаж' })).toHaveTextContent('Эйтышник');
    await chooseCharacter(user, 'Эйтышник — Гном');
    await chooseCharacter(user, 'по-Желейный куб');
    expect(localStorage.getItem('documents-and-deadlines:selected-character')).toBe('po-jelly-cube');
    expect((await repository.readState()).history).toHaveLength(0);
  });

  it('falls back to the guardian for an unknown character preference', async () => {
    localStorage.setItem('documents-and-deadlines:selected-character', 'removed');
    await setup();
    expect(screen.getByRole('complementary', { name: 'Персонаж' })).toHaveTextContent('Страж кофемашины');
  });

  it('keeps the in-memory character choice usable when preference storage is blocked', async () => {
    const getItem = Storage.prototype.getItem;
    const setItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function(this: Storage, key) {
      if (key === 'documents-and-deadlines:selected-character') throw new DOMException('Blocked', 'SecurityError');
      return getItem.call(this, key);
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function(this: Storage, key, value) {
      if (key === 'documents-and-deadlines:selected-character') throw new DOMException('Blocked', 'SecurityError');
      return setItem.call(this, key, value);
    });
    const { user } = await setup(5);
    await chooseCharacter(user, 'Эйтышник — Гном');
    await user.click(screen.getByRole('button', { name: 'Бросить d20' }));
    expect(await screen.findByRole('timer')).toHaveTextContent('05:00');
    expect(screen.getByRole('region', { name: 'Текущая сессия' })).toHaveTextContent('5 + 12 = 17');
  });

  it('retries the same cube snapshot after a failed save and blocks changing it', async () => {
    const { user, repository, setTime, dependencies } = await setup(15);
    await chooseCharacter(user, 'по-Желейный куб');
    await chooseTask(user, 'Составить пошаговый план задачи');
    const rolls = vi.spyOn(dependencies, 'rollD20');
    vi.spyOn(repository, 'startSession').mockRejectedValueOnce(new Error('Full'));
    await user.click(screen.getByRole('button', { name: 'Бросить d20' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось сохранить бросок');
    window.location.hash = '#/characters';
    await screen.findByRole('heading', { level: 1, name: 'Выберите персонажа' });
    for (const button of screen.getAllByRole('button', { name: /^Выбрать персонажа:/ })) expect(button).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Вернуться к игре' }));
    setTime(500_000);
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    await screen.findByRole('timer');
    const saved = (await repository.readState()).active;
    expect(saved).toMatchObject({ characterSnapshot: { name: '', race: 'по-Желейный куб', will: 5, attention: 5 }, check: { die: 15, total: 20 }, startedAt: 500_000, endsAt: 800_000 });
    expect(rolls).toHaveBeenCalledTimes(1);
  });
});
