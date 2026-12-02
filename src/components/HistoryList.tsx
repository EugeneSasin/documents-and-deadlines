import { selectedAction, selectedDuration, type Session } from '../domain/session';
import { attributeNames, dateText, statusNames } from './presentation';
import styles from '../app/App.module.css';
import { characterLabel } from './CharacterDetails';

export function HistoryList({ history, onChooseTask }: { history: readonly Session[]; onChooseTask(): void }) {
  if (!history.length) return <div className={styles.empty}><h2>Пока нет сессий</h2><p>Первый бросок начнёт вашу историю.</p><button className={styles.primaryButton} onClick={onChooseTask}>Выбрать задание</button></div>;
  return <ol className={styles.history}>{history.map((session) => <li key={session.id}>
    <article className={styles.historyCard}>
      <div className={styles.historyHeading}><span>{session.check.outcome === 'work' ? 'Работа' : 'Прокрастинация'} · {selectedDuration(session) / 60_000} мин</span><strong className={styles.status}>{statusNames[session.status]}</strong></div>
      <h3>{selectedAction(session)}</h3>
      <p className={styles.muted}>Задание: {session.taskSnapshot.workAction}</p>
      <p className={styles.muted}>Персонаж: {characterLabel(session.characterSnapshot)} · Воля {session.characterSnapshot.will} · Внимание {session.characterSnapshot.attention}</p>
      <p>{attributeNames[session.check.attribute]} {session.check.attributeValue} · {session.check.die} + {session.check.attributeValue} = {session.check.total} · Сложность {session.check.difficulty}</p>
      <p className={styles.historyDates}>Начало: <time dateTime={new Date(session.startedAt).toISOString()}>{dateText(session.startedAt)}</time>{session.endedAt !== null && <> · Окончание: <time dateTime={new Date(session.endedAt).toISOString()}>{dateText(session.endedAt)}</time></>}</p>
    </article>
  </li>)}</ol>;
}
