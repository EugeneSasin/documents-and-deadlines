import { afterEach, describe, expect, it, vi } from 'vitest';
import { GameDatabase } from './db';
import { SessionRepository } from './sessionRepository';
import { prepare } from '../test/fixtures';

const databases: GameDatabase[] = [];
function create(name: string = crypto.randomUUID()) {
  const db = new GameDatabase(name);
  databases.push(db);
  return { db, repo: new SessionRepository(db) };
}

afterEach(async () => {
  vi.restoreAllMocks();
  const names = new Set(databases.map((db) => db.name));
  databases.forEach((db) => db.close());
  for (const name of names) await GameDatabase.delete(name);
  databases.length = 0;
});

describe('durable sessions', () => {
  it('starts one record with the selected duration and reads it as active', async () => {
    const { repo } = create();
    const saved = await repo.startSession(prepare(10), 1_000);
    expect(saved).toMatchObject({ status: 'active', startedAt: 1_000, endsAt: 181_000, endedAt: null });
    expect(await repo.readState()).toEqual({ active: saved, history: [saved] });
  });

  it('uses five minutes for the other procrastination pair', async () => {
    const { repo } = create();
    expect((await repo.startSession(prepare(1, 'other', 1), 1_000)).endsAt).toBe(301_000);
  });

  it('restores a database after closing and reopening it', async () => {
    const first = create();
    await first.repo.startSession(prepare(), 1_000);
    first.db.close();
    const second = create(first.db.name);
    expect((await second.repo.readState()).active?.check.die).toBe(11);
  });

  it('accepts just one start across two repository instances', async () => {
    const first = create();
    const second = create(first.db.name);
    const [a, b] = await Promise.all([
      first.repo.startSession(prepare(11, 'first'), 1_000),
      second.repo.startSession(prepare(10, 'second'), 1_000),
    ]);
    expect(a.id).toBe(b.id);
    expect((await first.repo.readState()).history).toHaveLength(1);
  });

  it('reuses IDs without restarting terminal sessions', async () => {
    const { repo } = create();
    const candidate = prepare();
    await repo.startSession(candidate, 1_000);
    await repo.cancelSession(candidate.id, 2_000);
    expect((await repo.startSession(candidate, 3_000)).status).toBe('cancelled');
    expect((await repo.readState()).active).toBeNull();
    expect((await repo.readState()).history).toHaveLength(1);
  });

  it('cancels without changing the check and orders new records first', async () => {
    const { repo } = create();
    const first = await repo.startSession(prepare(), 1_000);
    const cancelled = await repo.cancelSession(first.id, 2_000);
    expect(cancelled).toMatchObject({ check: first.check, status: 'cancelled', endedAt: 2_000 });
    await repo.startSession(prepare(10, 'second'), 3_000);
    expect((await repo.readState()).history.map((item) => item.id)).toEqual(['second', first.id]);
  });

  it('finishes at the original deadline, once, after reopening late', async () => {
    const { repo } = create();
    await repo.startSession(prepare(), 1_000);
    await repo.reconcileSession(800_000);
    await repo.reconcileSession(900_000);
    const state = await repo.readState();
    expect(state.active).toBeNull();
    expect(state.history).toHaveLength(1);
    expect(state.history[0]).toMatchObject({ status: 'completed', endedAt: 601_000 });
  });

  it('completion wins over cancellation exactly at the deadline', async () => {
    const { repo } = create();
    await repo.startSession(prepare(), 1_000);
    expect(await repo.cancelSession('session-a', 601_000)).toMatchObject({ status: 'completed', endedAt: 601_000 });
  });

  it('late commands for an old session never release a newer active session', async () => {
    const { repo } = create();
    await repo.startSession(prepare(), 1_000);
    await repo.cancelSession('session-a', 2_000);
    await repo.startSession(prepare(11, 'new'), 3_000);
    await repo.cancelSession('session-a', 4_000);
    await repo.cancelSession('missing', 4_000);
    expect((await repo.readState()).active?.id).toBe('new');
  });

  it('reconciles an expired session before accepting another', async () => {
    const { repo } = create();
    await repo.startSession(prepare(), 1_000);
    await repo.startSession(prepare(11, 'new'), 700_000);
    const state = await repo.readState();
    expect(state.active?.id).toBe('new');
    expect(state.history.find((item) => item.id === 'session-a')?.status).toBe('completed');
  });

  it('retains a snapshot when live source objects change', async () => {
    const { repo } = create();
    const candidate = prepare();
    await repo.startSession(candidate, 1_000);
    candidate.taskSnapshot.workAction = 'Changed';
    candidate.taskSnapshot.difficulty = 99;
    candidate.characterSnapshot.attention = 99;
    expect((await repo.readState()).history[0]).toMatchObject({
      taskSnapshot: { workAction: 'Разобрать входящие письма', difficulty: 20 },
      characterSnapshot: { attention: 10 },
    });
  });

  it('rolls back the entire start if saving the active pointer fails, then retries with fresh time', async () => {
    const { db, repo } = create();
    const candidate = prepare();
    const fail = vi.spyOn(db.appState, 'put').mockRejectedValueOnce(new Error('Storage full'));
    await expect(repo.startSession(candidate, 1_000)).rejects.toThrow('Storage full');
    fail.mockRestore();
    expect((await repo.readState()).history).toEqual([]);
    expect(await repo.startSession(candidate, 500_000)).toMatchObject({
      id: candidate.id, check: { die: 11 }, startedAt: 500_000, endsAt: 1_100_000,
    });
  });

  it('does not disguise read failures as empty history', async () => {
    const { db, repo } = create();
    vi.spyOn(db.sessions, 'toArray').mockRejectedValueOnce(new Error('Read failed'));
    await expect(repo.readState()).rejects.toThrow('Read failed');
  });

  it('preserves active state when cancellation cannot be persisted', async () => {
    const { db, repo } = create();
    await repo.startSession(prepare(), 1_000);
    const fail = vi.spyOn(db.sessions, 'put').mockRejectedValueOnce(new Error('Write failed'));
    await expect(repo.cancelSession('session-a', 2_000)).rejects.toThrow('Write failed');
    fail.mockRestore();
    expect((await repo.readState()).active?.status).toBe('active');
  });
});
