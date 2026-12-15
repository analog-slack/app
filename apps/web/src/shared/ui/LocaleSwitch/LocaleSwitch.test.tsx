import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { LocaleSwitch } from './LocaleSwitch';

it('возвращает следующую локаль', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(<LocaleSwitch label="Язык" value="ru" onChange={change} />);
  await user.click(screen.getByRole('button', { name: 'Язык' }));
  expect(change.mock.calls).toEqual([['en']]);
});
