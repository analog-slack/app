import type { Dictionary } from '@/shared/i18n';

import type { Task, TaskChecklistItem } from './types';

/**
 * В демо-данных текущий пользователь должен получать задачи, поэтому его id
 * ставится первым: createMockTasks назначает первые карточки первому участнику.
 */
export function orderMockMembers(
  memberIds: readonly string[],
  currentUserId?: string | null,
): string[] {
  if (!currentUserId) return [...memberIds];
  return [currentUserId, ...memberIds.filter((id) => id !== currentUserId)];
}

export function createMockTasks(t: Dictionary['desk'], memberIds: readonly string[] = []): Task[] {
  const [first, second] = memberIds;
  const checklist = (
    prefix: string,
    items: readonly string[],
    done: readonly boolean[] = [],
  ): TaskChecklistItem[] =>
    items.map((title, index) => ({
      id: `${prefix}-${index + 1}`,
      title,
      done: done[index] ?? false,
    }));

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
      checklist: checklist('mock-requirements', t.mock.requirements.checklist, [true, false]),
      attachments: [],
      isBlocked: false,
      blockedReason: null,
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
      checklist: checklist('mock-notifications', t.mock.notifications.checklist),
      attachments: [],
      isBlocked: true,
      blockedReason: t.mock.notifications.blockedReason,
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
      checklist: checklist('mock-card-layout', t.mock.cardLayout.checklist, [true, true]),
      attachments: [],
      isBlocked: false,
      blockedReason: null,
    },
    {
      id: 'mock-task-form',
      dueDate: '2026-12-23',
      title: t.mock.taskForm.title,
      description: t.mock.taskForm.description,
      status: 'review',
      priority: 'medium',
      assigneeId: first ?? null,
      tagIds: ['frontend'],
      checklist: checklist('mock-task-form', t.mock.taskForm.checklist, [true, false]),
      attachments: [],
      isBlocked: false,
      blockedReason: null,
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
      checklist: [],
      attachments: [],
      isBlocked: false,
      blockedReason: null,
    },
  ];
}
