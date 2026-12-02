import { describe, expect, it } from 'vitest';
import { resolveCheck } from './game';
import { character } from '../game/catalog';
import { legacyTaskPairs as taskPairs } from '../test/fixtures';

const task = taskPairs[0]!;

describe('resolveCheck', () => {
  it.each([[1, 11, 'procrastination'], [10, 20, 'procrastination'], [11, 21, 'work'], [20, 30, 'work']] as const)(
    'resolves d20=%i to total=%i and %s using strict comparison', (die, total, outcome) => {
      expect(resolveCheck(character, task, die)).toEqual({ die, attribute: 'attention', attributeValue: 10, total, difficulty: 20, outcome });
    },
  );

  it('uses the task attribute directly, not the other attribute or a D&D modifier', () => {
    const different = { ...character, will: 7, attention: 13 };
    expect(resolveCheck(different, task, 8).total).toBe(21);
    expect(resolveCheck(different, taskPairs[1]!, 8).total).toBe(15);
  });

  it.each([0, 21, 1.5, NaN, Infinity])('rejects invalid die %s', (die) => {
    expect(() => resolveCheck(character, task, die)).toThrow(RangeError);
  });
});
