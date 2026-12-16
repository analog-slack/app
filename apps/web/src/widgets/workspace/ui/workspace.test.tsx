import {
  getAuthProfileQueryKey,
  type WorkspaceInvitationDto,
  type WorkspaceProjectDto,
  type WorkspaceMemberDto,
  type WorkspaceSummaryDto,
} from '@packages/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ROUTES } from '@/shared/config';
import { I18nProvider } from '@/shared/i18n';

import { WorkspaceDetails } from './workspace-details';
import { installWorkspaceTransport } from './workspace-fixture-transport';
import { WorkspaceInvitationPage } from './workspace-invitation-page';
import { WorkspaceList } from './workspace-list';

const router = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const actor = { id: 'ada', username: 'Ada', email: 'ada@example.test', avatarUrl: null };
const workspace: WorkspaceSummaryDto = {
  id: '20b523a9-3291-4358-98d8-7ee64b0e9a03',
  ownerId: actor.id,
  name: 'Analog Studio',
  slug: 'analog-studio',
  role: 'owner',
  memberCount: 3,
  projectCount: 0,
  createdAt: '2026-11-01T12:00:00.000Z',
};
const path = '/workspaces/' + workspace.id;
const members: WorkspaceMemberDto[] = [
  { userId: actor.id, username: actor.username, role: 'owner', avatarUrl: null, joinedAt: null },
  { userId: 'sam', username: 'Sam Lee', role: 'admin', avatarUrl: null, joinedAt: null },
  { userId: 'mira', username: 'Mira', role: 'member', avatarUrl: null, joinedAt: null },
];

let client: QueryClient;

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(getAuthProfileQueryKey(), actor);
  router.replace.mockReset();
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute('open');
    };
  }
});

afterEach(() => {
  cleanup();
  client.clear();
  window.history.replaceState(null, '', '/');
  sessionStorage.clear();
});

function renderWorkspace(children: ReactNode) {
  return render(
    <QueryClientProvider client={client}>
      <I18nProvider initialLocale="ru">{children}</I18nProvider>
    </QueryClientProvider>,
  );
}

