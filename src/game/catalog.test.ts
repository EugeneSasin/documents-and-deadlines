import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { character, taskPairs } from './catalog';
import { resolveCheck } from '../domain/game';
import { selectedAction, selectedDuration } from '../domain/session';

const approvedRows = readFileSync(resolve('docs/office-task-balance.md'), 'utf8')
  .split('\n').filter((line) => /^\| .*\| (Воля|Внимание) 10 \|/.test(line))
  .map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()));

describe('preset game content', () => {
  it('provides the agreed human character and attributes', () => {
    expect(character).toEqual({ name: 'Страж кофемашины', race: 'Человек', will: 10, attention: 10 });
  });

  it('offers ten independently selectable tasks without reusing the removed task IDs', () => {
    expect(approvedRows).toHaveLength(10);
    expect(taskPairs).toHaveLength(10);
    expect(new Set(taskPairs.map((task) => task.id)).size).toBe(10);
    expect(taskPairs.some((task) => ['sort-email', 'start-postponed-task'].includes(task.id))).toBe(false);
  });

  it.each(approvedRows)('resolves all rolls and both timed actions for %s', (name, attribute, difficulty, _range, chance, workMinutes, alternative) => {
    const task = taskPairs.find((candidate) => candidate.workAction === name);
    expect(task, `Missing approved task: ${name}`).toBeDefined();
    const successes = Array.from({ length: 20 }, (_, index) => resolveCheck(character, task!, index + 1))
      .filter((check) => check.outcome === 'work');
    expect(successes).toHaveLength(Number(chance!.match(/= (\d+)%/)![1]) / 5);
    const threshold = Number(difficulty) - 10;
    const failed = resolveCheck(character, task!, threshold);
    expect(failed).toMatchObject({ attribute: attribute === 'Воля 10' ? 'will' : 'attention', attributeValue: 10, difficulty: Number(difficulty), outcome: 'procrastination' });
    const passed = resolveCheck(character, task!, threshold + 1);
    expect(passed.outcome).toBe('work');
    const prepare = (check: typeof failed) => ({ id: 'check', characterSnapshot: character, taskSnapshot: task!, check });
    expect(selectedAction(prepare(passed))).toBe(name);
    expect(selectedDuration(prepare(passed))).toBe(parseInt(workMinutes!, 10) * 60_000);
    const [action, duration] = alternative!.split(' — ');
    expect(selectedAction(prepare(failed))).toBe(action);
    expect(selectedDuration(prepare(failed))).toBe(parseInt(duration!, 10) * 60_000);
  });
});
