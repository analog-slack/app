import type { BoardColumnInputDto, WorkspaceProjectDto } from '@packages/api';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { within } from 'storybook/test';
import { useState } from 'react';

import {
  createDefaultColumns,
  createDefaultTaskTags,
  createMockTasks,
  type Task,
  type TaskAssignee,
  type TaskColumn,
  type TaskTagOption,
} from '@/entities/task';
import type { TaskFormValues } from '@/features/task-form';
import { createId } from '@/shared/lib';
import { dictionaries, I18nProvider } from '@/shared/i18n';

import { ProjectBoard, type ProjectBoardProps } from './project-board';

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
const assignees: TaskAssignee[] = [
  { id: 'member-ada', username: 'Ada Lovelace', avatarUrl: null },
  { id: 'member-sam', username: 'Sam Lee', avatarUrl: null },
];

function StatefulBoard({
  tasks: initialTasks,
  columns: initialColumns,
  tags: initialTags,
  ...props
}: ProjectBoardProps) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [columns, setColumns] = useState<TaskColumn[]>(initialColumns);
  const [tags, setTags] = useState<TaskTagOption[]>(initialTags);
  const [version, setVersion] = useState(1);

  async function saveTask(values: TaskFormValues, task?: Task) {
    if (task) {
      setTasks((current) =>
        current.map((item) => (item.id === task.id ? { ...item, ...values } : item)),
      );
    } else {
      setTasks((current) => [...current, { id: createId(), ...values }]);
    }
    setVersion((current) => current + 1);
  }

  async function saveColumns(nextColumns: BoardColumnInputDto[]) {
    setColumns((current) =>
      nextColumns.map((column) => ({
        id: column.id ?? createId(),
        title: column.title,
        key: current.find((item) => item.id === column.id)?.key ?? null,
      })),
    );
    setVersion((current) => current + 1);
  }

  return (
    <ProjectBoard
      {...props}
      tasks={tasks}
      columns={columns}
      tags={tags}
      boardVersion={version}
      onSaveTask={saveTask}
      onMoveTask={async () => {
        setVersion((current) => current + 1);
      }}
      onSaveColumns={saveColumns}
      onCreateTag={async (name) => {
        const tag: TaskTagOption = { id: createId(), key: null, name };
        setTags((current) => [...current, tag]);
        return tag;
      }}
    />
  );
}

const meta = {
  component: ProjectBoard,
  parameters: { nextjs: { appDirectory: true } },
  decorators: [
    (Story) => (
      <I18nProvider initialLocale="ru">
        <Story />
      </I18nProvider>
    ),
  ],
  args: {
    project,
    tasks: [],
    columns: createDefaultColumns(),
    tags: createDefaultTaskTags(),
    assignees,
    boardVersion: 1,
    onSaveTask: async () => {},
    onMoveTask: async () => {},
    onSaveColumns: async () => {},
    onCreateTag: async (name) => ({ id: name, key: null, name }),
  },
} satisfies Meta<typeof ProjectBoard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    tasks: createMockTasks(
      dictionaries.ru.desk,
      assignees.map((assignee) => assignee.id),
    ),
  },
  render: (args) => <StatefulBoard {...args} />,
};

export const Empty: Story = {
  render: (args) => <StatefulBoard {...args} />,
};

export const Member: Story = {
  args: {
    project: { ...project, role: 'member' },
    tasks: createMockTasks(
      dictionaries.ru.desk,
      assignees.map((assignee) => assignee.id),
    ),
  },
  render: (args) => <StatefulBoard {...args} />,
};

export const Archived: Story = {
  args: {
    project: { ...project, archivedAt: '2026-12-23T10:00:00.000Z' },
    tasks: createMockTasks(
      dictionaries.ru.desk,
      assignees.map((assignee) => assignee.id),
    ),
  },
  render: (args) => <StatefulBoard {...args} />,
};

export const Compact: Story = {
  args: {
    tasks: createMockTasks(
      dictionaries.ru.desk,
      assignees.map((assignee) => assignee.id),
    ),
  },
  render: (args) => <StatefulBoard {...args} />,
  play: async ({ canvasElement, userEvent }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Компактный' }));
  },
};
