import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ActiveSession } from './ActiveSession';
import { session } from '../test/fixtures';

it('clamps the displayed timer to zero without live announcements or cancellation after expiry', () => {
  render(<ActiveSession session={session()} now={700_000} busy={false} onCancel={() => {}} />);
  expect(screen.getByRole('timer')).toHaveTextContent('00:00');
  expect(screen.getByRole('timer')).toHaveAttribute('aria-live', 'off');
  expect(screen.getByRole('button', { name: 'Отменить сессию' })).toBeDisabled();
});
