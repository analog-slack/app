import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Breadcrumbs } from './Breadcrumbs';

it('помечает текущую страницу', () => {
  render(<Breadcrumbs label="Путь" items={[]} current="Профиль" />);
  expect(screen.getByText('Профиль')).toHaveAttribute('aria-current', 'page');
});