describe('workspaces', () => {
  it('retries loading then creates and filters a workspace using server data', async () => {
    const user = userEvent.setup();
    let offline = true;
    let items: WorkspaceSummaryDto[] = [];
    installWorkspaceTransport(({ method, url, data }) => {
      if (offline) return { status: 503 };
      if (url === '/workspaces' && method === 'get') return { data: items };
      if (url === '/workspaces' && method === 'post') {
        expect(JSON.parse(data)).toEqual({ name: 'Analog Studio', slug: 'analog-studio' });
        items = [workspace];
        return { status: 201, data: workspace };
      }
      return { status: 404 };
    });

    renderWorkspace(<WorkspaceList />);
    expect(screen.getByRole('status')).toHaveTextContent('Загружаем рабочие пространства');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не удалось загрузить данные рабочего пространства',
    );
    offline = false;
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    await user.click(await screen.findByRole('button', { name: 'Создать первый workspace' }));
    const form = within(screen.getByRole('dialog'));
    await user.click(form.getByRole('button', { name: 'Сохранить' }));
    expect(await form.findByText('Введите название длиной до 150 символов')).toBeInTheDocument();
    await user.type(form.getByRole('textbox', { name: 'Название' }), workspace.name);
    await user.type(form.getByRole('textbox', { name: 'Slug' }), workspace.slug);
    await user.click(form.getByRole('button', { name: 'Сохранить' }));

    expect(await screen.findByRole('link', { name: 'Открыть' })).toHaveAttribute(
      'href',
      ROUTES.WORKSPACE(workspace.id),
    );
    await user.selectOptions(screen.getByRole('combobox', { name: 'Участие' }), 'joined');
    expect(screen.getByText('По вашему запросу ничего не найдено')).toBeInTheDocument();
  });

  it('only lets an admin remove ordinary members', async () => {
    installWorkspaceTransport(({ url }) => {
      if (url === path) return { data: { ...workspace, role: 'admin' } };
      if (url === path + '/members') return { data: members };
      return { data: [] };
    });

    renderWorkspace(<WorkspaceDetails id={workspace.id} />);
    const member = await screen.findByText('Mira');
    expect(screen.queryByRole('button', { name: 'Изменить роль' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Передать владение' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Удалить из workspace' })).toBeInTheDocument();
    expect(
      within(member.closest('li')!).getByRole('button', { name: 'Удалить из workspace' }),
    ).toBeInTheDocument();
  });

  it('updates role-sensitive controls after ownership is transferred', async () => {
    const user = userEvent.setup();
    let transferred = false;
    installWorkspaceTransport(({ url, data }) => {
      if (url === path) return { data: { ...workspace, role: transferred ? 'admin' : 'owner' } };
      if (url === path + '/members')
        return {
          data: transferred
            ? [{ ...members[0], role: 'admin' }, { ...members[1], role: 'owner' }, members[2]]
            : members,
        };
      if (url === path + '/ownership/transfer') {
        expect(JSON.parse(data)).toEqual({ userId: 'sam' });
        transferred = true;
        return { data: { ...workspace, ownerId: 'sam', role: 'admin' } };
      }
      return { data: [] };
    });

    renderWorkspace(<WorkspaceDetails id={workspace.id} />);
    const target = await screen.findByText('Sam Lee');
    await user.click(
      within(target.closest('li')!).getByRole('button', { name: 'Передать владение' }),
    );
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Передать владение' }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Передать владение' })).not.toBeInTheDocument(),
    );
    expect(within(target.closest('li')!).getByText('Владелец')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Удалить workspace' })).not.toBeInTheDocument();
  });

  it('shows the token once and lists and revokes the saved invitation', async () => {
    const user = userEvent.setup();
    const token = 'x'.repeat(43);
    let invitation: WorkspaceInvitationDto | undefined;
    installWorkspaceTransport(({ url, method, data }) => {
      if (url === path) return { data: workspace };
      if (url === path + '/invitations' && method === 'post') {
        expect(JSON.parse(data)).toEqual({ expiresInDays: 7 });
        invitation = {
          id: 'invitation-id',
          workspaceId: workspace.id,
          invitedBy: actor.id,
          createdAt: '2026-12-01T00:00:00.000Z',
          expiresAt: '2026-12-08T00:00:00.000Z',
          revokedAt: null,
          status: 'active',
        };
        return { data: { ...invitation, token } };
      }
      if (url === path + '/invitations/invitation-id' && method === 'delete' && invitation) {
        invitation = { ...invitation, status: 'revoked' };
        return { status: 204 };
      }
      if (url === path + '/invitations') return { data: invitation ? [invitation] : [] };
      return { data: [] };
    });

    renderWorkspace(<WorkspaceDetails id={workspace.id} />);
    await user.click(await screen.findByRole('button', { name: 'Создать ссылку' }));
    const form = within(screen.getByRole('dialog'));
    const expiration = form.getByRole('combobox', { name: 'Срок действия' });
    expect(expiration).toHaveValue('unlimited');
    expect(form.getByRole('option', { name: '7 дней' })).toBeInTheDocument();
    expect(form.getByRole('option', { name: '30 дней' })).toBeInTheDocument();
    await user.selectOptions(expiration, 'custom');
    await user.type(form.getByRole('spinbutton', { name: 'Количество дней' }), '7');
    await user.click(form.getByRole('button', { name: 'Создать ссылку' }));
    expect(await form.findByRole('textbox', { name: 'Ссылка-приглашение' })).toHaveValue(
      window.location.origin + ROUTES.WORKSPACE_JOIN + '#' + token,
    );
    await user.click(form.getByRole('button', { name: 'Закрыть' }));
    expect(screen.queryByDisplayValue(token, { exact: false })).not.toBeInTheDocument();

    await user.click(await screen.findByRole('button', { name: 'Отозвать ссылку' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Отозвать ссылку' }),
    );
    expect(await screen.findByText('Отозвана')).toBeInTheDocument();
  });

  it('redirects an existing member as soon as the invitation is previewed', async () => {
    const token = 'm'.repeat(43);
    window.history.replaceState(null, '', ROUTES.WORKSPACE_JOIN + '#' + token);
    const requests: Array<string | undefined> = [];
    installWorkspaceTransport(({ url, data }) => {
      requests.push(url);
      if (url !== '/workspaces/invitations/preview') return { status: 404 };
      expect(JSON.parse(data)).toEqual({ token });
      return {
        data: { status: 'alreadyMember', workspaceId: workspace.id, workspaceName: workspace.name },
      };
    });

    renderWorkspace(<WorkspaceInvitationPage />);

    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledExactlyOnceWith(ROUTES.WORKSPACE(workspace.id)),
    );
    expect(screen.queryByRole('link', { name: 'Открыть' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Вступить' })).not.toBeInTheDocument();
    expect(requests).toEqual(['/workspaces/invitations/preview']);
  });

  it.each([
    { session: 'guest', signedIn: false },
    { session: 'signed-in nonmember', signedIn: true },
  ])('explains that a known link has expired for a $session', async ({ signedIn }) => {
    const token = 'e'.repeat(43);
    window.history.replaceState(null, '', ROUTES.WORKSPACE_JOIN + '#' + token);
    if (!signedIn) client.removeQueries({ queryKey: getAuthProfileQueryKey() });
    const requests: Array<string | undefined> = [];
    installWorkspaceTransport(({ url, data }) => {
      if (url === getAuthProfileQueryKey()[0]) return { status: 401 };
      requests.push(url);
      if (url !== '/workspaces/invitations/preview') return { status: 404 };
      expect(JSON.parse(data)).toEqual({ token });
      return { data: { status: 'expired' } };
    });

    renderWorkspace(<WorkspaceInvitationPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Срок действия ссылки-приглашения истёк.',
    );
    expect(screen.queryByRole('button', { name: 'Вступить' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Войти' })).not.toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();
    expect(requests).toEqual(['/workspaces/invitations/preview']);
  });

  it('previews and accepts the invitation from its URL fragment', async () => {
    const user = userEvent.setup();
    const token = 'y'.repeat(43);
    window.history.replaceState(null, '', ROUTES.WORKSPACE_JOIN + '#' + token);
    installWorkspaceTransport(({ url, data }) => {
      expect(JSON.parse(data)).toEqual({ token });
      if (url === '/workspaces/invitations/preview')
        return { data: { status: 'active', workspaceName: workspace.name } };
      if (url === '/workspaces/invitations/accept') return { data: workspace };
      return { status: 404 };
    });
    renderWorkspace(<WorkspaceInvitationPage />);
    expect(await screen.findByText(workspace.name)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Вступить' }));
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith(ROUTES.WORKSPACE(workspace.id)),
    );
  });

  it('opens the task board after selecting a project', async () => {
    const user = userEvent.setup();
    const project = {
      id: 'project-web',
      workspaceId: workspace.id,
      name: 'Web',
      description: 'Публичный сайт',
      createdAt: null,
    } satisfies WorkspaceProjectDto;
    installWorkspaceTransport(({ url }) => {
      if (url === path) return { data: workspace };
      if (url === path + '/members') return { data: members };
      if (url === path + '/projects') return { data: [project] };
      if (url === path + '/invitations') return { data: [] };
      return { status: 404 };
    });

    renderWorkspace(<WorkspaceDetails id={workspace.id} />);
    expect(screen.queryByRole('heading', { name: 'Доска задач' })).not.toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: /Web/ }));

    expect(await screen.findByRole('heading', { name: 'Доска задач' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Нужно сделать' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Создать задачу' })).toBeInTheDocument();
  });
});
