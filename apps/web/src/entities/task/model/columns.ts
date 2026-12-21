import type { Dictionary } from '@/shared/i18n';

import { TASK_STATUSES, type DefaultTaskStatus, type TaskColumn, type TaskStatus } from './types';

/** Названия стартовых колонок, которые бэкенд создаёт при первом запуске проекта. */
export const DEFAULT_TASK_STATUS_SERVER_NAMES: Record<DefaultTaskStatus, string> = {
  todo: 'Нужно сделать',
  inProgress: 'В работе',
  review: 'На проверке',
  done: 'Готово',
};

/** Стартовые колонки доски. Пользователь может менять их состав, порядок и названия. */
export function createDefaultColumns(): TaskColumn[] {
  return TASK_STATUSES.map((id) => ({ id, key: id, title: null }));
}

export function isDefaultTaskStatus(status: TaskStatus): status is DefaultTaskStatus {
  return (TASK_STATUSES as readonly string[]).includes(status);
}

export function getTaskColumnDefaultStatus(column: TaskColumn): DefaultTaskStatus | null {
  const key = column.key ?? column.id;
  return isDefaultTaskStatus(key) ? key : null;
}

export function getTaskColumnTitle(column: TaskColumn, copy: Dictionary['desk']): string {
  const title = column.title?.trim();
  if (title) return title;
  const defaultStatus = getTaskColumnDefaultStatus(column);
  return defaultStatus ? copy.columns[defaultStatus] : column.id;
}

/** Для неизменённой стартовой колонки не отправляем локализованную подпись как новое имя. */
export function getTaskColumnSaveTitle(
  column: TaskColumn,
  title: string,
  copy: Dictionary['desk'],
): string {
  const defaultStatus = getTaskColumnDefaultStatus(column);
  if (defaultStatus && column.title === null && title === copy.columns[defaultStatus]) {
    return DEFAULT_TASK_STATUS_SERVER_NAMES[defaultStatus];
  }
  return title;
}

export function findTaskColumn(
  columns: readonly TaskColumn[],
  status: TaskStatus,
): TaskColumn | undefined {
  return columns.find((column) => column.id === status);
}
