import { GameDatabase } from './db';
import { resolveSessionStatus, selectedDuration, type PreparedSession, type Session } from '../domain/session';

export interface SessionState { active: Session | null; history: Session[] }
export interface SessionStore {
  readState(): Promise<SessionState>;
  startSession(candidate: PreparedSession, now: number): Promise<Session>;
  reconcileSession(now: number): Promise<Session | null>;
  cancelSession(id: string, now: number): Promise<Session | null>;
}

export class SessionRepository implements SessionStore {
  constructor(private readonly db: GameDatabase) {}

  readState(): Promise<SessionState> {
    return this.db.transaction('r', this.db.sessions, this.db.appState, async () => {
      const pointer = await this.db.appState.get('active-session');
      const history = await this.db.sessions.toArray();
      const active = history.find((item) => item.id === pointer?.sessionId && item.status === 'active') ?? null;
      if (pointer?.sessionId && !active) throw new Error('Не удалось восстановить текущую сессию. Данные сохранены.');
      history.sort((a, b) => b.startedAt - a.startedAt || a.id.localeCompare(b.id));
      return { active, history };
    });
  }

  startSession(candidate: PreparedSession, now: number): Promise<Session> {
    return this.db.transaction('rw', this.db.sessions, this.db.appState, async () => {
      const existing = await this.db.sessions.get(candidate.id);
      if (existing) return existing;
      const active = await this.reconcileWithinTransaction(now);
      if (active) return active;
      const session: Session = {
        ...structuredClone(candidate), startedAt: now,
        endsAt: now + selectedDuration(candidate), status: 'active', endedAt: null,
      };
      await this.db.sessions.add(session);
      await this.db.appState.put({ key: 'active-session', sessionId: session.id });
      return session;
    });
  }

  reconcileSession(now: number): Promise<Session | null> {
    return this.db.transaction('rw', this.db.sessions, this.db.appState, () => this.reconcileWithinTransaction(now));
  }

  cancelSession(id: string, now: number): Promise<Session | null> {
    return this.db.transaction('rw', this.db.sessions, this.db.appState, async () => {
      const current = await this.db.sessions.get(id);
      if (!current) return null;
      const status = resolveSessionStatus(current, 'cancel', now);
      if (status === current.status) return current;
      const updated: Session = { ...current, status, endedAt: status === 'completed' ? current.endsAt : now };
      await this.db.sessions.put(updated);
      const pointer = await this.db.appState.get('active-session');
      if (pointer?.sessionId === id) await this.db.appState.put({ key: 'active-session', sessionId: null });
      return updated;
    });
  }

  private async reconcileWithinTransaction(now: number): Promise<Session | null> {
    const pointer = await this.db.appState.get('active-session');
    if (!pointer?.sessionId) return null;
    const current = await this.db.sessions.get(pointer.sessionId);
    if (!current) throw new Error('Не удалось восстановить текущую сессию. Данные сохранены.');
    if (resolveSessionStatus(current, 'reconcile', now) === 'active') return current;
    if (current.status === 'active') await this.db.sessions.put({ ...current, status: 'completed', endedAt: current.endsAt });
    await this.db.appState.put({ key: 'active-session', sessionId: null });
    return null;
  }
}
