import { getMyWorkListQueryKey, initApiTransport, type MyWorkTaskDto } from '@packages/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { expect, it, vi } from 'vitest';

import { ROUTES } from '@/shared/config';
import { dictionaries, I18nProvider } from '@/shared/i18n';

import { MyWork } from './my-work';

const router = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const workspace = {
  id: 'workspace-design',
  name: 'Design Studio',
  slug: 'design',
};
const project = {
  id: 'project-web',
  name: 'Web',
};
const creator = {
  id: 'member-ada',
  username: 'Ada Lovelace',
  avatarUrl: null,
};
const status = {
  id: 'status-in-progress',
  key: 'inProgress',
  name: 'В работе',
};

function makeTask(overrides: Partial<MyWorkTaskDto>): MyWorkTaskDto {
  return {
    id: 'task-1',
    projectId: project.id,
    statusId: status.id,
    title: dictionaries.ru.desk.mock.requirements.title,
    description: null,
    priority: 'high',
    dueDate: '2026-12-22',
    position: 0,
    isBlocked: false,
    blockedReason: null,
    createdBy: creator.id,
    assigneeId: null,
    assignee: null,
    creator,
    tags: [],
    checklist: [],
    attachments: [],
    createdAt: null,
    updatedAt: null,
    status,
    workspace,
    project,
    ...overrides,
  };
}

const tasks: MyWorkTaskDto[] = [
  makeTask({}),
  makeTask({
    id: 'task-2',
    title: dictionaries.ru.desk.mock.cardLayout.title,
    status: { id: 'status-review', key: 'review', name: 'На проверке' },
    dueDate: '2026-12-23',
  }),
  makeTask({
    id: 'task-3',
    title: dictionaries.ru.desk.mock.taskForm.title,
    dueDate: null,
  }),
];

function renderWithClient(client: QueryClient) {
  return render(
    <QueryClientProvider client={client}>
      <I18nProvider initialLocale="ru">
        <MyWork />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

function renderMyWork({ items = tasks }: { items?: MyWorkTaskDto[] } = {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
  });
  client.setQueryData(getMyWorkListQueryKey(), items);
  return renderWithClient(client);
}

function renderMyWorkWithRequests() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderWithClient(client);
}

function installTransport(
  reply: (config: InternalAxiosRequestConfig) => { status?: number; data?: unknown },
) {
  const client = axios.create({
    adapter: async (config) => {
      const { status = 200, data } = reply(config);
      const response = { status, data, config, statusText: String(status), headers: {} };
      if (status >= 400) {
        throw new AxiosError('My Work request failed', undefined, config, undefined, response);
      }
      return response;
    },
  });
  initApiTransport(async (config) => (await client.request(config)).data);
}

it('shows tasks from My Work and opens them from the board', { timeout: 30_000 }, async () => {
  const userEventSetup = userEvent.setup();
  renderMyWork();

  expect(await screen.findByRole('heading', { name: 'Моя работа' })).toBeInTheDocument();
  expect(screen.getByText(dictionaries.ru.desk.mock.requirements.title)).toBeVisible();
  expect(screen.getByText(dictionaries.ru.desk.mock.cardLayout.title)).toBeVisible();
  expect(screen.getByText(dictionaries.ru.desk.mock.taskForm.title)).toBeVisible();

  const openTask = screen.getByRole('link', {
    name: `Открыть задачу: ${dictionaries.ru.desk.mock.requirements.title}`,
  });
  expect(openTask).toHaveAttribute(
    'href',
    `${ROUTES.PROJECT_TASKS(workspace.id, project.id)}?task=task-1`,
  );

  await userEventSetup.click(screen.getByRole('tab', { name: dictionaries.ru.myWork.tabs.review }));
  expect(screen.getByText(dictionaries.ru.myWork.empty.review)).toBeVisible();
  expect(screen.getByText(dictionaries.ru.myWork.empty.reviewHint)).toBeVisible();
  expect(screen.queryByText(dictionaries.ru.desk.mock.taskForm.title)).not.toBeInTheDocument();

  await userEventSetup.click(
    screen.getByRole('tab', { name: dictionaries.ru.myWork.tabs.mentions }),
  );
  expect(screen.getByText(dictionaries.ru.myWork.empty.mentions)).toBeVisible();
});

it('switches My Work tabs with the keyboard', { timeout: 20_000 }, async () => {
  const userEventSetup = userEvent.setup();
  renderMyWork();

  const tasksTab = await screen.findByRole('tab', { name: dictionaries.ru.myWork.tabs.tasks });
  tasksTab.focus();
  await userEventSetup.keyboard('{ArrowRight}');

  expect(screen.getByRole('tab', { name: dictionaries.ru.myWork.tabs.review })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  expect(screen.getByText(dictionaries.ru.myWork.empty.review)).toBeVisible();
});

it('shows an empty state when the user has no assigned tasks', { timeout: 20_000 }, async () => {
  renderMyWork({ items: [] });

  expect(await screen.findByText(dictionaries.ru.myWork.empty.tasks)).toBeVisible();
});

it('shows a loader while My Work is loading', { timeout: 20_000 }, () => {
  initApiTransport(() => new Promise(() => {}));
  renderMyWorkWithRequests();

  expect(screen.getByRole('status')).toHaveTextContent(dictionaries.ru.myWork.loading);
});

it('shows the load error and retries My Work', { timeout: 30_000 }, async () => {
  const userEventSetup = userEvent.setup();
  let unavailable = true;

  installTransport(({ url }) => {
    if (url === '/my-work/tasks') {
      return unavailable ? { status: 503 } : { data: tasks };
    }
    return { status: 404 };
  });

  renderMyWorkWithRequests();

  expect(await screen.findByText(dictionaries.ru.myWork.errors.load)).toBeVisible();

  unavailable = false;
  await userEventSetup.click(screen.getByRole('button', { name: dictionaries.ru.auth.retry }));

  expect(await screen.findByText(dictionaries.ru.desk.mock.requirements.title)).toBeVisible();
});
