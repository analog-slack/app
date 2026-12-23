import type {
  BoardDto,
  ProjectMemberDto,
  TaskDto,
  TaskTagDto,
  WorkspaceProjectDto,
} from '@packages/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { InternalAxiosRequestConfig } from 'axios';
import { beforeEach, expect, it, vi } from 'vitest';

import { dictionaries, I18nProvider } from '@/shared/i18n';

import { ProjectTasks } from './project-tasks';
import { installWorkspaceTransport } from './workspace-fixture-transport';

const router = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }));
const useSearchParams = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => router, useSearchParams }));
const copy = dictionaries.ru.desk;

const project: WorkspaceProjectDto = {
  id: 'project-web',
  workspaceId: 'workspace-design',
  name: 'Web',
  description: null,
  ownerId: 'member-ada',
  role: 'owner',
  createdAt: null,
  updatedAt: null,
  archivedAt: null,
};
const members: ProjectMemberDto[] = [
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
const tags: TaskTagDto[] = [
  { id: 'tag-design', key: 'design', name: 'Дизайн' },
  { id: 'tag-frontend', key: 'frontend', name: 'Фронтенд' },
];
const creator = {
  id: members[0].userId,
  username: members[0].username,
  avatarUrl: members[0].avatarUrl,
};

function makeTask(overrides: Partial<TaskDto>): TaskDto {
  return {
    id: 'task-1',
    projectId: project.id,
    statusId: 'status-todo',
    title: 'Согласовать требования к доске',
    description: null,
    priority: 'high',
    dueDate: '2026-12-22',
    position: 0,
    isBlocked: false,
    blockedReason: null,
    createdBy: creator.id,
    assigneeId: members[0].userId,
    assignee: creator,
    creator,
    tags: [],
    checklist: [],
    attachments: [],
    createdAt: null,
    updatedAt: null,
    ...overrides,
  };
}

const initialTask = makeTask({ id: 'task-1' });

function makeBoard(tasks: TaskDto[], version = 1): BoardDto {
  const counts = new Map<string, number>();
  for (const task of tasks) counts.set(task.statusId, (counts.get(task.statusId) ?? 0) + 1);
  return {
    version,
    columns: [
      {
        id: 'status-todo',
        key: 'todo',
        name: 'Нужно сделать',
        position: 0,
        isDefault: true,
        taskCount: counts.get('status-todo') ?? 0,
      },
      {
        id: 'status-progress',
        key: 'inProgress',
        name: 'В работе',
        position: 1,
        isDefault: true,
        taskCount: counts.get('status-progress') ?? 0,
      },
    ],
    tags,
    tasks: [...tasks].sort((left, right) => left.position - right.position),
    total: tasks.length,
    page: 1,
    pageSize: 50,
    totalPages: 1,
  };
}

beforeEach(() => {
  useSearchParams.mockReturnValue(new URLSearchParams());
});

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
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
  return isRecord(value) ? value : {};
}

