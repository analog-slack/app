export const TASK_STATUSES = ['todo', 'inProgress', 'review', 'done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TASK_TAGS = ['design', 'frontend', 'backend', 'research'] as const;
export type DefaultTaskTag = (typeof TASK_TAGS)[number];
/** Значение тега: предустановленный идентификатор или добавленный пользователем текст. */
export type TaskTag = string;

export interface TaskAssignee {
  id: string;
  username: string;
  avatarUrl: string | null;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  dueDate: string | null;
  tagIds: TaskTag[];
}
