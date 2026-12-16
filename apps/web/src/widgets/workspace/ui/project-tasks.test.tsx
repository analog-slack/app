import type { WorkspaceProjectDto } from '@packages/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { I18nProvider } from '@/shared/i18n';

import { ProjectTasks } from './project-tasks';
import { installWorkspaceTransport } from './workspace-fixture-transport';

const router = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const project: WorkspaceProjectDto = {
  id: 'project-web',
  workspaceId: 'workspace-design',
  name: 'Web',
  description: null,
  createdAt: null,
};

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
  installWorkspaceTransport(({ url }) =>
    url === `/workspaces/${project.workspaceId}/projects` ? { data: [project] } : { status: 404 },
  );

  renderTasks();

  expect(await screen.findByRole('heading', { name: 'Доска задач' })).toBeInTheDocument();
  expect(screen.getByText(project.name)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Создать задачу' })).toBeVisible();
});

it('explains when a project is not available', { timeout: 20_000 }, async () => {
  installWorkspaceTransport(({ url }) =>
    url === `/workspaces/${project.workspaceId}/projects` ? { data: [] } : { status: 404 },
  );

  renderTasks();

  expect(await screen.findByText('Проект не найден')).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Доска задач' })).not.toBeInTheDocument();
});
