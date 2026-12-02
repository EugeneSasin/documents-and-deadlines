import { resolveCheck } from '../domain/game';
import type { PreparedSession, Session } from '../domain/session';
import { character } from '../game/catalog';
import type { TaskPair } from '../domain/game';

// Persisted sessions from the first released catalogue remain valid after updates.
export const legacyTaskPairs: readonly TaskPair[] = [
  { id: 'sort-email', workAction: 'Разобрать входящие письма', procrastinationAction: 'Посмотреть короткое видео', attribute: 'attention', difficulty: 20, workDurationMs: 600_000, procrastinationDurationMs: 180_000 },
  { id: 'start-postponed-task', workAction: 'Начать отложенную задачу', procrastinationAction: 'Полистать развлекательную ленту', attribute: 'will', difficulty: 20, workDurationMs: 600_000, procrastinationDurationMs: 300_000 },
];

export function prepare(die = 11, id = 'session-a', taskIndex = 0): PreparedSession {
  const task = legacyTaskPairs[taskIndex]!;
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
