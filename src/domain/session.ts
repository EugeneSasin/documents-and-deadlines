import type { Character, CheckResult, TaskPair } from './game';

export type SessionStatus = 'active' | 'completed' | 'cancelled';

export interface PreparedSession {
  id: string;
  characterSnapshot: Character;
  taskSnapshot: TaskPair;
  check: CheckResult;
}

export interface Session extends PreparedSession {
  startedAt: number;
  endsAt: number;
  status: SessionStatus;
  endedAt: number | null;
}

export function getRemainingMs(endsAt: number, now: number): number {
  return Math.max(0, endsAt - now);
}

export function canCancelSession(session: Session, now: number): boolean {
  return session.status === 'active' && now < session.endsAt;
}

export function resolveSessionStatus(session: Session, intent: 'reconcile' | 'cancel', now: number): SessionStatus {
  if (session.status !== 'active') return session.status;
  if (now >= session.endsAt) return 'completed';
  return intent === 'cancel' ? 'cancelled' : 'active';
}

export function selectedAction(session: PreparedSession): string {
  return session.check.outcome === 'work' ? session.taskSnapshot.workAction : session.taskSnapshot.procrastinationAction;
}

export function selectedDuration(session: PreparedSession): number {
  return session.check.outcome === 'work' ? session.taskSnapshot.workDurationMs : session.taskSnapshot.procrastinationDurationMs;
}
