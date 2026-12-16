import { afterEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Reveal } from './Reveal';

afterEach(() => vi.unstubAllGlobals());
it('сохраняет содержимое в DOM до анимации', () => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  render(<Reveal>Taskroom</Reveal>);
  expect(screen.getByText('Taskroom')).toBeInTheDocument();
});
