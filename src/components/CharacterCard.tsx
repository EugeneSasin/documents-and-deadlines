import type { Character } from '../domain/game';
import styles from '../app/App.module.css';
import { CharacterDetails } from './CharacterDetails';

export function CharacterCard({ character, onChoose, disabled }: { character: Character; onChoose?: () => void; disabled: boolean }) {
  return <aside className={styles.character} aria-label="Персонаж">
    <div className={styles.coffee} aria-hidden="true"><svg width="48" height="48" viewBox="0 0 48 48" fill="none"><path d="M10 19h23v12a9 9 0 0 1-9 9h-5a9 9 0 0 1-9-9V19Z" stroke="currentColor" strokeWidth="2.5"/><path d="M33 21h3a6 6 0 0 1 0 12h-3M8 43h30M18 5v7m9-7v7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/></svg></div>
    <p className={styles.eyebrow}>Ваш персонаж</p>
    <CharacterDetails character={character}/>
    {onChoose && <button className={`${styles.secondaryButton} ${styles.characterSwitch}`} disabled={disabled} onClick={onChoose}>Сменить персонажа</button>}
    <p className={styles.characterNote}>Решение за кубиком.<br/>Следующий шаг — за вами.</p>
  </aside>;
}
