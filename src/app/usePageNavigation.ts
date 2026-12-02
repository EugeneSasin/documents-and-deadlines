import { useEffect, useState } from 'react';

export type PageView = 'game' | 'tasks' | 'characters' | 'history';

function readPage(): PageView {
  if (window.location.hash === '#/tasks') return 'tasks';
  if (window.location.hash === '#/characters') return 'characters';
  if (window.location.hash === '#/history') return 'history';
  return 'game';
}

export function usePageNavigation() {
  const [view, setView] = useState<PageView>(readPage);
  useEffect(() => {
    const onHashChange = () => setView(readPage());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  function navigate(next: PageView) {
    const hash = next === 'game' ? '#/' : `#/${next}`;
    if (window.location.hash !== hash) window.location.hash = hash;
    setView(next);
  }

  return { view, navigate };
}
