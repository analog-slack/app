import type { WorkspaceProjectDto } from '@packages/api';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { within } from 'storybook/test';
import { useState } from 'react';

import {
  createDefaultColumns,
  createMockTasks,
  type Task,
  type TaskAssignee,
  type TaskColumn,
} from '@/entities/task';
import { dictionaries, I18nProvider } from '@/shared/i18n';

import { ProjectBoard, type ProjectBoardProps } from './project-board';

const project: WorkspaceProjectDto = {
  id: 'project-web',
  workspaceId: 'workspace-design',
  name: 'Web',
  description: null,
  createdAt: null,
};
const assignees: TaskAssignee[] = [
  { id: 'member-ada', username: 'Ada Lovelace', avatarUrl: null },
  { id: 'member-sam', username: 'Sam Lee', avatarUrl: null },
];
const projects: WorkspaceProjectDto[] = [
  project,
  {
    id: 'project-mobile',
    workspaceId: project.workspaceId,
    name: 'Mobile',
    description: null,
    createdAt: null,
  },
];

function StatefulBoard({
  tasks: initialTasks,
  columns: initialColumns,
  ...props
}: ProjectBoardProps) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [columns, setColumns] = useState<TaskColumn[]>(initialColumns);
  return (
    <ProjectBoard
      {...props}
      tasks={tasks}
      columns={columns}
      onUpdateTasks={(update) => setTasks(update)}
      onUpdateColumns={(update) => setColumns(update)}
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
    projects,
    tasks: [],
    columns: createDefaultColumns(),
    assignees,
    onUpdateTasks: () => {},
    onUpdateColumns: () => {},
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
