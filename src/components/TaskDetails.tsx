import type { TaskPair } from '../domain/game';
import { attributeNames } from './presentation';
import styles from '../app/App.module.css';

export function TaskDetails({ task }: { task: TaskPair }) {
  return <>
    <h3>{task.workAction}</h3>
    <p className={styles.checkLabel}>Проверка: {attributeNames[task.attribute]} + d20 &gt; {task.difficulty}</p>
    <div className={styles.outcomes}>
      <div><p className={styles.outcomeLabel}>При успехе · {task.workDurationMs / 60_000} мин</p><p>{task.workAction}</p></div>
      <div><p className={styles.outcomeLabel}>При провале · {task.procrastinationDurationMs / 60_000} мин</p><p>{task.procrastinationAction}</p></div>
    </div>
  </>;
}
