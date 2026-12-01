import type { TaskPair } from '../domain/game';
import { attributeNames } from './presentation';
import styles from '../app/App.module.css';

interface Props { tasks: readonly TaskPair[]; selectedId: string; onSelect(id: string): void; disabled: boolean }

export function TaskPicker({ tasks, selectedId, onSelect, disabled }: Props) {
  return <fieldset className={styles.taskPicker} disabled={disabled}>
    <legend className={styles.srOnly}>Выберите задание</legend>
    <div className={styles.taskGrid}>{tasks.map((task) => <label key={task.id} className={`${styles.task} ${selectedId === task.id ? styles.selected : ''}`}>
      <div className={styles.taskHeading}><input type="radio" name="task" value={task.id} checked={selectedId === task.id} onChange={() => onSelect(task.id)} aria-label={task.workAction}/><h3>{task.workAction}</h3></div>
      <p className={styles.checkLabel}>Проверка: {attributeNames[task.attribute]} + d20 &gt; {task.difficulty}</p>
      <div className={styles.outcomes}>
        <div><p className={styles.outcomeLabel}>При успехе · {task.workDurationMs / 60_000} мин</p><p>{task.workAction}</p></div>
        <div><p className={styles.outcomeLabel}>При провале · {task.procrastinationDurationMs / 60_000} мин</p><p>{task.procrastinationAction}</p></div>
      </div>
    </label>)}</div>
  </fieldset>;
}
