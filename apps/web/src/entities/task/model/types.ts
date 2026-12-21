export const TASK_STATUSES = ['todo', 'inProgress', 'review', 'done'] as const;
export type DefaultTaskStatus = (typeof TASK_STATUSES)[number];

/** Задачи ссылаются на колонку по идентификатору; колонка может быть пользовательской. */
export type TaskStatus = string;

export interface TaskColumn {
  id: TaskStatus;
  /** null — для стандартной колонки использовать локализованное название по key/id. */
  title: string | null;
  /** Стабильный ключ стартового статуса; у пользовательских колонок null. */
  key?: string | null;
}

export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TASK_TAGS = ['design', 'frontend', 'backend', 'research'] as const;
export type DefaultTaskTag = (typeof TASK_TAGS)[number];
/** Идентификатор тега в задаче. */
export type TaskTag = string;

/** Тег проекта для выбора в форме и отображения на доске. */
export interface TaskTagOption {
  id: string;
  key: string | null;
  name: string;
}

export interface TaskAssignee {
  id: string;
  username: string;
  avatarUrl: string | null;
}

export interface TaskChecklistItem {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskAttachment {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  /** Есть только у файлов, выбранных в форме до сохранения задачи. */
  file?: File;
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
  checklist: TaskChecklistItem[];
  attachments: TaskAttachment[];
  isBlocked: boolean;
  blockedReason: string | null;
}

export interface BoardView {
  version: number;
  columns: TaskColumn[];
  tasks: Task[];
  tags: TaskTagOption[];
}
