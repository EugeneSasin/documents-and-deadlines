export type Attribute = 'will' | 'attention';
export type Outcome = 'work' | 'procrastination';

export interface Character {
  id?: string;
  name: string;
  race: string;
  will: number;
  attention: number;
}

export interface TaskPair {
  id: string;
  workAction: string;
  procrastinationAction: string;
  attribute: Attribute;
  difficulty: number;
  workDurationMs: number;
  procrastinationDurationMs: number;
}

export interface CheckResult {
  die: number;
  attribute: Attribute;
  attributeValue: number;
  total: number;
  difficulty: number;
  outcome: Outcome;
}

export function resolveCheck(character: Character, task: TaskPair, die: number): CheckResult {
  if (!Number.isInteger(die) || die < 1 || die > 20) throw new RangeError('d20 должен быть целым числом от 1 до 20');
  const attributeValue = character[task.attribute];
  const total = die + attributeValue;
  return { die, attribute: task.attribute, attributeValue, total, difficulty: task.difficulty, outcome: total > task.difficulty ? 'work' : 'procrastination' };
}
