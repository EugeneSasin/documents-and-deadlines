import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { testDependencies } from '../test/dependencies';
import { GameDatabase } from '../data/db';
import { prepare } from '../test/fixtures';

const opened: GameDatabase[] = [];
beforeEach(() => { window.history.replaceState(null, '', window.location.pathname); localStorage.clear(); });
afterEach(async () => {
  vi.restoreAllMocks();
  for (const db of opened) { db.close(); await GameDatabase.delete(db.name); }
  opened.length = 0;
});

const files = {
  idle: 'office-fantasy-sheet.png',
  work: 'office-fantasy-work-sheet.png',
  procrastination: 'office-fantasy-procrastination-sheet.png',
};
function expectAvatar(state: keyof typeof files) {
  expect(screen.getByRole('complementary', { name: 'Персонаж' }).querySelector('img'))
    .toHaveAttribute('src', expect.stringContaining(files[state]));
}
async function setup(die: number) {
  const context = testDependencies(die);
  opened.push(context.db);
  const view = render(<App dependencies={context.dependencies}/>);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Бросить d20' })).toBeEnabled());
  return { ...context, view, user: userEvent.setup() };
}

describe('session-dependent avatar', () => {
  it.each([[7, 'work'], [6, 'procrastination']] as const)('shows %s roll as %s through navigation, restore and cancellation', async (die, outcome) => {
    const { user, view, dependencies } = await setup(die);
    expectAvatar('idle');
    await user.click(screen.getByRole('button', { name: 'Бросить d20' }));
    await screen.findByRole('timer');
    expectAvatar(outcome);
    await user.click(screen.getByRole('button', { name: 'История' }));
    expectAvatar(outcome);
    await user.click(screen.getByRole('button', { name: 'Игра' }));
    view.unmount();
    render(<App dependencies={dependencies}/>);
    await screen.findByRole('timer');
    expectAvatar(outcome);
    await user.click(screen.getByRole('button', { name: 'Отменить сессию' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Бросить d20' })).toBeEnabled());
    expectAvatar('idle');
  });

  it.each([[7, 'work'], [6, 'procrastination']] as const)('returns to idle after the %s roll %s session expires', async (die, outcome) => {
    const { user, repository, setTime } = await setup(die);
    await user.click(screen.getByRole('button', { name: 'Бросить d20' }));
    await screen.findByRole('timer');
    expectAvatar(outcome);
    const active = (await repository.readState()).active!;
    setTime(active.endsAt);
    fireEvent(document, new Event('visibilitychange'));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Бросить d20' })).toBeEnabled());
    expectAvatar('idle');
    const history = (await repository.readState()).history;
    expect(history[0]?.status).toBe('completed');
    expect(history[0]?.check.outcome).toBe(outcome);
  });

  it('stays idle while saving and on failure, then reflects the original result after retry', async () => {
    const { user, repository, dependencies } = await setup(6);
    const roll = vi.spyOn(dependencies, 'rollD20');
    let rejectAttempt!: () => void;
    vi.spyOn(repository, 'startSession').mockImplementationOnce(() => new Promise((_, reject) => {
      rejectAttempt = () => reject(new Error('Storage unavailable'));
    }));
    await user.click(screen.getByRole('button', { name: 'Бросить d20' }));
    expectAvatar('idle');
    expect(screen.getByRole('button', { name: 'Бросить d20' })).toBeDisabled();
    rejectAttempt();
    await screen.findByRole('alert');
    expectAvatar('idle');
    await user.click(screen.getByRole('button', { name: /^Повторить$/ }));
    await screen.findByRole('timer');
    expectAvatar('procrastination');
    expect(roll).toHaveBeenCalledTimes(1);
  });

  it('restores a working guardian from a legacy snapshot without an id', async () => {
    const context = testDependencies();
    opened.push(context.db);
    await context.repository.startSession(prepare(), 1_000);
    render(<App dependencies={context.dependencies}/>);
    await screen.findByRole('timer');
    expectAvatar('work');
  });

  it('keeps an unknown snapshot readable without showing another heros image', async () => {
    const context = testDependencies();
    opened.push(context.db);
    const attempt = prepare();
    attempt.characterSnapshot.name = 'Неизвестный герой';
    await context.repository.startSession(attempt, 1_000);
    render(<App dependencies={context.dependencies}/>);
    await screen.findByRole('timer');
    const card = screen.getByRole('complementary', { name: 'Персонаж' });
    expect(card).toHaveTextContent('Неизвестный герой');
    expect(card.querySelector('img')).toBeNull();
  });
});
