import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { testDependencies } from '../test/dependencies';
import { GameDatabase } from '../data/db';

const opened: GameDatabase[] = [];
afterEach(async () => { for (const db of opened) { db.close(); await GameDatabase.delete(db.name); } opened.length = 0; });

async function setup(die = 11) {
  const context = testDependencies(die);
  opened.push(context.db);
  render(<App dependencies={context.dependencies} />);
  const user = userEvent.setup();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Бросить d20' })).toBeEnabled());
  return { ...context, user };
}

describe('player flow', () => {
  it('shows the character and both complete pairs before a roll', async () => {
    const { user } = await setup();
    expect(screen.getByRole('heading', { name: 'Страж кофемашины' })).toBeVisible();
    expect(screen.getByText('Человек')).toBeVisible();
    expect(screen.getByText('Воля')).toBeVisible();
    expect(screen.getByText('Внимание')).toBeVisible();
    expect(screen.getByText('Посмотреть короткое видео')).toBeVisible();
    expect(screen.getByText('Полистать развлекательную ленту')).toBeVisible();
    await user.click(screen.getByRole('radio', { name: /Начать отложенную задачу/ }));
    expect(screen.getByRole('radio', { name: /Начать отложенную задачу/ })).toBeChecked();
    expect(screen.getByRole('link', { name: /GitHub/ })).toHaveAttribute('href', 'https://github.com/EugeneSasin/documents-and-deadlines');
  });

  it('starts work automatically, explains the roll and keeps running in history', async () => {
    const { user } = await setup();
    await user.click(screen.getByRole('button', { name: 'Бросить d20' }));
    const active = await screen.findByRole('region', { name: 'Текущая сессия' });
    expect(within(active).getByText(/11 \+ 10 = 21/)).toBeVisible();
    expect(within(active).getByRole('timer')).toHaveTextContent('10:00');
    expect(screen.getByRole('button', { name: 'Бросить d20' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'История' }));
    expect(await screen.findByText('Идёт')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Игра' }));
    expect(screen.getByRole('timer')).toHaveTextContent('10:00');
    await user.click(screen.getByRole('button', { name: 'Отменить сессию' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Бросить d20' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'История' }));
    expect(await screen.findByText('Отменена')).toBeVisible();
  });

  it('uses the specific procrastination action on equality', async () => {
    const { user } = await setup(10);
    await user.click(screen.getByRole('button', { name: 'Бросить d20' }));
    const active = await screen.findByRole('region', { name: 'Текущая сессия' });
    expect(within(active).getByText('Посмотреть короткое видео')).toBeVisible();
    expect(within(active).getByRole('timer')).toHaveTextContent('03:00');
    expect(within(active).getByText(/10 \+ 10 = 20/)).toBeVisible();
  });

  it('offers a clear empty history and a return to the game', async () => {
    const { user } = await setup();
    await user.click(screen.getByRole('button', { name: 'История' }));
    expect(await screen.findByText('Пока нет сессий')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Выбрать задание' }));
    expect(screen.getByRole('button', { name: 'Бросить d20' })).toBeVisible();
  });
});
