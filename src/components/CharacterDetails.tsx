import type { Character } from '../domain/game';
import styles from '../app/App.module.css';

export function characterLabel(character: Character): string {
  return character.name ? `${character.name} — ${character.race}` : character.race;
}

export function CharacterDetails({ character, heading = 'h2' }: { character: Character; heading?: 'h2' | 'h3' }) {
  const Heading = heading;
  return <>
    <Heading>{character.name || character.race}</Heading>
    {character.name && <p className={styles.muted}>{character.race}</p>}
    <dl className={styles.attributes}>
      <div><dt>Воля</dt><dd>{character.will}</dd></div>
      <div><dt>Внимание</dt><dd>{character.attention}</dd></div>
    </dl>
  </>;
}
