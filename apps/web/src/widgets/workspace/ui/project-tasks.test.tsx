import type { WorkspaceMemberDto, WorkspaceProjectDto } from '@packages/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import { I18nProvider } from '@/shared/i18n';

import { ProjectTasks } from './project-tasks';
import { installWorkspaceTransport } from './workspace-fixture-transport';

const router = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }));
const useSearchParams = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => router, useSearchParams }));

const project: WorkspaceProjectDto = {
  id: 'project-web',
  workspaceId: 'workspace-design',
  name: 'Web',
  description: null,
  createdAt: null,
};
const members: WorkspaceMemberDto[] = [
  {
    userId: 'member-ada',
    username: 'Ada Lovelace',
    role: 'owner',
    avatarUrl: null,
    joinedAt: null,
  },
  {
    userId: 'member-sam',
    username: 'Sam Lee',
    role: 'member',
    avatarUrl: null,
    joinedAt: null,
  },
];

beforeEach(() => {
  useSearchParams.mockReturnValue(new URLSearchParams());
});

function profile() {
  return {
    id: members[0].userId,
    username: members[0].username,
    email: 'ada@example.test',
    avatarUrl: members[0].avatarUrl,
  };
}

function renderTasks() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <I18nProvider initialLocale="ru">
        <ProjectTasks workspaceId={project.workspaceId} projectId={project.id} />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

it('shows the board of the selected project', { timeout: 20_000 }, async () => {
  installWorkspaceTransport(({ url }) => {
    if (url === '/auth/me') return { data: profile() };
    if (url === `/workspaces/${project.workspaceId}/projects`) return { data: [project] };
    if (url === `/workspaces/${project.workspaceId}/members`) return { data: members };
    return { status: 404 };
  });

  renderTasks();

  expect(await screen.findByRole('heading', { name: 'Доска задач' })).toBeInTheDocument();
  expect(screen.getByText(project.name)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Создать задачу' })).toBeVisible();
  expect((await screen.findAllByText(members[0].username)).length).toBeGreaterThan(0);
});

it('explains when a project is not available', { timeout: 20_000 }, async () => {
  installWorkspaceTransport(({ url }) => {
    if (url === '/auth/me') return { data: profile() };
    if (url === `/workspaces/${project.workspaceId}/projects`) return { data: [] };
    if (url === `/workspaces/${project.workspaceId}/members`) return { data: members };
    return { status: 404 };
  });

  renderTasks();

  expect(await screen.findByText('Проект не найден')).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Доска задач' })).not.toBeInTheDocument();
});

it('opens a task from a board link', { timeout: 20_000 }, async () => {
  useSearchParams.mockReturnValue(new URLSearchParams('task=mock-requirements'));
  installWorkspaceTransport(({ url }) => {
    if (url === '/auth/me') return { data: profile() };
    if (url === `/workspaces/${project.workspaceId}/projects`) return { data: [project] };
    if (url === `/workspaces/${project.workspaceId}/members`) return { data: members };
    return { status: 404 };
  });

  renderTasks();

  expect(await screen.findByRole('dialog', { name: 'Редактировать задачу' })).toBeInTheDocument();
});
