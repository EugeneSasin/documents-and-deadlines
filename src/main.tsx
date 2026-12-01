import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { GameDatabase } from './data/db';
import { SessionRepository } from './data/sessionRepository';

const dependencies = {
  repository: new SessionRepository(new GameDatabase()),
  now: Date.now,
  rollD20: () => Math.floor(Math.random() * 20) + 1,
  newId: () => crypto.randomUUID(),
};

createRoot(document.getElementById('root')!).render(<App dependencies={dependencies} />);
