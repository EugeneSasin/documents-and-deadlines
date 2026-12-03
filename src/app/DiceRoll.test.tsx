import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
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

async function setup(die = 7, reduced = false) {
  const media = Object.assign(new EventTarget(), {
    matches: reduced, media: '(prefers-reduced-motion: reduce)', onchange: null,
    addListener() {}, removeListener() {},
  }) as MediaQueryList;
  vi.spyOn(window, 'matchMedia').mockReturnValue(media);
  const context = testDependencies(die);
  opened.push(context.db);
  const roll = vi.spyOn(context.dependencies, 'rollD20');
  const view = render(<App dependencies={context.dependencies}/>);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Бросить d20' })).toBeEnabled());
  return { ...context, view, media, roll, user: userEvent.setup() };
}
function expectIdle() {
  expect(screen.getByRole('complementary', { name: 'Персонаж' }).querySelector('img'))
    .toHaveAttribute('src', expect.stringContaining('office-fantasy-sheet.png'));
}
async function saved(repository: ReturnType<typeof testDependencies>['repository']) {
  await waitFor(async () => expect((await repository.readState()).active).not.toBeNull());
}

describe('drawn d20 reveal', () => {
  it.each([[7, 'work'], [6, 'procrastination']] as const)('animates %i once then reveals %s and focuses the result', async (die, outcome) => {
    const { user, repository, roll } = await setup(die);
    expect(screen.getByRole('img', { name: 'Кубик d20' })).toBeVisible();
    const button = screen.getByRole('button', { name: 'Бросить d20' });
    await user.click(button);
    await saved(repository);
    expect(screen.getByRole('img', { name: 'Кубик d20 катится' })).toBeVisible();
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
    expectIdle();
    expect(button).toBeDisabled();
    fireEvent.click(button);
    await screen.findByRole('timer', {}, { timeout: 2_500 });
    expect(screen.getByRole('img', { name: `На кубике ${die}` })).toBeVisible();
    expect(screen.getByRole('complementary', { name: 'Персонаж' }).querySelector('img'))
      .toHaveAttribute('src', expect.stringContaining(`office-fantasy-${outcome}-sheet.png`));
    await waitFor(() => expect(screen.getByRole('region', { name: 'Текущая сессия' })).toHaveFocus());
    expect(roll).toHaveBeenCalledTimes(1);
    expect((await repository.readState()).history).toHaveLength(1);
  });

  it('does not reveal an unsaved result when storage is slower than the animation', async () => {
    const { user, repository } = await setup();
    const start = repository.startSession.bind(repository);
    let release!: () => void;
    vi.spyOn(repository, 'startSession').mockImplementationOnce(async (...args) => {
      await new Promise<void>((resolve) => { release = resolve; });
      return start(...args);
    });
    await user.click(screen.getByRole('button', { name: 'Бросить d20' }));
    await screen.findByRole('img', { name: 'Кубик d20' }, { timeout: 2_500 });
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
    expectIdle();
    expect(screen.getByRole('button', { name: 'Бросить d20' })).toBeDisabled();
    release();
    await screen.findByRole('timer');
    expect(screen.getByRole('img', { name: 'На кубике 7' })).toBeVisible();
  });

  it('stops on failure and retries the original die without another animation', async () => {
    const { user, repository, roll } = await setup(6);
    vi.spyOn(repository, 'startSession').mockRejectedValueOnce(new Error('Full'));
    await user.click(screen.getByRole('button', { name: 'Бросить d20' }));
    await screen.findByRole('alert');
    expect(screen.queryByRole('img', { name: 'Кубик d20 катится' })).not.toBeInTheDocument();
    expectIdle();
    await user.click(screen.getByRole('button', { name: /^Повторить$/ }));
    await screen.findByRole('timer');
    expect(screen.getByRole('img', { name: 'На кубике 6' })).toBeVisible();
    expect(roll).toHaveBeenCalledTimes(1);
  });

  it('does not replay the animation after navigating away', async () => {
    const { user, repository, roll } = await setup();
    await user.click(screen.getByRole('button', { name: 'Бросить d20' }));
    await saved(repository);
    await user.click(screen.getByRole('button', { name: 'История' }));
    await user.click(screen.getByRole('button', { name: 'Игра' }));
    await screen.findByRole('timer');
    expect(screen.getByRole('img', { name: 'На кубике 7' })).toBeVisible();
    expect(roll).toHaveBeenCalledTimes(1);
  });

  it('restores a saved roll immediately after remount during the animation', async () => {
    const { user, repository, view, dependencies, roll } = await setup();
    await user.click(screen.getByRole('button', { name: 'Бросить d20' }));
    await saved(repository);
    view.unmount();
    render(<App dependencies={dependencies}/>);
    await screen.findByRole('timer');
    expect(screen.getByRole('img', { name: 'На кубике 7' })).toBeVisible();
    expect(roll).toHaveBeenCalledTimes(1);
  });

  it.each(['preference', 'hidden'])('finishes presentation on %s without changing the saved roll', async (reason) => {
    const { user, repository, media, roll } = await setup();
    await user.click(screen.getByRole('button', { name: 'Бросить d20' }));
    await saved(repository);
    expect(screen.getByRole('img', { name: 'Кубик d20 катится' })).toBeVisible();
    if (reason === 'preference') {
      Object.assign(media, { matches: true });
      act(() => { media.dispatchEvent(new Event('change')); });
    } else {
      vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
      fireEvent(document, new Event('visibilitychange'));
    }
    await screen.findByRole('timer');
    expect(screen.getByRole('img', { name: 'На кубике 7' })).toBeVisible();
    expect(roll).toHaveBeenCalledTimes(1);
  });

  it('reveals immediately with reduced motion', async () => {
    const { user, roll } = await setup(7, true);
    await user.click(screen.getByRole('button', { name: 'Бросить d20' }));
    await screen.findByRole('timer');
    expect(screen.queryByRole('img', { name: 'Кубик d20 катится' })).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'На кубике 7' })).toBeVisible();
    expect(roll).toHaveBeenCalledTimes(1);
  });
});
