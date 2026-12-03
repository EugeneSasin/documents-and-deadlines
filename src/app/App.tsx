import { useEffect, useRef, useState } from 'react';
import { useGameSession, type GameDependencies } from './useGameSession';
import { characters, getCharacterPresetId, taskPairs } from '../game/catalog';
import { CharacterCard } from '../components/CharacterCard';
import { CharacterPicker } from '../components/CharacterPicker';
import { TaskPicker } from '../components/TaskPicker';
import { TaskDetails } from '../components/TaskDetails';
import { ActiveSession } from '../components/ActiveSession';
import { HistoryList } from '../components/HistoryList';
import { statusNames } from '../components/presentation';
import styles from './App.module.css';
import { usePageNavigation } from './usePageNavigation';
import { readSelectedTaskId, rememberSelectedTask, readSelectedCharacterId, rememberSelectedCharacter } from './selectionPreference';
import { useDiceRollAnimation } from './useDiceRollAnimation';
import { DrawnDie } from '../components/DrawnDie';

export function App({ dependencies }: { dependencies: GameDependencies }) {
  const { view, navigate } = usePageNavigation();
  const [selectedId, setSelectedId] = useState(readSelectedTaskId);
  const [selectedCharacterId, setSelectedCharacterId] = useState(readSelectedCharacterId);
  const game = useGameSession(dependencies);
  const dice = useDiceRollAnimation(view === 'game' && !game.error);
  const rolling = dice.rolling && view === 'game' && !game.error;
  const blocked = game.blocked || rolling;
  const selected = taskPairs.find((task) => task.id === selectedId)!;
  const active = game.state?.active;
  const revealedActive = rolling ? undefined : active;
  const latest = game.state?.history[0];
  const activeRef = useRef<HTMLElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const feedbackRequested = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousView = useRef(view);
  const displayedTask = active?.taskSnapshot ?? selected;
  const selectedCharacter = characters.find((item) => item.id === selectedCharacterId)!;
  const displayedCharacter = active?.characterSnapshot ?? selectedCharacter;
  const pageTitles = { game: 'Один бросок. Один следующий шаг.', tasks: 'Выберите задание', characters: 'Выберите персонажа', history: 'История сессий' };
  const pageIntros = {
    game: 'Работа или немного прокрастинации? Доверьте решение кубику.',
    tasks: 'Выберите рабочую задачу. Оба исхода и их длительности известны заранее.',
    characters: 'Воля помогает взяться за неприятное дело, внимание — выполнить дело, требующее сосредоточенности.',
    history: 'Ваши решения, броски и время. Каждый исход — часть истории.',
  };

  function chooseCharacter(id: string) {
    if (blocked) return;
    setSelectedCharacterId(id);
    rememberSelectedCharacter(id);
    navigate('game');
  }

  function chooseTask(id: string) {
    if (blocked) return;
    setSelectedId(id);
    rememberSelectedTask(id);
    navigate('game');
  }

  useEffect(() => {
    if (previousView.current !== view) headingRef.current?.focus();
    previousView.current = view;
  }, [view]);

  function requestFeedback(action: () => void) {
    feedbackRequested.current = true;
    action();
  }

  function rollWithAnimation() {
    if (blocked) return;
    dice.start();
    requestFeedback(() => game.roll(selected, selectedCharacter));
  }

  function retryWithFeedback() {
    if (game.hasPendingRoll) navigate('game');
    requestFeedback(game.retry);
  }

  useEffect(() => {
    // Background updates and another tab's rolls must not steal focus.
    if (!feedbackRequested.current || game.busy || rolling) return;
    const target = game.error ? errorRef.current : activeRef.current;
    target?.focus();
    feedbackRequested.current = false;
  }, [game.busy, game.error, active?.id, view, rolling]);

  return <div className={styles.page}>
    <header className={styles.header}>
      <a className={styles.brand} href="#/">D<span>&amp;</span>D <span className={styles.brandTitle}>Documents &amp; Deadlines</span></a>
      <nav className={styles.nav} aria-label="Разделы приложения">
        <button aria-pressed={view === 'game'} onClick={() => navigate('game')}>Игра</button>
        <button aria-pressed={view === 'history'} onClick={() => navigate('history')}>История</button>
      </nav>
    </header>
    <main className={styles.layout}>
      <CharacterCard character={displayedCharacter} pose={revealedActive?.check.outcome ?? 'idle'} disabled={blocked} onChoose={view === 'characters' ? undefined : () => navigate('characters')}/>
      <div className={styles.content}>
        <p className={styles.eyebrow}>Documents &amp; Deadlines</p>
        <h1 ref={headingRef} tabIndex={-1}>{pageTitles[view]}</h1>
        <p className={styles.intro}>{pageIntros[view]}</p>
        {game.error && <div ref={errorRef} tabIndex={-1} className={styles.error} role="alert"><p>{game.error}</p><button className={styles.secondaryButton} disabled={game.busy} onClick={retryWithFeedback}>Повторить</button></div>}
        {game.loading && <p role="status">Загружаем локальные данные…</p>}
        {view === 'game' ? <>
          {revealedActive && <ActiveSession ref={activeRef} session={revealedActive} now={game.now} busy={game.busy} onCancel={game.cancel}/>}
          {!active && latest && <p className={styles.lastSession} role="status">Последняя сессия: {statusNames[latest.status].toLowerCase()}. Можно выбрать следующий шаг.</p>}
          <div className={styles.sectionHeading}><h2>Выбранное задание</h2></div>
          <section aria-label="Выбранное задание" className={`${styles.task} ${styles.selected}`}><TaskDetails task={displayedTask}/></section>
          <div className={styles.taskChoice}><button className={styles.secondaryButton} disabled={blocked} onClick={() => navigate('tasks')}>Выбрать другое задание</button></div>
          <div className={styles.rollArea}>
            {!revealedActive && <DrawnDie rolling={rolling}/>}
            <div className={styles.rollControls}>
              <button className={styles.primaryButton} onClick={rollWithAnimation} disabled={blocked}>Бросить d20</button>
              {rolling ? <p className={styles.muted} role="status">Кубик катится…</p> : <p className={styles.muted}>{active ? 'Следующий бросок — после окончания или отмены сессии.' : game.busy ? 'Сохраняем состояние…' : 'Характеристика + d20 должны быть строго больше сложности.'}</p>}
            </div>
          </div>
        </> : view === 'tasks' ? <>
          <div className={styles.sectionHeading}><h2>Каталог заданий</h2><span className={styles.muted}>{taskPairs.length} заданий</span></div>
          {active && <p className={styles.muted}>Сменить задание можно после окончания или отмены текущей сессии.</p>}
          <TaskPicker tasks={taskPairs} selectedId={displayedTask.id} onSelect={chooseTask} disabled={blocked}/>
          <div className={styles.taskChoice}><button className={styles.secondaryButton} onClick={() => navigate('game')}>Вернуться к игре</button></div>
        </> : view === 'characters' ? <>
          <div className={styles.sectionHeading}><h2>Персонажи</h2><span className={styles.muted}>{characters.length} персонажа</span></div>
          {active && <p className={styles.muted}>Сменить персонажа можно после окончания или отмены текущей сессии.</p>}
          <CharacterPicker characters={characters} selectedId={getCharacterPresetId(displayedCharacter)} onSelect={chooseCharacter} disabled={blocked}/>
          <div className={styles.taskChoice}><button className={styles.secondaryButton} onClick={() => navigate('game')}>Вернуться к игре</button></div>
        </> : game.state ? <HistoryList history={game.state.history} onChooseTask={() => navigate('tasks')}/> : !game.loading && <p>История пока недоступна. Повторите загрузку данных.</p>}
      </div>
    </main>
    <footer className={styles.footer}><p>Данные хранятся только в этом браузере. На других устройствах будет отдельная история.</p><a href="https://github.com/EugeneSasin/documents-and-deadlines">Проект на GitHub</a></footer>
  </div>;
}
