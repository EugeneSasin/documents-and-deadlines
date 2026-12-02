import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { testDependencies } from '../test/dependencies';
import { GameDatabase } from '../data/db';

const opened: GameDatabase[] = [];
beforeEach(() => {
  window.history.replaceState(null, '', window.location.pathname);
  localStorage.clear();
});
afterEach(() => vi.restoreAllMocks());
afterEach(async () => { for (const db of opened) { db.close(); await GameDatabase.delete(db.name); } opened.length = 0; });

async function setup(die = 11) {
  const context = testDependencies(die);
  opened.push(context.db);
  render(<App dependencies={context.dependencies} />);
  const user = userEvent.setup();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Бросить d20' })).toBeEnabled());
  return { ...context, user };
}

async function chooseTask(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole('button', { name: 'Выбрать другое задание' }));
  await user.click(await screen.findByRole('button', { name: `Выбрать задание: ${name}` }));
  await screen.findByRole('button', { name: 'Бросить d20' });
}

describe('player flow', () => {
  it('shows one selected pair on the main page and the full catalogue on a separate page', async () => {
    const { user } = await setup();
    expect(screen.getByRole('heading', { name: 'Страж кофемашины' })).toBeVisible();
    expect(screen.getByText('Человек')).toBeVisible();
    expect(screen.getByText('Воля')).toBeVisible();
    expect(screen.getByText('Внимание')).toBeVisible();
    expect(screen.getByRole('region', { name: 'Выбранное задание' })).toBeVisible();
    expect(screen.queryByText('Посмотреть короткое видео')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Выбрать задание:/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Выбрать другое задание' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Выберите задание' })).toBeVisible();
    expect(screen.getAllByRole('button', { name: /^Выбрать задание:/ })).toHaveLength(10);
    for (const choice of screen.getAllByRole('button', { name: /^Выбрать задание:/ })) {
      expect(choice.getAttribute('aria-label')).toContain(choice.textContent);
    }
    expect(screen.getByText('10 заданий')).toBeVisible();
    expect(screen.queryByText('Сложность 20')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Бросить d20' })).not.toBeInTheDocument();
    expect(screen.getByText('Посмотреть короткое видео')).toBeVisible();
    expect(screen.getByText('Полистать развлекательную ленту')).toBeVisible();
    const last = screen.getByRole('button', { name: 'Выбрать задание: Подготовить раздел в отчете' });
    await user.click(last);
    expect(await screen.findByRole('region', { name: 'Выбранное задание' })).toHaveTextContent('Подготовить раздел в отчете');
    expect(screen.getAllByText(/Проверка: .*\+ d20 > 22/)).toHaveLength(1);
    expect(screen.queryByText('Посмотреть короткое видео')).not.toBeInTheDocument();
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
    await chooseTask(user, name);
    await user.click(screen.getByRole('button', { name: 'Бросить d20' }));
    const active = await screen.findByRole('region', { name: 'Текущая сессия' });
    expect(within(active).getByRole('timer')).toHaveTextContent(duration);
    expect(within(active).getByRole('heading', { name })).toBeVisible();
  });

  it('offers a clear empty history and opens the task catalogue', async () => {
    const { user } = await setup();
    await user.click(screen.getByRole('button', { name: 'История' }));
    expect(await screen.findByText('Пока нет сессий')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Выбрать задание' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Выберите задание' })).toBeVisible();
  });

  it('allows choosing the same task and returning without a new choice', async () => {
    const { user, repository } = await setup();
    const first = 'Закрыть мелкую задачу, которую давно откладываешь';
    await chooseTask(user, first);
    await user.click(screen.getByRole('button', { name: 'Выбрать другое задание' }));
    await user.click(screen.getByRole('button', { name: 'Вернуться к игре' }));
    expect(screen.getByRole('region', { name: 'Выбранное задание' })).toHaveTextContent(first);
    expect((await repository.readState()).history).toHaveLength(0);
  });

  it('restores the selected preference and falls back for an unknown task', async () => {
    localStorage.setItem('documents-and-deadlines:selected-task', 'prepare-report-section');
    const { user } = await setup();
    expect(screen.getByRole('region', { name: 'Выбранное задание' })).toHaveTextContent('Подготовить раздел в отчете');
    await chooseTask(user, 'Изучить рабочую инструкцию');
    expect(localStorage.getItem('documents-and-deadlines:selected-task')).toBe('study-work-instructions');
  });

  it('uses the first task when the remembered task has been removed', async () => {
    localStorage.setItem('documents-and-deadlines:selected-task', 'sort-email');
    await setup();
    expect(screen.getByRole('region', { name: 'Выбранное задание' })).toHaveTextContent('Закрыть мелкую задачу, которую давно откладываешь');
  });

  it('keeps task selection and rolling available when preference storage is blocked', async () => {
    const getItem = Storage.prototype.getItem;
    const setItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function(this: Storage, key) {
      if (key === 'documents-and-deadlines:selected-task') throw new DOMException('Blocked', 'SecurityError');
      return getItem.call(this, key);
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function(this: Storage, key, value) {
      if (key === 'documents-and-deadlines:selected-task') throw new DOMException('Blocked', 'SecurityError');
      return setItem.call(this, key, value);
    });
    const { user } = await setup(20);
    await chooseTask(user, 'Подготовить раздел в отчете');
    await user.click(screen.getByRole('button', { name: 'Бросить d20' }));
    expect(await screen.findByRole('timer')).toHaveTextContent('25:00');
  });
});
