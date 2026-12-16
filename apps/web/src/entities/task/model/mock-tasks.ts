import type { Dictionary } from '@/shared/i18n';

import type { Task } from './types';

export function createMockTasks(t: Dictionary['desk']): Task[] {
  return [
    {
      id: 'mock-requirements',
      title: t.mock.requirements.title,
      description: t.mock.requirements.description,
      status: 'todo',
      priority: 'high',
    },
    {
      id: 'mock-notifications',
      title: t.mock.notifications.title,
      description: t.mock.notifications.description,
      status: 'todo',
      priority: 'medium',
    },
    {
      id: 'mock-card-layout',
      title: t.mock.cardLayout.title,
      description: t.mock.cardLayout.description,
      status: 'inProgress',
      priority: 'high',
    },
    {
      id: 'mock-task-form',
      title: t.mock.taskForm.title,
      description: t.mock.taskForm.description,
      status: 'review',
      priority: 'medium',
    },
    {
      id: 'mock-auth',
      title: t.mock.auth.title,
      description: t.mock.auth.description,
      status: 'done',
      priority: 'low',
    },
  ];
}
