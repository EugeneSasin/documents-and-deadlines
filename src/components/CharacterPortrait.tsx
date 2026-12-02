import type { Character } from '../domain/game';
import { getCharacterPresetId } from '../game/catalog';
import idleArtwork from '../assets/characters/office-fantasy-sheet.png';
import workArtwork from '../assets/characters/poses/office-fantasy-work-sheet.png';
import procrastinationArtwork from '../assets/characters/poses/office-fantasy-procrastination-sheet.png';
import styles from '../app/App.module.css';

export type CharacterPose = 'idle' | 'work' | 'procrastination';
const artwork: Record<CharacterPose, string> = {
  idle: idleArtwork,
  work: workArtwork,
  procrastination: procrastinationArtwork,
};

// Positions in the approved, unchanged 2 × 2 character sheet.
const frames: Record<string, { left: string; top: string }> = {
  'office-guardian': { left: '0%', top: '0%' },
  'elf-designer': { left: '-100%', top: '0%' },
  'gnome-eytyshnik': { left: '0%', top: '-100%' },
  'po-jelly-cube': { left: '-100%', top: '-100%' },
};

export function CharacterPortrait({ character, pose = 'idle' }: { character: Character; pose?: CharacterPose }) {
  const id = getCharacterPresetId(character);
  const frame = id ? frames[id] : undefined;
  if (!frame) return null;

  return <div className={styles.portraitFrame}>
    <img className={styles.portraitImage} src={artwork[pose]} alt="" width={1199} height={1312} style={frame}/>
  </div>;
}