it('shows the API board of the selected project', { timeout: 30_000 }, async () => {
  installWorkspaceTransport(({ url, method }) => {
    if (method === 'get' && url === `/workspaces/${project.workspaceId}/projects/${project.id}`)
      return { data: project };
    if (
      method === 'get' &&
      url === `/workspaces/${project.workspaceId}/projects/${project.id}/members`
    )
      return { data: members };
    if (
      method === 'get' &&
      url === `/workspaces/${project.workspaceId}/projects/${project.id}/board`
    )
      return { data: makeBoard([{ ...initialTask, tags }]) };
    return { status: 404 };
  });

  renderTasks();

  expect(
    await screen.findByRole('heading', { name: 'Доска задач' }, { timeout: 15_000 }),
  ).toBeInTheDocument();
  expect(screen.getByText(project.name)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Создать задачу' })).toBeVisible();
  expect(screen.getByText(initialTask.title)).toBeVisible();
  expect((await screen.findAllByText(members[0].username)).length).toBeGreaterThan(0);
});

it('explains when a project is not available', { timeout: 20_000 }, async () => {
  installWorkspaceTransport(({ url }) => {
    if (url === `/workspaces/${project.workspaceId}/projects/${project.id}`) return { status: 404 };
    return { status: 404 };
  });

  renderTasks();

  expect(await screen.findByText('Проект не найден')).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Доска задач' })).not.toBeInTheDocument();
});

it('opens a task from a board link', { timeout: 30_000 }, async () => {
  useSearchParams.mockReturnValue(new URLSearchParams('task=task-1'));
  installWorkspaceTransport(({ url }) => {
    if (url === `/workspaces/${project.workspaceId}/projects/${project.id}`)
      return { data: project };
    if (url === `/workspaces/${project.workspaceId}/projects/${project.id}/members`)
      return { data: members };
    if (url === `/workspaces/${project.workspaceId}/projects/${project.id}/board`)
      return { data: makeBoard([initialTask]) };
    return { status: 404 };
  });

  renderTasks();

  expect(
    await screen.findByRole('dialog', { name: 'Редактировать задачу' }, { timeout: 5000 }),
  ).toBeInTheDocument();
});

it('creates a task through the API and refreshes the board', { timeout: 30_000 }, async () => {
  const user = userEvent.setup();
  let boardTasks: TaskDto[] = [];
  let boardVersion = 1;
  let createdBody: Record<string, unknown> | undefined;

  installWorkspaceTransport((config: InternalAxiosRequestConfig) => {
    if (
      config.method === 'get' &&
      config.url === `/workspaces/${project.workspaceId}/projects/${project.id}`
    )
      return { data: project };
    if (
      config.method === 'get' &&
      config.url === `/workspaces/${project.workspaceId}/projects/${project.id}/members`
    )
      return { data: members };
    if (
      config.method === 'get' &&
      config.url === `/workspaces/${project.workspaceId}/projects/${project.id}/board`
    )
      return { data: makeBoard(boardTasks, boardVersion) };
    if (
      config.method === 'post' &&
      config.url === `/workspaces/${project.workspaceId}/projects/${project.id}/tasks`
    ) {
      createdBody = parseRequestData(config.data);
      const title = typeof createdBody.title === 'string' ? createdBody.title : '';
      const statusId =
        typeof createdBody.statusId === 'string' ? createdBody.statusId : 'status-todo';
      const task = makeTask({
        id: 'task-created',
        title,
        statusId,
        description: typeof createdBody.description === 'string' ? createdBody.description : null,
        priority: 'medium',
        assigneeId: null,
        assignee: null,
        dueDate: null,
        tags: [],
        checklist: [],
        position: boardTasks.length,
      });
      boardTasks = [...boardTasks, task];
      boardVersion += 1;
      return { status: 201, data: task };
    }
    return { status: 404 };
  });

  renderTasks();

  expect(
    await screen.findByRole('heading', { name: 'Доска задач' }, { timeout: 5000 }),
  ).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Создать задачу' }));
  const dialog = await screen.findByRole('dialog', { name: 'Новая задача' }, { timeout: 5000 });
  await user.type(within(dialog).getByRole('textbox', { name: 'Название' }), 'Новая API-задача');
  await user.click(within(dialog).getByRole('button', { name: 'Сохранить' }));

  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(await screen.findByText('Новая API-задача')).toBeVisible();
  expect(createdBody).toMatchObject({
    title: 'Новая API-задача',
    statusId: 'status-todo',
    priority: 'medium',
  });
  expect(boardVersion).toBe(2);
});

it('applies board filters, sorting and pagination on the server', { timeout: 60_000 }, async () => {
  const user = userEvent.setup();
  const allTasks = Array.from({ length: 11 }, (_, index) =>
    makeTask({
      id: `server-task-${index + 1}`,
      title: `Server task ${String(index + 1).padStart(2, '0')}`,
      statusId: 'status-todo',
      position: index,
      assigneeId: null,
      assignee: null,
    }),
  );
  let lastParams: Record<string, unknown> = {};

  installWorkspaceTransport((config: InternalAxiosRequestConfig) => {
    if (
      config.method === 'get' &&
      config.url === `/workspaces/${project.workspaceId}/projects/${project.id}`
    )
      return { data: project };
    if (
      config.method === 'get' &&
      config.url === `/workspaces/${project.workspaceId}/projects/${project.id}/members`
    )
      return { data: members };
    if (
      config.method === 'get' &&
      config.url === `/workspaces/${project.workspaceId}/projects/${project.id}/board`
    ) {
      const params = (config.params ?? {}) as Record<string, unknown>;
      lastParams = params;
      const search = typeof params.search === 'string' ? params.search.toLowerCase() : '';
      const filtered = allTasks.filter((task) => task.title.toLowerCase().includes(search));
      const page = typeof params.page === 'number' ? params.page : 1;
      const pageSize = typeof params.pageSize === 'number' ? params.pageSize : 50;
      const start = (page - 1) * pageSize;
      return {
        data: {
          ...makeBoard(filtered.slice(start, start + pageSize), 1),
          total: filtered.length,
          page,
          pageSize,
          totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
        },
      };
    }
    return { status: 404 };
  });

  renderTasks();

  expect(
    await screen.findByRole('heading', { name: 'Доска задач' }, { timeout: 15_000 }),
  ).toBeInTheDocument();
  expect(screen.getByText('Server task 01')).toBeVisible();
  expect(screen.getAllByRole('button', { name: new RegExp(copy.actions.dragTask) })).toHaveLength(
    11,
  );

  await user.selectOptions(screen.getByRole('combobox', { name: copy.pagination.pageSize }), '10');
  expect(await screen.findByText(/Страница 1 из 2/)).toBeInTheDocument();
  expect(screen.getByText(/Всего задач: 11/)).toBeInTheDocument();
  expect(screen.queryByText('Server task 11')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: new RegExp(copy.actions.dragTask) })).toBeNull();
  expect(screen.getByText(copy.pagination.dragDisabled)).toBeVisible();
  expect(lastParams.pageSize).toBe(10);
  expect(lastParams.page).toBe(1);

  await user.click(screen.getByRole('button', { name: copy.pagination.next }));
  expect(await screen.findByText(/Страница 2 из 2/)).toBeInTheDocument();
  expect(screen.getByText('Server task 11')).toBeVisible();
  expect(screen.queryByText('Server task 01')).not.toBeInTheDocument();
  expect(lastParams.page).toBe(2);

  await user.type(screen.getByRole('searchbox', { name: copy.filters.search }), '11');
  await waitFor(() => expect(lastParams.search).toBe('11'));
  expect(await screen.findByText(/Страница 1 из 1/)).toBeInTheDocument();
  expect(screen.getByText('Server task 11')).toBeVisible();
  expect(screen.queryByText('Server task 01')).not.toBeInTheDocument();
  expect(lastParams.page).toBe(1);
  expect(lastParams.search).toBe('11');
  expect(screen.getByText(copy.pagination.dragDisabled)).toBeVisible();
});

