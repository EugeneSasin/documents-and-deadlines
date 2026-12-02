import { useEffect, useRef, useState } from 'react';
import { useGameSession, type GameDependencies } from './useGameSession';
import { character, taskPairs } from '../game/catalog';
import { CharacterCard } from '../components/CharacterCard';
import { TaskPicker } from '../components/TaskPicker';
import { ActiveSession } from '../components/ActiveSession';
import { HistoryList } from '../components/HistoryList';
import { statusNames } from '../components/presentation';
import styles from './App.module.css';

export function App({ dependencies }: { dependencies: GameDependencies }) {
  const [view, setView] = useState<'game' | 'history'>('game');
  const [selectedId, setSelectedId] = useState(taskPairs[0]!.id);
  const game = useGameSession(dependencies);
  const selected = taskPairs.find((task) => task.id === selectedId)!;
  const active = game.state?.active;
  const latest = game.state?.history[0];
  const activeRef = useRef<HTMLElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const feedbackRequested = useRef(false);

  function requestFeedback(action: () => void) {
    feedbackRequested.current = true;
    action();
  }

  useEffect(() => {
    // Background updates and another tab's rolls must not steal focus.
    if (!feedbackRequested.current || game.busy) return;
    const target = game.error ? errorRef.current : activeRef.current;
    target?.focus();
    feedbackRequested.current = false;
  }, [game.busy, game.error, active?.id, view]);

  return <div className={styles.page}>
    <header className={styles.header}>
      <a className={styles.brand} href="./">D<span>&amp;</span>D <span className={styles.brandTitle}>Documents &amp; Deadlines</span></a>
      <nav className={styles.nav} aria-label="Разделы приложения">
        <button aria-pressed={view === 'game'} onClick={() => setView('game')}>Игра</button>
        <button aria-pressed={view === 'history'} onClick={() => setView('history')}>История</button>
      </nav>
    </header>
    <main className={styles.layout}>
      <CharacterCard character={character}/>
      <div className={styles.content}>
        <p className={styles.eyebrow}>Documents &amp; Deadlines</p>
        <h1>{view === 'game' ? 'Один бросок. Один следующий шаг.' : 'История сессий'}</h1>
        <p className={styles.intro}>{view === 'game' ? 'Работа или немного прокрастинации? Выберите задание и доверьте решение кубику.' : 'Ваши решения, броски и время. Каждый исход — часть истории.'}</p>
        {game.error && <div ref={errorRef} tabIndex={-1} className={styles.error} role="alert"><p>{game.error}</p><button className={styles.secondaryButton} disabled={game.busy} onClick={() => requestFeedback(game.retry)}>Повторить</button></div>}
        {game.loading && <p role="status">Загружаем локальные данные…</p>}
        {view === 'game' ? <>
          {active && <ActiveSession ref={activeRef} session={active} now={game.now} busy={game.busy} onCancel={game.cancel}/>}
          {!active && latest && <p className={styles.lastSession} role="status">Последняя сессия: {statusNames[latest.status].toLowerCase()}. Можно выбрать следующий шаг.</p>}
          <div className={styles.sectionHeading}><h2>Выберите задание</h2><span className={styles.muted}>{taskPairs.length} заданий</span></div>
          <TaskPicker tasks={taskPairs} selectedId={selectedId} onSelect={setSelectedId} disabled={game.blocked}/>
          <div className={styles.rollArea}>
            <button className={styles.primaryButton} onClick={() => requestFeedback(() => game.roll(selected))} disabled={game.blocked}><span aria-hidden="true" className={styles.dieIcon}>20</span>Бросить d20</button>
            <p className={styles.muted}>{active ? 'Следующий бросок — после окончания или отмены сессии.' : game.busy ? 'Сохраняем состояние…' : 'Характеристика + d20 должны быть строго больше сложности.'}</p>
          </div>
        </> : game.state ? <HistoryList history={game.state.history} onChooseTask={() => setView('game')}/> : !game.loading && <p>История пока недоступна. Повторите загрузку данных.</p>}
      </div>
    </main>
    <footer className={styles.footer}><p>Данные хранятся только в этом браузере. На других устройствах будет отдельная история.</p><a href="https://github.com/EugeneSasin/documents-and-deadlines">Проект на GitHub</a></footer>
  </div>;
}
