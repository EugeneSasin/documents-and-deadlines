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
  it('shows the character and ten selectable pairs with their own difficulties', async () => {
    const { user } = await setup();
    expect(screen.getByRole('heading', { name: 'Страж кофемашины' })).toBeVisible();
    expect(screen.getByText('Человек')).toBeVisible();
    expect(screen.getByText('Воля')).toBeVisible();
    expect(screen.getByText('Внимание')).toBeVisible();
    expect(screen.getAllByRole('radio')).toHaveLength(10);
    expect(screen.getByText('10 заданий')).toBeVisible();
    expect(screen.queryByText('Сложность 20')).not.toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'Разобрать входящие письма' })).not.toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'Начать отложенную задачу' })).not.toBeInTheDocument();
    expect(screen.getByText('Посмотреть короткое видео')).toBeVisible();
    expect(screen.getByText('Полистать развлекательную ленту')).toBeVisible();
    const last = screen.getByRole('radio', { name: 'Подготовить раздел в отчете' });
    await user.click(last);
    expect(last).toBeChecked();
    expect(screen.getAllByText(/Проверка: .*\+ d20 > 22/)).toHaveLength(2);
    expect(screen.getByRole('link', { name: /GitHub/ })).toHaveAttribute('href', 'https://github.com/EugeneSasin/documents-and-deadlines');
  });

  it('starts work automatically, explains the roll and keeps running in history', async () => {
    const { user } = await setup();
    await user.click(screen.getByRole('button', { name: 'Бросить d20' }));
    const active = await screen.findByRole('region', { name: 'Текущая сессия' });
    expect(within(active).getByText(/11 \+ 10 = 21/)).toBeVisible();
    expect(within(active).getByRole('timer')).toHaveTextContent('05:00');
    expect(screen.getByRole('button', { name: 'Бросить d20' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'История' }));
    expect(await screen.findByText('Идёт')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Игра' }));
    expect(screen.getByRole('timer')).toHaveTextContent('05:00');
    await user.click(screen.getByRole('button', { name: 'Отменить сессию' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Бросить d20' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'История' }));
    expect(await screen.findByText('Отменена')).toBeVisible();
  });

  it('uses the specific procrastination action on equality', async () => {
    const { user } = await setup(6);
    await user.click(screen.getByRole('button', { name: 'Бросить d20' }));
    const active = await screen.findByRole('region', { name: 'Текущая сессия' });
    expect(within(active).getByText('Посмотреть мемы')).toBeVisible();
    expect(within(active).getByRole('timer')).toHaveTextContent('03:00');
    expect(within(active).getByText(/6 \+ 10 = 16/)).toBeVisible();
  });

  it.each([
    ['Ответить на неприятное письмо или сообщение в чате', '15:00'],
    ['Подготовить раздел в отчете', '25:00'],
  ])('starts the selected task %s for %s', async (name, duration) => {
    const { user } = await setup(20);
    await user.click(screen.getByRole('radio', { name }));
    await user.click(screen.getByRole('button', { name: 'Бросить d20' }));
    const active = await screen.findByRole('region', { name: 'Текущая сессия' });
    expect(within(active).getByRole('timer')).toHaveTextContent(duration);
    expect(within(active).getByRole('heading', { name })).toBeVisible();
  });

  it('offers a clear empty history and a return to the game', async () => {
    const { user } = await setup();
    await user.click(screen.getByRole('button', { name: 'История' }));
    expect(await screen.findByText('Пока нет сессий')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Выбрать задание' }));
    expect(screen.getByRole('button', { name: 'Бросить d20' })).toBeVisible();
  });
});
