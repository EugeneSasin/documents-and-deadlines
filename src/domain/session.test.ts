import { describe, expect, it } from 'vitest';
import { canCancelSession, getRemainingMs, resolveSessionStatus } from './session';
import { session } from '../test/fixtures';

describe('session time and transitions', () => {
  it('uses the deadline and clamps elapsed time to zero', () => {
    expect(getRemainingMs(601_000, 121_000)).toBe(480_000);
    expect(getRemainingMs(601_000, 601_000)).toBe(0);
    expect(getRemainingMs(601_000, 700_000)).toBe(0);
  });

  it('permits cancellation before but not at the deadline', () => {
    expect(canCancelSession(session(), 600_999)).toBe(true);
    expect(canCancelSession(session(), 601_000)).toBe(false);
    expect(resolveSessionStatus(session(), 'cancel', 600_999)).toBe('cancelled');
    expect(resolveSessionStatus(session(), 'cancel', 601_000)).toBe('completed');
  });

  it('does not complete early and completes at the deadline', () => {
    expect(resolveSessionStatus(session(), 'reconcile', 600_999)).toBe('active');
    expect(resolveSessionStatus(session(), 'reconcile', 601_000)).toBe('completed');
  });

  it.each(['completed', 'cancelled'] as const)('keeps %s terminal across repeated actions', (status) => {
    const saved = session({ status, endedAt: 4_000 });
    expect(canCancelSession(saved, 5_000)).toBe(false);
    expect(resolveSessionStatus(saved, 'cancel', 5_000)).toBe(status);
    expect(resolveSessionStatus(saved, 'reconcile', 700_000)).toBe(status);
  });
});
