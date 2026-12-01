import { describe, expect, it } from 'vitest';
import { character, taskPairs } from './catalog';

describe('preset game content', () => {
  it('provides the agreed human character and attributes', () => {
    expect(character).toEqual({ name: 'Страж кофемашины', race: 'Человек', will: 10, attention: 10 });
  });

  it('provides exactly the two agreed pairs including both durations', () => {
    expect(taskPairs).toEqual([
      { id: 'sort-email', workAction: 'Разобрать входящие письма', procrastinationAction: 'Посмотреть короткое видео', attribute: 'attention', difficulty: 20, workDurationMs: 600_000, procrastinationDurationMs: 180_000 },
      { id: 'start-postponed-task', workAction: 'Начать отложенную задачу', procrastinationAction: 'Полистать развлекательную ленту', attribute: 'will', difficulty: 20, workDurationMs: 600_000, procrastinationDurationMs: 300_000 },
    ]);
  });
});
