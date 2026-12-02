import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useGameSession } from './useGameSession';
import { testDependencies } from '../test/dependencies';
import { character, taskPairs } from '../game/catalog';
import { GameDatabase } from '../data/db';
import { prepare } from '../test/fixtures';

const opened: GameDatabase[] = [];
afterEach(async () => { vi.restoreAllMocks(); for (const db of opened) { db.close(); await GameDatabase.delete(db.name); } opened.length = 0; });

async function setup(die = 11) {
  const context = testDependencies(die);
  opened.push(context.db);
  const rollD20 = vi.fn(context.dependencies.rollD20);
  context.dependencies.rollD20 = rollD20;
  const hook = renderHook(() => useGameSession(context.dependencies));
  await waitFor(() => expect(hook.result.current.loading || hook.result.current.busy).toBe(false));
  return { ...context, ...hook, rollD20 };
}

describe('game session coordination', () => {
  it('observes writes made outside the hook without polling or duplicating records', async () => {
    const { result, repository } = await setup();
    await act(async () => { await repository.startSession(prepare(10, 'another-tab'), 1_000); });
    await waitFor(() => expect(result.current.state?.active?.id).toBe('another-tab'));
    await act(async () => { await repository.cancelSession('another-tab', 2_000); });
    await waitFor(() => expect(result.current.state?.active).toBeNull());
    expect(result.current.state?.history).toHaveLength(1);
  });

  it('adopts the saved session when another start wins the race', async () => {
    const { result, repository } = await setup();
    const originalStart = repository.startSession.bind(repository);
    vi.spyOn(repository, 'startSession').mockImplementationOnce(async (candidate, now) => {
      await originalStart(prepare(10, 'winner'), now);
      return originalStart(candidate, now);
    });
    act(() => result.current.roll(taskPairs[0]!, character));
    await waitFor(() => expect(result.current.state?.active?.id).toBe('winner'));
    expect(result.current.state?.active?.check.die).toBe(10);
    expect(result.current.state?.history).toHaveLength(1);
  });

  it('finishes an expired saved session when the hook opens', async () => {
    const context = testDependencies();
    opened.push(context.db);
    await context.repository.startSession(prepare(), 1_000);
    context.setTime(700_000);
    const { result } = renderHook(() => useGameSession(context.dependencies));
    await waitFor(() => expect(result.current.state?.history[0]?.status).toBe('completed'));
    expect(result.current.state?.active).toBeNull();
  });

  it('accepts one roll for a double click and blocks further rolls while active', async () => {
    const { result, repository, rollD20 } = await setup();
    act(() => { result.current.roll(taskPairs[0]!, character); result.current.roll(taskPairs[0]!, character); });
    await waitFor(() => expect(result.current.state?.active).not.toBeNull());
    expect(result.current.state?.active?.check.total).toBe(21);
    act(() => result.current.roll(taskPairs[1]!, character));
    expect(rollD20).toHaveBeenCalledTimes(1);
    expect((await repository.readState()).history).toHaveLength(1);
  });

  it('retries the same die and ID after a delayed failed save with the full duration', async () => {
    const { result, repository, rollD20, setTime } = await setup();
    vi.spyOn(repository, 'startSession').mockRejectedValueOnce(new Error('Storage full'));
    act(() => result.current.roll(taskPairs[0]!, character));
    await waitFor(() => expect(result.current.error).toContain('сохранить'));
    expect((await repository.readState()).history).toHaveLength(0);
    setTime(500_000);
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.state?.active?.startedAt).toBe(500_000));
    expect(result.current.state?.active?.endsAt).toBe(800_000);
    expect(rollD20).toHaveBeenCalledTimes(1);
  });

  it('keeps a failed-start retry available when the player returns to the tab', async () => {
    const { result, repository, rollD20 } = await setup();
    vi.spyOn(repository, 'startSession').mockRejectedValueOnce(new Error('Storage full'));
    act(() => result.current.roll(taskPairs[0]!, character));
    await waitFor(() => expect(result.current.error).toContain('сохранить бросок'));
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    await waitFor(() => expect(result.current.busy).toBe(false));
    expect(result.current.error).toEqual(expect.stringContaining('сохранить бросок'));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.state?.active?.check.die).toBe(11));
    expect(rollD20).toHaveBeenCalledTimes(1);
  });

  it('keeps the pending roll recoverable after cancelling a session started by another tab', async () => {
    const { result, repository, rollD20 } = await setup();
    vi.spyOn(repository, 'startSession').mockRejectedValueOnce(new Error('Storage full'));
    act(() => result.current.roll(taskPairs[0]!, character));
    await waitFor(() => expect(result.current.error).toContain('сохранить бросок'));
    await act(async () => { await repository.startSession(prepare(10, 'another-tab'), 1_000); });
    await waitFor(() => expect(result.current.state?.active?.id).toBe('another-tab'));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.busy).toBe(false));
    expect(result.current.error).not.toBeNull();
    act(() => result.current.cancel());
    await waitFor(() => expect(result.current.state?.active).toBeNull());
    await waitFor(() => expect(result.current.busy).toBe(false));
    expect(result.current.error).toEqual(expect.stringContaining('сохранить бросок'));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.state?.active?.check.die).toBe(11));
    expect(rollD20).toHaveBeenCalledTimes(1);
  });

  it('retains a failed roll through a competing session and reconciles its expiry before retry', async () => {
    const { result, repository, rollD20, setTime } = await setup();
    vi.spyOn(repository, 'startSession').mockRejectedValueOnce(new Error('Full'));
    act(() => result.current.roll(taskPairs[0]!, character));
    await waitFor(() => expect(result.current.error).toContain('сохранить бросок'));
    await act(async () => { await repository.startSession(prepare(10, 'winner'), 1_000); });
    await waitFor(() => expect(result.current.state?.active?.id).toBe('winner'));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.busy).toBe(false));
    expect(result.current.error).not.toBeNull();
    setTime(182_000);
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    await waitFor(() => expect(result.current.state?.active).toBeNull());
    expect(result.current.blocked).toBe(true);
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.state?.active?.check.die).toBe(11));
    expect(result.current.state?.active).toMatchObject({ startedAt: 182_000, endsAt: 482_000 });
    expect(result.current.state?.history).toHaveLength(2);
    expect(rollD20).toHaveBeenCalledTimes(1);
  });

  it('retains the active timer on failed cancellation and can retry', async () => {
    const { result, repository } = await setup();
    act(() => result.current.roll(taskPairs[0]!, character));
    await waitFor(() => expect(result.current.state?.active?.status).toBe('active'));
    vi.spyOn(repository, 'cancelSession').mockRejectedValueOnce(new Error('Write failed'));
    act(() => result.current.cancel());
    await waitFor(() => expect(result.current.error).toContain('отменить'));
    expect(result.current.blocked).toBe(true);
    expect(result.current.state?.active?.status).toBe('active');
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.state?.history[0]?.status).toBe('cancelled'));
    await waitFor(() => expect(result.current.blocked).toBe(false));
  });

  it('shows completion errors at zero and retries without accepting a new roll', async () => {
    const { result, repository, setTime } = await setup();
    act(() => result.current.roll(taskPairs[0]!, character));
    await waitFor(() => expect(result.current.state?.active?.status).toBe('active'));
    vi.spyOn(repository, 'reconcileSession').mockRejectedValueOnce(new Error('Write failed'));
    setTime(700_000);
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    await waitFor(() => expect(result.current.error).toContain('завершение'));
    expect(result.current.blocked).toBe(true);
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.state?.history[0]?.status).toBe('completed'));
  });

  it('shows read errors instead of pretending there is an empty history', async () => {
    const context = testDependencies();
    opened.push(context.db);
    const failure = vi.spyOn(context.repository, 'readState').mockRejectedValue(new Error('Read failed'));
    const { result } = renderHook(() => useGameSession(context.dependencies));
    await waitFor(() => expect(result.current.error).toContain('загрузить'));
    expect(result.current.state).toBeNull();
    expect(result.current.blocked).toBe(true);
    failure.mockRestore();
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.error).toBeNull());
    await waitFor(() => expect(result.current.blocked).toBe(false));
  });
});
