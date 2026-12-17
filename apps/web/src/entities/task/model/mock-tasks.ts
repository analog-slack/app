import type { Dictionary } from '@/shared/i18n';

import type { Task } from './types';

export function createMockTasks(t: Dictionary['desk'], memberIds: readonly string[] = []): Task[] {
  const [first, second] = memberIds;

  return [
    {
      id: 'mock-requirements',
      dueDate: '2026-12-22',
      title: t.mock.requirements.title,
      description: t.mock.requirements.description,
      status: 'todo',
      priority: 'high',
      assigneeId: first ?? null,
      tagIds: ['research'],
    },
    {
      id: 'mock-notifications',
      dueDate: '2026-12-25',
      title: t.mock.notifications.title,
      description: t.mock.notifications.description,
      status: 'todo',
      priority: 'medium',
      assigneeId: second ?? first ?? null,
      tagIds: ['backend'],
    },
    {
      id: 'mock-card-layout',
      dueDate: '2026-12-19',
      title: t.mock.cardLayout.title,
      description: t.mock.cardLayout.description,
      status: 'inProgress',
      priority: 'high',
      assigneeId: first ?? null,
      tagIds: ['frontend', 'design'],
    },
    {
      id: 'mock-task-form',
      dueDate: '2026-12-23',
      title: t.mock.taskForm.title,
      description: t.mock.taskForm.description,
      status: 'review',
      priority: 'medium',
      assigneeId: second ?? first ?? null,
      tagIds: ['frontend'],
    },
    {
      id: 'mock-auth',
      dueDate: null,
      title: t.mock.auth.title,
      description: t.mock.auth.description,
      status: 'done',
      priority: 'low',
      assigneeId: null,
      tagIds: ['backend'],
    },
  ];
}
