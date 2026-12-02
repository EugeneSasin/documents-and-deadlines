import { characters, taskPairs } from '../game/catalog';

const storageKey = 'documents-and-deadlines:selected-task';

export function readSelectedTaskId(): string {
  try {
    const saved = window.localStorage.getItem(storageKey);
    if (taskPairs.some((task) => task.id === saved)) return saved!;
  } catch { /* The preference is optional; session data uses IndexedDB. */ }
  return taskPairs[0]!.id;
}

export function rememberSelectedTask(id: string): void {
  try { window.localStorage.setItem(storageKey, id); }
  catch { /* Keep the live selection usable when preference storage is blocked. */ }
}

const characterStorageKey = 'documents-and-deadlines:selected-character';

export function readSelectedCharacterId(): string {
  try {
    const saved = window.localStorage.getItem(characterStorageKey);
    if (characters.some((item) => item.id === saved)) return saved!;
  } catch { /* Character preferences do not control durable session data. */ }
  return characters[0]!.id;
}

export function rememberSelectedCharacter(id: string): void {
  try { window.localStorage.setItem(characterStorageKey, id); }
  catch { /* The in-memory choice remains available. */ }
}
