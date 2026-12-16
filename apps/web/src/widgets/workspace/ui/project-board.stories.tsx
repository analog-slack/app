import type { WorkspaceProjectDto } from '@packages/api';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';

import { createMockTasks, type Task } from '@/entities/task';
import { dictionaries, I18nProvider } from '@/shared/i18n';

import { ProjectBoard, type ProjectBoardProps } from './project-board';

const project: WorkspaceProjectDto = {
  id: 'project-web',
  workspaceId: 'workspace-design',
  name: 'Web',
  description: null,
  createdAt: null,
};

function StatefulBoard({ tasks: initialTasks, ...props }: ProjectBoardProps) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  return <ProjectBoard {...props} tasks={tasks} onUpdateTasks={(update) => setTasks(update)} />;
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
    onUpdateTasks: () => {},
  },
} satisfies Meta<typeof ProjectBoard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { tasks: createMockTasks(dictionaries.ru.desk) },
  render: (args) => <StatefulBoard {...args} />,
};

export const Empty: Story = {
  render: (args) => <StatefulBoard {...args} />,
};
