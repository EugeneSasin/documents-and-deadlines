import { useCallback, useEffect, useRef, useState } from 'react';

const motionQuery = '(prefers-reduced-motion: reduce)';
export const rollAnimationMs = 1_100;

export function useDiceRollAnimation(enabled: boolean) {
  const [rolling, setRolling] = useState(false);
  const timer = useRef<number | null>(null);
  const stop = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    setRolling(false);
  }, []);

  useEffect(() => { if (!enabled) stop(); }, [enabled, stop]);
  useEffect(() => {
    const media = window.matchMedia(motionQuery);
    const onMotion = () => { if (media.matches) stop(); };
    const onVisibility = () => { if (document.visibilityState === 'hidden') stop(); };
    media.addEventListener('change', onMotion);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      media.removeEventListener('change', onMotion);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [stop]);

  function start() {
    if (!enabled || timer.current !== null || window.matchMedia(motionQuery).matches) return;
    setRolling(true);
    timer.current = window.setTimeout(stop, rollAnimationMs);
  }

  return { rolling, start };
}
