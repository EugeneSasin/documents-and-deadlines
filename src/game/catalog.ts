import type { Character, TaskPair } from '../domain/game';

export const character: Readonly<Character> = Object.freeze({
  name: 'Страж кофемашины', race: 'Человек', will: 10, attention: 10,
});

export const taskPairs: readonly Readonly<TaskPair>[] = Object.freeze([
  Object.freeze({
    id: 'sort-email', workAction: 'Разобрать входящие письма',
    procrastinationAction: 'Посмотреть короткое видео', attribute: 'attention' as const,
    difficulty: 20, workDurationMs: 600_000, procrastinationDurationMs: 180_000,
  }),
  Object.freeze({
    id: 'start-postponed-task', workAction: 'Начать отложенную задачу',
    procrastinationAction: 'Полистать развлекательную ленту', attribute: 'will' as const,
    difficulty: 20, workDurationMs: 600_000, procrastinationDurationMs: 300_000,
  }),
]);
