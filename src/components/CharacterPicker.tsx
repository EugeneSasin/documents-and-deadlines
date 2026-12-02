import type { Character } from '../domain/game';
import { CharacterDetails, characterLabel } from './CharacterDetails';
import { CharacterPortrait } from './CharacterPortrait';
import styles from '../app/App.module.css';

interface Props {
  characters: readonly Readonly<Character & { id: string }>[];
  selectedId: string | undefined;
  onSelect(id: string): void;
  disabled: boolean;
}

export function CharacterPicker({ characters, selectedId, onSelect, disabled }: Props) {
  return <fieldset className={styles.taskPicker} disabled={disabled}>
    <legend className={styles.srOnly}>Выберите персонажа</legend>
    <div className={styles.taskGrid}>{characters.map((character) => <article key={character.id} aria-label={characterLabel(character)} className={`${styles.task} ${styles.characterOption} ${selectedId === character.id ? styles.selected : ''}`}>
      <CharacterPortrait character={character}/>
      <CharacterDetails character={character} heading="h3"/>
      <div className={styles.taskChoice}>
        <button className={styles.secondaryButton} aria-label={`Выбрать персонажа: ${characterLabel(character)}`} onClick={() => onSelect(character.id)}>Выбрать персонажа</button>
        {selectedId === character.id && <span className={styles.muted}>Выбрано</span>}
      </div>
    </article>)}</div>
  </fieldset>;
}
