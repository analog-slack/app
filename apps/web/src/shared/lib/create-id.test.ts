import { afterEach, expect, it, vi } from 'vitest';

import { createId } from './create-id';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('uses crypto.randomUUID when it is available', () => {
  vi.stubGlobal('crypto', {
    randomUUID: () => '11111111-1111-4111-8111-111111111111',
  });

  expect(createId()).toBe('11111111-1111-4111-8111-111111111111');
});

it('builds a UUID when randomUUID is unavailable', () => {
  vi.stubGlobal('crypto', {
    getRandomValues: (bytes: Uint8Array) => {
      bytes.fill(0);
      return bytes;
    },
  });

  expect(createId()).toBe('00000000-0000-4000-8000-000000000000');
});

it('still returns an id when crypto is unavailable', () => {
  vi.stubGlobal('crypto', undefined);

  expect(createId()).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
});
