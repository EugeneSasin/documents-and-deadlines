import Dexie, { type EntityTable } from 'dexie';
import type { Session } from '../domain/session';

export interface ActivePointer { key: 'active-session'; sessionId: string | null }

export class GameDatabase extends Dexie {
  sessions!: EntityTable<Session, 'id'>;
  appState!: EntityTable<ActivePointer, 'key'>;

  constructor(name = 'documents-and-deadlines') {
    super(name);
    this.version(1).stores({ sessions: 'id, startedAt, status', appState: 'key' });
  }
}
