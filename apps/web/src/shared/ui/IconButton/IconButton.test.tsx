import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Plus } from 'lucide-react';
import { IconButton } from './IconButton';

it('предоставляет доступное имя', () => {
  render(<IconButton label="Добавить" icon={Plus} />);
  expect(screen.getByRole('button', { name: 'Добавить' })).toBeEnabled();
});
