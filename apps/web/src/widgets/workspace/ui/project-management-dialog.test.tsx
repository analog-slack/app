import type { ProjectMemberDto, WorkspaceMemberDto, WorkspaceProjectDto } from '@packages/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';

import { I18nProvider } from '@/shared/i18n';

import { ProjectManagementDialog } from './project-management-dialog';
import { installWorkspaceTransport } from './workspace-fixture-transport';

const router = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const workspaceId = 'workspace-design';
const project: WorkspaceProjectDto = {
  id: 'project-web',
  workspaceId,
  name: 'Web',
  description: 'Public website',
  ownerId: 'owner-user',
  role: 'owner',
  createdAt: null,
  updatedAt: null,
  archivedAt: null,
};

const workspaceMembers: WorkspaceMemberDto[] = [
  { userId: 'owner-user', username: 'Owner User', role: 'owner', avatarUrl: null, joinedAt: null },
  { userId: 'admin-user', username: 'Admin User', role: 'admin', avatarUrl: null, joinedAt: null },
  {
    userId: 'member-user',
    username: 'Member User',
    role: 'member',
    avatarUrl: null,
    joinedAt: null,
  },
  { userId: 'new-user', username: 'New User', role: 'member', avatarUrl: null, joinedAt: null },
];

let serverProject = { ...project };
let serverMembers: ProjectMemberDto[] = [
  {
    userId: 'owner-user',
    username: 'Owner User',
    role: 'owner',
    avatarUrl: null,
    joinedAt: null,
  },
  {
    userId: 'admin-user',
    username: 'Admin User',
    role: 'admin',
    avatarUrl: null,
    joinedAt: null,
  },
  {
    userId: 'member-user',
    username: 'Member User',
    role: 'member',
    avatarUrl: null,
    joinedAt: null,
  },
];

interface CapturedRequest {
  method?: string;
  url?: string;
  data: Record<string, unknown>;
}

function parseRequestData(data: unknown): Record<string, unknown> {
  let value: unknown = data;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return {};
    }
  }
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

beforeEach(() => {
  serverProject = { ...project };
  serverMembers = [
    {
      userId: 'owner-user',
      username: 'Owner User',
      role: 'owner',
      avatarUrl: null,
      joinedAt: null,
    },
    {
      userId: 'admin-user',
      username: 'Admin User',
      role: 'admin',
      avatarUrl: null,
      joinedAt: null,
    },
    {
      userId: 'member-user',
      username: 'Member User',
      role: 'member',
      avatarUrl: null,
      joinedAt: null,
    },
  ];
});

function renderDialog() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <I18nProvider initialLocale="ru">
        <ProjectManagementDialog
          workspaceId={workspaceId}
          project={project}
          onOpenChange={() => {}}
        />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

it('updates a project and manages its members through the API', { timeout: 30_000 }, async () => {
  const requests: CapturedRequest[] = [];
  const base = `/workspaces/${workspaceId}/projects/${project.id}`;
  installWorkspaceTransport((config) => {
    const method = config.method?.toLowerCase();
    const url = config.url;
    const data = parseRequestData(config.data);
    requests.push({ method, url, data });

    if (method === 'get' && url === base) return { data: serverProject };
    if (method === 'get' && url === `${base}/members`) return { data: serverMembers };
    if (method === 'get' && url === `/workspaces/${workspaceId}/members`)
      return { data: workspaceMembers };
    if (method === 'patch' && url === base) {
      serverProject = {
        ...serverProject,
        name: String(data.name),
        description: typeof data.description === 'string' ? data.description : null,
      };
      return { data: serverProject };
    }
    if (method === 'post' && url === `${base}/members`) {
      const userId = String(data.userId);
      const workspaceMember = workspaceMembers.find((item) => item.userId === userId);
      const member: ProjectMemberDto = {
        userId,
        username: workspaceMember?.username ?? userId,
        avatarUrl: workspaceMember?.avatarUrl ?? null,
        joinedAt: null,
        role: data.role === 'admin' ? 'admin' : 'member',
      };
      serverMembers = [...serverMembers, member];
      return { status: 201, data: member };
    }
    if (method === 'patch' && url?.startsWith(`${base}/members/`)) {
      const userId = url.split('/').at(-1);
      serverMembers = serverMembers.map((member) =>
        member.userId === userId
          ? { ...member, role: data.role === 'admin' ? 'admin' : 'member' }
          : member,
      );
      return { data: serverMembers.find((member) => member.userId === userId) };
    }
    if (method === 'delete' && url?.startsWith(`${base}/members/`)) {
      const userId = url.split('/').at(-1);
      serverMembers = serverMembers.filter((member) => member.userId !== userId);
      return { status: 204 };
    }
    if (method === 'get') return { status: 404 };
    return { data: serverProject };
  });

  const user = userEvent.setup();
  renderDialog();
  const dialog = await screen.findByRole('dialog', { name: 'Управление проектом' });
  await within(dialog).findByRole('button', { name: 'Сделать участником' });

  const name = within(dialog).getByRole('textbox', { name: 'Название' });
  const description = within(dialog).getByRole('textbox', { name: 'Описание' });
  await user.clear(name);
  await user.type(name, 'Platform');
  await user.clear(description);
  await user.type(description, 'Updated description');
  await user.click(within(dialog).getByRole('button', { name: 'Сохранить' }));

  await waitFor(() =>
    expect(
      requests.some(
        (request) =>
          request.method === 'patch' &&
          request.url === base &&
          request.data.name === 'Platform' &&
          request.data.description === 'Updated description',
      ),
    ).toBe(true),
  );

  await user.selectOptions(
    within(dialog).getByRole('combobox', { name: 'Участник пространства' }),
    'new-user',
  );
  await user.click(within(dialog).getByRole('button', { name: 'Добавить' }));
  await waitFor(() =>
    expect(
      requests.some(
        (request) =>
          request.method === 'post' &&
          request.url === `${base}/members` &&
          request.data.userId === 'new-user' &&
          request.data.role === 'member',
      ),
    ).toBe(true),
  );
  await waitFor(() => expect(within(dialog).getByText('New User')).toBeInTheDocument());

  const newUserRow = within(dialog).getByText('New User').closest('li');
  if (!newUserRow) throw new Error('New member row not found');
  await user.click(within(newUserRow).getByRole('button', { name: 'Сделать администратором' }));
  await waitFor(() =>
    expect(
      requests.some(
        (request) =>
          request.method === 'patch' &&
          request.url === `${base}/members/new-user` &&
          request.data.role === 'admin',
      ),
    ).toBe(true),
  );
  await within(newUserRow).findByRole('button', { name: 'Сделать участником' });

  await user.click(within(newUserRow).getByRole('button', { name: 'Удалить из проекта' }));
  await waitFor(() =>
    expect(
      requests.some(
        (request) => request.method === 'delete' && request.url === `${base}/members/new-user`,
      ),
    ).toBe(true),
  );
  await waitFor(() => {
    for (const node of within(dialog).queryAllByText('New User')) {
      expect(node.closest('li')).toBeNull();
    }
  });
});
