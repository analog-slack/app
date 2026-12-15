import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { DeliveryStatus } from './DeliveryStatus';

it('озвучивает результат отправки', () => {
  render(<DeliveryStatus label="Не отправлено" variant="error" />);
  expect(screen.getByRole('status')).toHaveTextContent('Не отправлено');
});
