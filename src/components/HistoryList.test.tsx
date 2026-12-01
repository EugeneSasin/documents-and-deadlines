import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { HistoryList } from './HistoryList';
import { session, prepare } from '../test/fixtures';

it('renders all three statuses and the original check fields', () => {
  render(<HistoryList history={[
    session(),
    session({ ...prepare(10, 'cancelled'), status: 'cancelled', endedAt: 2_000 }),
    session({ id: 'completed', status: 'completed', endedAt: 601_000 }),
  ]} onChooseTask={() => {}} />);
  expect(screen.getByText('Идёт')).toBeVisible();
  expect(screen.getByText('Отменена')).toBeVisible();
  expect(screen.getByText('Завершена')).toBeVisible();
  expect(screen.getByText(/10 \+ 10 = 20/)).toBeVisible();
  expect(screen.getByText('Посмотреть короткое видео')).toBeVisible();
  expect(screen.getByText(/3 мин/)).toBeVisible();
});
