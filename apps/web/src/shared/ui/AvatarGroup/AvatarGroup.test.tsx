import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { AvatarGroup } from './AvatarGroup';

it('показывает число скрытых участников', () => {
  render(
    <AvatarGroup
      label="Команда"
      items={[
        { name: 'Анна', id: 'a' },
        { name: 'Пётр', id: 'p' },
      ]}
      max={1}
    />,
  );
  expect(screen.getByRole('list')).toHaveTextContent('+1');
  expect(screen.queryByRole('img', { name: 'Пётр' })).toBeNull();
});
