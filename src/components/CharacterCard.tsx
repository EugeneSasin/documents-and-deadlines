import type { Character } from '../domain/game';
import styles from '../app/App.module.css';
import { CharacterDetails } from './CharacterDetails';
import { CharacterPortrait, type CharacterPose } from './CharacterPortrait';

export function CharacterCard({ character, pose, onChoose, disabled }: { character: Character; pose?: CharacterPose; onChoose?: () => void; disabled: boolean }) {
  return <aside className={styles.character} aria-label="Персонаж">
    <CharacterPortrait character={character} pose={pose}/>
    <p className={styles.eyebrow}>Ваш персонаж</p>
    <CharacterDetails character={character}/>
    {onChoose && <button className={`${styles.secondaryButton} ${styles.characterSwitch}`} disabled={disabled} onClick={onChoose}>Сменить персонажа</button>}
    <p className={styles.characterNote}>Решение за кубиком.<br/>Следующий шаг — за вами.</p>
  </aside>;
}
