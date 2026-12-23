export const ruMyWork = {
  title: 'Моя работа',
  description: 'Задачи, ревью и упоминания из всех доступных проектов.',
  tabsLabel: 'Разделы «Моя работа»',
  tabs: {
    tasks: 'Задачи',
    review: 'Ревью',
    mentions: 'Упоминания',
  },
  loading: 'Загружаем «Мою работу»',
  errors: {
    load: 'Не удалось загрузить «Мою работу». Попробуйте ещё раз.',
  },
  empty: {
    tasks: 'Пока нет назначенных задач',
    tasksHint: 'Задачи, назначенные вам, появятся здесь.',
    review: 'Запросов на ревью пока нет',
    reviewHint: 'Запросы на ревью из GitHub появятся здесь после подключения интеграции.',
    mentions: 'Упоминаний пока нет',
    mentionsHint: 'Упоминания появятся после подключения чата.',
  },
  openTask: 'Открыть задачу',
  context: (workspace: string, project: string) => `${workspace} / ${project}`,
};

export const enMyWork: typeof ruMyWork = {
  title: 'My work',
  description: 'Tasks, reviews and mentions from all your accessible projects.',
  tabsLabel: 'My work sections',
  tabs: {
    tasks: 'Tasks',
    review: 'Reviews',
    mentions: 'Mentions',
  },
  loading: 'Loading My work',
  errors: {
    load: 'Could not load My work. Please try again.',
  },
  empty: {
    tasks: 'No assigned tasks yet',
    tasksHint: 'Tasks assigned to you will appear here.',
    review: 'No review requests yet',
    reviewHint: 'GitHub review requests will appear here once the integration is connected.',
    mentions: 'No mentions yet',
    mentionsHint: 'Mentions will appear after chat is connected.',
  },
  openTask: 'Open task',
  context: (workspace: string, project: string) => `${workspace} / ${project}`,
};
