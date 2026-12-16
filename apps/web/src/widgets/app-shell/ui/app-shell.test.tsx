import { initApiTransport } from '@packages/api';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axios from 'axios';
import { beforeEach, expect, it, vi } from 'vitest';

import { ROUTES } from '@/shared/config';

import { AppShell } from './app-shell';
import { ShellFixture } from './shell-fixture';

const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
const useParams = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => router, useParams }));

beforeEach(() => {
  useParams.mockReturnValue({});
  router.replace.mockReset();
});

function shell() {
  return (
    <ShellFixture>
      <AppShell>Страница</AppShell>
    </ShellFixture>
  );
}

it('открывает проекты отдельно и связывает каждый чат со своим проектом', async () => {
  const user = userEvent.setup();
  render(shell());
  const mobile = screen.getByText('Mobile');
  expect(mobile.closest('details')).not.toHaveAttribute('open');
  await user.click(mobile);
  expect(mobile.closest('details')).toHaveAttribute('open');
  const links = screen.getAllByRole('link', { name: 'общий' });
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    ROUTES.CHAT('design', 'web', 'general'),
    ROUTES.CHAT('design', 'mobile', 'general'),
  ]);
  const taskLinks = screen.getAllByRole('link', { name: 'Задачи' });
  expect(taskLinks.map((link) => link.getAttribute('href'))).toEqual([
    ROUTES.PROJECT_TASKS('design', 'web'),
    ROUTES.PROJECT_TASKS('design', 'mobile'),
  ]);
});

it('ставит «Задачи» первым пунктом проекта и открывает доску', () => {
  useParams.mockReturnValue({ id: 'design', projectId: 'web' });
  render(shell());
  const details = screen.getByText('Web').closest('details');
  expect(details).not.toBeNull();
  if (!details) throw new Error('project details not found');
  const links = within(details).getAllByRole('link');
  expect(links[0]).toHaveAccessibleName('Задачи');
  expect(links[0]).toHaveAttribute('href', ROUTES.PROJECT_TASKS('design', 'web'));
  expect(links[0]).toHaveAttribute('aria-current', 'page');
});

it('отмечает открытый чат и показывает ссылки на пространства и управление', async () => {
  const user = userEvent.setup();
  useParams.mockReturnValue({ id: 'design', projectId: 'mobile', chatId: 'team' });
  const view = render(shell());
  expect(screen.getByRole('link', { current: 'page' })).toHaveAttribute(
    'href',
    ROUTES.CHAT('design', 'mobile', 'team'),
  );
  expect(screen.getByText('Mobile').closest('details')).toHaveAttribute('open');
  await user.click(screen.getByRole('button', { name: /Design Studio/ }));
  expect(await screen.findByRole('menuitem', { name: 'Team' })).toHaveAttribute(
    'href',
    ROUTES.WORKSPACE('team'),
  );
  expect(screen.getByRole('menuitem', { name: 'Информация о пространстве' })).toHaveAttribute(
    'href',
    ROUTES.WORKSPACE('design'),
  );
  expect(screen.getByRole('menuitem', { name: 'Все пространства' })).toHaveAttribute(
    'href',
    ROUTES.WORKSPACES,
  );
  await user.keyboard('{Escape}');
  useParams.mockReturnValue({ id: 'team' });
  view.rerender(shell());
  expect(screen.getByText('В пространстве пока нет проектов')).toBeVisible();
  useParams.mockReturnValue({});
  view.rerender(shell());
  expect(screen.getByRole('button', { name: /Team/ })).toBeVisible();
});

it('открывает мобильную панель и возвращает фокус после Escape', async () => {
  const user = userEvent.setup();
  render(shell());
  const trigger = screen.getByRole('button', { name: 'Навигация по проектам' });
  await user.click(trigger);
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText('Web')).toBeVisible();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(trigger).toHaveFocus());
});

it('показывает карточку и пункт профиля, обрабатывает ошибку и повтор выхода', async () => {
  const user = userEvent.setup();
  render(shell());
  await user.click(screen.getByRole('button', { name: 'Меню профиля' }));
  expect(await screen.findByRole('menuitem', { name: /anna@example.test/ })).toHaveAttribute(
    'href',
    ROUTES.PROFILE,
  );
  expect(screen.getByRole('menuitem', { name: 'Профиль' })).toHaveAttribute('href', ROUTES.PROFILE);
  await user.click(screen.getByRole('menuitem', { name: 'Выйти' }));
  expect(await screen.findByRole('alert')).toBeVisible();
  expect(router.replace).not.toHaveBeenCalled();
  const mock = axios.create({
    adapter: async (config) => ({ config, data: null, status: 204, statusText: '', headers: {} }),
  });
  initApiTransport(async (config) => (await mock.request(config)).data);
  await user.click(screen.getByRole('menuitem', { name: 'Выйти' }));
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith(ROUTES.LOGIN));
});

it('при пустом списке ведёт к созданию пространства', () => {
  render(
    <ShellFixture state="empty">
      <AppShell>Страница</AppShell>
    </ShellFixture>,
  );
  expect(screen.getByRole('link', { name: 'Рабочие пространства' })).toHaveAttribute(
    'href',
    ROUTES.WORKSPACES,
  );
  expect(screen.queryByText('Web')).toBeNull();
});

it('показывает загрузку, ошибку и повторный запрос', async () => {
  const user = userEvent.setup();
  render(
    <ShellFixture state="error">
      <AppShell>Страница</AppShell>
    </ShellFixture>,
  );
  expect(screen.getByRole('status')).toBeVisible();
  await screen.findByRole('alert');
  const retry = vi.fn(() => Promise.reject(new Error('offline')));
  initApiTransport(retry);
  await user.click(screen.getByRole('button', { name: 'Повторить' }));
  await waitFor(() => expect(retry).toHaveBeenCalledTimes(1));
});
