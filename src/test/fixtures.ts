import { resolveCheck } from '../domain/game';
import type { PreparedSession, Session } from '../domain/session';
import { character, taskPairs } from '../game/catalog';

export function prepare(die = 11, id = 'session-a', taskIndex = 0): PreparedSession {
  const task = taskPairs[taskIndex]!;
  return {
    id,
    characterSnapshot: { ...character },
    taskSnapshot: { ...task },
    check: resolveCheck(character, task, die),
  };
}

export function session(overrides: Partial<Session> = {}): Session {
  return { ...prepare(), startedAt: 1_000, endsAt: 601_000, status: 'active', endedAt: null, ...overrides };
}
