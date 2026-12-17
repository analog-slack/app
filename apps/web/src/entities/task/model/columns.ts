import type { Dictionary } from '@/shared/i18n';

import { TASK_STATUSES, type DefaultTaskStatus, type TaskColumn, type TaskStatus } from './types';

/** Стартовые колонки доски. Пользователь может менять их состав, порядок и названия. */
export function createDefaultColumns(): TaskColumn[] {
  return TASK_STATUSES.map((id) => ({ id, title: null }));
}

export function isDefaultTaskStatus(status: TaskStatus): status is DefaultTaskStatus {
  return (TASK_STATUSES as readonly string[]).includes(status);
}

export function getTaskColumnTitle(column: TaskColumn, copy: Dictionary['desk']): string {
  const title = column.title?.trim();
  if (title) return title;
  return isDefaultTaskStatus(column.id) ? copy.columns[column.id] : column.id;
}

export function findTaskColumn(
  columns: readonly TaskColumn[],
  status: TaskStatus,
): TaskColumn | undefined {
  return columns.find((column) => column.id === status);
}
