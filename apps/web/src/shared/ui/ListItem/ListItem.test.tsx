import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ListItem } from './ListItem';

it('отображает описание', () => {
  render(
    <ul>
      <ListItem title="Анна" description="Дизайнер" />
    </ul>,
  );
  expect(screen.getByRole('listitem')).toHaveTextContent('Дизайнер');
});
