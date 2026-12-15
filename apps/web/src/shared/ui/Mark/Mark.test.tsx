import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Mark } from './Mark';

it('скрывает декоративную графику от скринридера', () => {
  const { container } = render(<Mark />);
  expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
});
