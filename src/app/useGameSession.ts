import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { SessionState, SessionStore } from '../data/sessionRepository';
import { resolveCheck, type Character, type TaskPair } from '../domain/game';
import type { PreparedSession } from '../domain/session';

export interface GameDependencies {
  repository: SessionStore;
  rollD20(): number;
  now(): number;
  newId(): string;
}

type Operation = { kind: 'start' | 'cancel' | 'reconcile'; id?: string; message: string };

export function useGameSession(dependencies: GameDependencies) {
  const { repository, now: readTime } = dependencies;
  const [revision, setRevision] = useState(0);
  const [now, setNow] = useState(readTime);
  const [busy, setBusy] = useState(true);
  const [operationError, setOperationError] = useState<Operation | null>(null);
  const busyRef = useRef(false);
  const waitingForRead = useRef<number | null>(null);
  const pending = useRef<PreparedSession | null>(null);

  const observed = useLiveQuery(async () => {
    try { return { revision, state: await repository.readState(), error: null }; }
    catch { return { revision, state: null, error: 'Не удалось загрузить данные. Попробуйте ещё раз: сохранённая история не удалена.' }; }
  }, [repository, revision]);

  useEffect(() => {
    if (observed && waitingForRead.current === observed.revision) {
      waitingForRead.current = null;
      busyRef.current = false;
      setBusy(false);
    }
  }, [observed]);

  const execute = useCallback(async (operation: Operation, action: () => Promise<unknown>, onSuccess?: () => void) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setOperationError(null);
    try {
      await action();
      onSuccess?.();
      setNow(readTime());
      setRevision((value) => {
        waitingForRead.current = value + 1;
        return value + 1;
      });
    } catch {
      busyRef.current = false;
      setBusy(false);
      setOperationError(operation);
    }
  }, [readTime]);

  const synchronize = useCallback(() => execute({
    kind: 'reconcile', message: 'Не удалось сохранить завершение сессии. Повторите попытку; история сохранена.',
  }, () => repository.reconcileSession(readTime())), [execute, repository, readTime]);

  useEffect(() => {
    void synchronize();
    const interval = window.setInterval(() => setNow(readTime()), 1_000);
    // Updating the clock triggers expiry reconciliation below. Do not replace a
    // failed save/cancel operation with a background operation and lose Retry.
    const onVisibility = () => { setNow(readTime()); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => { window.clearInterval(interval); document.removeEventListener('visibilitychange', onVisibility); };
  }, [readTime, synchronize]);

  const state: SessionState | null = observed?.state ?? null;
  const active = state?.active;
  const pendingError = pending.current && !busy
    ? active && active.id !== pending.current.id
      ? 'Есть другая активная сессия. После её окончания или отмены повторите сохранение исходного броска.'
      : 'Не удалось сохранить бросок. Повторите сохранение: результат кубика останется прежним.'
    : null;
  const error = operationError?.message ?? observed?.error ?? pendingError;
  const canReconcile = !observed?.error && (!operationError || operationError.kind === 'start');
  useEffect(() => {
    if (active && now >= active.endsAt && !busy && canReconcile) void synchronize();
  }, [active, now, busy, canReconcile, synchronize]);

  const loading = !observed;
  const blocked = loading || busy || !!error || !!active || !!pending.current;

  function persistAttempt(retrying = false) {
    const attempt = pending.current;
    if (!attempt) return;
    let ownSessionSaved = false;
    void execute({ kind: 'start', message: 'Не удалось сохранить бросок. Таймер не запущен. Повтор сохранит тот же результат.' },
      async () => { ownSessionSaved = (await repository.startSession(attempt, readTime())).id === attempt.id; },
      () => { if (!retrying || ownSessionSaved) pending.current = null; });
  }

  function roll(task: TaskPair, character: Character) {
    if (blocked || busyRef.current) return;
    const die = dependencies.rollD20();
    pending.current = {
      id: dependencies.newId(), characterSnapshot: { ...character }, taskSnapshot: { ...task },
      check: resolveCheck(character, task, die),
    };
    persistAttempt();
  }

  function cancel() {
    if (!active || busyRef.current) return;
    void execute({ kind: 'cancel', id: active.id, message: 'Не удалось отменить сессию. Таймер остаётся активным. Повторите сохранение.' },
      () => repository.cancelSession(active.id, readTime()));
  }

  function retry() {
    if (busyRef.current) return;
    if (pending.current) persistAttempt(true);
    else if (operationError?.kind === 'cancel' && operationError.id) {
      const id = operationError.id;
      void execute(operationError, () => repository.cancelSession(id, readTime()));
    } else void synchronize();
  }

  return { state, loading, busy, error, blocked, now, roll, cancel, retry, hasPendingRoll: !!pending.current };
}
