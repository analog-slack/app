import { getMyWorkListQueryKey, initApiTransport, type MyWorkTaskDto } from '@packages/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { type ReactNode, useState } from 'react';

import { I18nProvider } from '@/shared/i18n';

import { MyWork } from './my-work';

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
    title: 'Согласовать требования к доске',
    description: 'Собрать пожелания команды и зафиксировать критерии готовности.',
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
    checklist: [
      { id: 'check-1', title: 'Собрать пожелания команды', done: true },
      { id: 'check-2', title: 'Зафиксировать критерии готовности', done: false },
    ],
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
    title: 'Сверстать карточку задачи',
    description: 'Показать название, описание и приоритет в компактном виде.',
    status: { id: 'status-review', key: 'review', name: 'На проверке' },
    dueDate: '2026-12-23',
    checklist: [],
  }),
];

type MyWorkFixtureMode = 'ready' | 'loading' | 'error';

function MyWorkFixture({
  children,
  mode = 'ready',
  disabled = false,
}: {
  children: ReactNode;
  mode?: MyWorkFixtureMode;
  disabled?: boolean;
}) {
  const [client] = useState(() => {
    const cache = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
    });
    if (mode === 'ready') {
      cache.setQueryData(getMyWorkListQueryKey(), tasks);
    }
    if (mode === 'loading') {
      initApiTransport(() => new Promise<never>(() => {}));
    }
    if (mode === 'error') {
      initApiTransport(async () => {
        throw new Error('Unavailable');
      });
    }
    return cache;
  });
  return (
    <QueryClientProvider client={client}>
      <I18nProvider initialLocale="ru">
        <div inert={disabled || undefined} className={disabled ? 'opacity-50' : undefined}>
          {children}
        </div>
      </I18nProvider>
    </QueryClientProvider>
  );
}

const meta = {
  component: MyWork,
  parameters: { nextjs: { appDirectory: true } },
} satisfies Meta<typeof MyWork>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <MyWorkFixture>
      <MyWork />
    </MyWorkFixture>
  ),
};

export const Loading: Story = {
  render: () => (
    <MyWorkFixture mode="loading">
      <MyWork />
    </MyWorkFixture>
  ),
};

export const Disabled: Story = {
  render: () => (
    <MyWorkFixture disabled>
      <MyWork />
    </MyWorkFixture>
  ),
};

export const WithError: Story = {
  render: () => (
    <MyWorkFixture mode="error">
      <MyWork />
    </MyWorkFixture>
  ),
};
