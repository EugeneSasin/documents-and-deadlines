import type { Ref } from 'react';
import { canCancelSession, getRemainingMs, selectedAction, type Session } from '../domain/session';
import { attributeNames, clockText } from './presentation';
import styles from '../app/App.module.css';
import { DrawnDie } from './DrawnDie';

interface Props { session: Session; now: number; busy: boolean; onCancel(): void; ref?: Ref<HTMLElement> }

export function ActiveSession({ session, now, busy, onCancel, ref }: Props) {
  const { check } = session;
  return <section ref={ref} tabIndex={-1} className={styles.active} aria-label="Текущая сессия">
    <div className={styles.activeHeading}>
      <div>
        <p className={styles.eyebrow}>{check.outcome === 'work' ? 'Работа' : 'Прокрастинация'}</p>
        <h2>{selectedAction(session)}</h2>
        <p className={styles.muted}>{attributeNames[check.attribute]} {check.attributeValue} · {check.die} + {check.attributeValue} = {check.total} · {check.total} {check.outcome === 'work' ? '>' : '≤'} {check.difficulty}</p>
      </div>
      <div className={styles.resultDie}><DrawnDie value={check.die}/><span>d20: {check.die}</span></div>
    </div>
    <p className={styles.timer} role="timer" aria-live="off" aria-label="Осталось времени">{clockText(getRemainingMs(session.endsAt, now))}</p>
    <div className={styles.cancelRow}><button className={styles.secondaryButton} onClick={onCancel} disabled={busy || !canCancelSession(session, now)}>Отменить сессию</button><span className={styles.muted}>Без штрафа. Результат останется в истории.</span></div>
  </section>;
}
