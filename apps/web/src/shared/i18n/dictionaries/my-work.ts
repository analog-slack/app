export const ruMyWork = {
  title: 'Моя работа',
  description: 'Задачи, проверки и упоминания из всех доступных проектов.',
  tabsLabel: 'Разделы «Моя работа»',
  tabs: {
    tasks: 'Задачи',
    review: 'На проверке',
    mentions: 'Упоминания',
  },
  loading: 'Загружаем «Мою работу»',
  errors: {
    load: 'Не удалось загрузить «Мою работу». Попробуйте ещё раз.',
  },
  empty: {
    tasks: 'Пока нет назначенных задач',
    tasksHint: 'Задачи, назначенные вам, появятся здесь.',
    review: 'Нет задач на проверке',
    reviewHint: 'Задачи, которые вы отправили на проверку, появятся здесь.',
    mentions: 'Упоминаний пока нет',
    mentionsHint: 'Упоминания появятся после подключения чата.',
  },
  openTask: 'Открыть задачу',
  context: (workspace: string, project: string) => `${workspace} / ${project}`,
};

export const enMyWork: typeof ruMyWork = {
  title: 'My work',
  description: 'Tasks, reviews and mentions from all projects you can access.',
  tabsLabel: 'My work sections',
  tabs: {
    tasks: 'Tasks',
    review: 'In review',
    mentions: 'Mentions',
  },
  loading: 'Loading My work',
  errors: {
    load: 'Could not load My work. Please try again.',
  },
  empty: {
    tasks: 'No assigned tasks yet',
    tasksHint: 'Tasks assigned to you will appear here.',
    review: 'No tasks in review',
    reviewHint: 'Tasks you sent for review will appear here.',
    mentions: 'No mentions yet',
    mentionsHint: 'Mentions will appear after chat is connected.',
  },
  openTask: 'Open task',
  context: (workspace: string, project: string) => `${workspace} / ${project}`,
};
