import { getAuthProfileQueryKey, initApiTransport } from '@packages/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ROUTES } from '@/shared/config';
import { I18nProvider } from '@/shared/i18n';

import { AuthBoundary } from './auth-boundary';

afterEach(cleanup);

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({
  usePathname: () => '/profile',
  useRouter: () => router,
}));

function renderBoundary(
  boundary = (
    <AuthBoundary mode="protected">
      <h1>Приватный профиль</h1>
    </AuthBoundary>
  ),
) {
  router.replace.mockClear();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <I18nProvider initialLocale="ru">{boundary}</I18nProvider>
    </QueryClientProvider>,
  );
  return client;
}

function renderLanding(hasSessionCookie: boolean) {
  return renderBoundary(
    <AuthBoundary mode="landing" hasSessionCookie={hasSessionCookie}>
      <h1>Лендинг</h1>
    </AuthBoundary>,
  );
}

const user = { id: 'id', email: 'test@example.com', username: 'Tester', avatarUrl: null };

function denySession() {
  const config: InternalAxiosRequestConfig = { headers: new AxiosHeaders() };
  initApiTransport(() =>
    Promise.reject(
      new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
        config,
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        data: null,
      }),
    ),
  );
}

describe('AuthBoundary', () => {
  it('holds protected content behind a loading state until the session is verified', async () => {
    initApiTransport(() => new Promise(() => {}));
    const client = renderBoundary();
    expect(screen.getByRole('status')).toHaveTextContent('Проверяем сессию');
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    client.setQueryData(getAuthProfileQueryKey(), user);
    expect(await screen.findByRole('heading', { name: 'Приватный профиль' })).toBeInTheDocument();
  });

  it('keeps the destination when the session is unauthorized', async () => {
    denySession();
    renderBoundary();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login?returnTo=%2Fprofile'));
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  it('lets the user retry a network error', async () => {
    const request = vi.fn((): never => {
      throw new Error('Network disconnected');
    });
    initApiTransport(request);
    renderBoundary();
    const retry = await screen.findByRole('button', { name: 'Повторить' });
    expect(screen.getByRole('alert')).toHaveTextContent('Не удалось выполнить запрос');
    await userEvent.click(retry);
    await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
  });

  it('redirects a verified session from the landing page without showing the landing content', async () => {
    initApiTransport(() => new Promise(() => {}));
    const client = renderLanding(true);

    expect(screen.getByRole('status')).toHaveTextContent('Проверяем сессию');
    expect(screen.queryByRole('heading', { name: 'Лендинг' })).not.toBeInTheDocument();

    client.setQueryData(getAuthProfileQueryKey(), user);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith(ROUTES.PROFILE));
    expect(screen.queryByRole('heading', { name: 'Лендинг' })).not.toBeInTheDocument();
  });

  it('shows the landing page when the session is rejected', async () => {
    denySession();
    renderLanding(true);

    expect(await screen.findByRole('heading', { name: 'Лендинг' })).toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('shows the landing page without a request when there is no session cookie', async () => {
    const request = vi.fn(() => new Promise<never>(() => {}));
    initApiTransport(request);
    const client = renderLanding(false);

    expect(screen.getByRole('heading', { name: 'Лендинг' })).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();

    client.setQueryData(getAuthProfileQueryKey(), user);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith(ROUTES.PROFILE));
    expect(request).not.toHaveBeenCalled();
  });
});