it('moves a task through the owned-projects transfer dialog', { timeout: 60_000 }, async () => {
  const user = userEvent.setup();
  let transferBody: Record<string, unknown> | undefined;
  let moved = false;

  installWorkspaceTransport((config: InternalAxiosRequestConfig) => {
    if (
      config.method === 'get' &&
      config.url === `/workspaces/${project.workspaceId}/projects/${project.id}`
    )
      return { data: project };
    if (
      config.method === 'get' &&
      config.url === `/workspaces/${project.workspaceId}/projects/${project.id}/members`
    )
      return { data: members };
    if (config.method === 'get' && config.url === '/projects/owned') {
      return {
        data: [
          {
            id: project.id,
            name: project.name,
            workspaceId: project.workspaceId,
            workspaceName: 'Design',
            workspaceSlug: 'design',
          },
          {
            id: 'project-mobile',
            name: 'Mobile',
            workspaceId: 'workspace-mobile',
            workspaceName: 'Mobile team',
            workspaceSlug: 'mobile',
          },
        ],
      };
    }
    if (
      config.method === 'get' &&
      config.url === `/workspaces/${project.workspaceId}/projects/${project.id}/board`
    )
      return { data: makeBoard(moved ? [] : [initialTask], 1) };
    if (
      config.method === 'post' &&
      config.url ===
        `/workspaces/${project.workspaceId}/projects/${project.id}/tasks/${initialTask.id}/transfer`
    ) {
      transferBody = parseRequestData(config.data);
      moved = true;
      return {
        data: { ...initialTask, projectId: 'project-mobile', statusId: 'status-mobile-todo' },
      };
    }
    return { status: 404 };
  });

  renderTasks();

  const taskTitle = await screen.findByText(initialTask.title);
  const taskButton = taskTitle.closest('button');
  if (!taskButton) throw new Error('Task button not found');
  await user.click(taskButton);
  const taskDialog = await screen.findByRole('dialog', { name: copy.form.editTitle });
  await user.click(within(taskDialog).getByRole('button', { name: copy.actions.transferTask }));

  const transferDialog = await screen.findByRole('dialog', { name: copy.transfer.title });
  const targetSelect = await within(transferDialog).findByRole('combobox', {
    name: copy.transfer.project,
  });
  await user.selectOptions(targetSelect, 'project-mobile');
  await user.click(within(transferDialog).getByRole('button', { name: copy.actions.moveTask }));

  await waitFor(() => expect(transferBody).toBeDefined());
  expect(transferBody).toEqual({ targetProjectId: 'project-mobile', copy: false });
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await waitFor(() => expect(screen.queryByText(initialTask.title)).not.toBeInTheDocument());
});
