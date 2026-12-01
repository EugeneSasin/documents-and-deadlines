import { GameDatabase } from '../data/db';
import { SessionRepository } from '../data/sessionRepository';
import type { GameDependencies } from '../app/useGameSession';

export function testDependencies(die = 11) {
  const db = new GameDatabase(crypto.randomUUID());
  const repository = new SessionRepository(db);
  let time = 1_000;
  const dependencies: GameDependencies = {
    repository, now: () => time, rollD20: () => die, newId: () => crypto.randomUUID(),
  };
  return { db, repository, dependencies, setTime: (value: number) => { time = value; } };
}
