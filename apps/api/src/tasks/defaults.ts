export const DEFAULT_TASK_STATUSES = [
  { key: 'todo', name: 'Нужно сделать', position: 0 },
  { key: 'inProgress', name: 'В работе', position: 1 },
  { key: 'review', name: 'На проверке', position: 2 },
  { key: 'done', name: 'Готово', position: 3 },
] as const;

export const DEFAULT_TASK_TAGS = [
  { key: 'design', name: 'Дизайн', position: 0 },
  { key: 'frontend', name: 'Фронтенд', position: 1 },
  { key: 'backend', name: 'Бэкенд', position: 2 },
  { key: 'research', name: 'Исследование', position: 3 },
] as const;

export const TASK_ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;
export const TASK_ATTACHMENT_MAX_COUNT = 10;
