import type { Attribute } from '../domain/game';
import type { SessionStatus } from '../domain/session';

export const attributeNames: Record<Attribute, string> = { will: 'Воля', attention: 'Внимание' };
export const statusNames: Record<SessionStatus, string> = { active: 'Идёт', completed: 'Завершена', cancelled: 'Отменена' };

export function clockText(milliseconds: number): string {
  const seconds = Math.ceil(Math.max(0, milliseconds) / 1_000);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export function dateText(value: number): string {
  return new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}
