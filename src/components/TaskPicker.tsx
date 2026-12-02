import type { TaskPair } from '../domain/game';
import { TaskDetails } from './TaskDetails';
import styles from '../app/App.module.css';

interface Props { tasks: readonly TaskPair[]; selectedId: string; onSelect(id: string): void; disabled: boolean }

export function TaskPicker({ tasks, selectedId, onSelect, disabled }: Props) {
  return <fieldset className={styles.taskPicker} disabled={disabled}>
    <legend className={styles.srOnly}>Выберите задание</legend>
    <div className={styles.taskGrid}>{tasks.map((task) => <article key={task.id} aria-label={task.workAction} className={`${styles.task} ${selectedId === task.id ? styles.selected : ''}`}>
      <TaskDetails task={task}/>
      <div className={styles.taskChoice}>
        <button className={styles.secondaryButton} aria-label={`Выбрать задание: ${task.workAction}`} onClick={() => onSelect(task.id)}>Выбрать задание</button>
        {selectedId === task.id && <span className={styles.muted}>Выбрано</span>}
      </div>
    </article>)}</div>
  </fieldset>;
}
