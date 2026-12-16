export const ruDesk = {
  board: {
    title: 'Доска задач',
    selectProject: 'Выберите проект',
    selectProjectHint: 'Нажмите на проект в списке слева, чтобы открыть его канбан-доску.',
    projectNotFound: 'Проект не найден',
    projectNotFoundHint: 'Возможно, проект был удалён или у вас нет к нему доступа.',
    backToWorkspace: 'К пространству',
  },
  view: {
    label: 'Вид доски',
    compact: 'Компактный',
    full: 'Полный',
  },
  tags: {
    design: 'Дизайн',
    frontend: 'Фронтенд',
    backend: 'Бэкенд',
    research: 'Исследование',
  },
  filters: {
    label: 'Фильтры задач',
    search: 'Поиск по заголовку',
    searchPlaceholder: 'Например, «дизайн»',
    assignees: 'Исполнители',
    tags: 'Теги',
    reset: 'Сбросить фильтры',
    noResults: 'Задачи не найдены',
    noResultsHint: 'Измените запрос или сбросьте фильтры.',
  },
  columns: {
    todo: 'Нужно сделать',
    inProgress: 'В работе',
    review: 'На проверке',
    done: 'Готово',
  },
  priorities: {
    low: 'Низкий',
    medium: 'Средний',
    high: 'Высокий',
  },
  unassigned: 'Не назначен',
  fields: {
    title: 'Название',
    description: 'Описание',
    status: 'Статус',
    priority: 'Приоритет',
    assignee: 'Исполнитель',
    tags: 'Теги',
  },
  actions: {
    createTask: 'Создать задачу',
    dragTask: 'Перетащить задачу',
    cancel: 'Отмена',
    close: 'Закрыть',
    save: 'Сохранить',
  },
  form: {
    createTitle: 'Новая задача',
    editTitle: 'Редактировать задачу',
    description: 'Заполните поля задачи и сохраните изменения.',
  },
  validation: {
    titleRequired: 'Укажите название задачи',
    titleMax: 'Название должно быть не длиннее 255 символов',
    descriptionMax: 'Описание должно быть не длиннее 2000 символов',
  },
  errors: {
    save: 'Не удалось сохранить задачу. Попробуйте ещё раз.',
  },
  emptyColumn: 'Нет задач',
  mock: {
    requirements: {
      title: 'Согласовать требования к доске',
      description: 'Собрать пожелания команды и зафиксировать критерии готовности.',
    },
    notifications: {
      title: 'Настроить уведомления',
      description: 'Добавить уведомления о назначении задач и приближении срока.',
    },
    cardLayout: {
      title: 'Сверстать карточку задачи',
      description: 'Показать название, описание и приоритет в компактном виде.',
    },
    taskForm: {
      title: 'Проверить форму задачи',
      description: 'Убедиться, что создание и редактирование работают на всех колонках.',
    },
    auth: {
      title: 'Подключить авторизацию',
      description: 'Закрыть доску от неавторизованных пользователей.',
    },
  },
};

export const enDesk: typeof ruDesk = {
  board: {
    title: 'Task board',
    selectProject: 'Select a project',
    selectProjectHint: 'Click a project in the list on the left to open its kanban board.',
    projectNotFound: 'Project not found',
    projectNotFoundHint: 'The project may have been deleted or you no longer have access to it.',
    backToWorkspace: 'Back to workspace',
  },
  view: {
    label: 'Board view',
    compact: 'Compact',
    full: 'Full',
  },
  tags: {
    design: 'Design',
    frontend: 'Frontend',
    backend: 'Backend',
    research: 'Research',
  },
  filters: {
    label: 'Task filters',
    search: 'Search by title',
    searchPlaceholder: 'For example, "design"',
    assignees: 'Assignees',
    tags: 'Tags',
    reset: 'Reset filters',
    noResults: 'No tasks found',
    noResultsHint: 'Change your query or reset the filters.',
  },
  columns: {
    todo: 'To do',
    inProgress: 'In progress',
    review: 'In review',
    done: 'Done',
  },
  priorities: {
    low: 'Low',
    medium: 'Medium',
    high: 'High',
  },
  unassigned: 'Unassigned',
  fields: {
    title: 'Title',
    description: 'Description',
    status: 'Status',
    priority: 'Priority',
    assignee: 'Assignee',
    tags: 'Tags',
  },
  actions: {
    createTask: 'Create task',
    dragTask: 'Drag task',
    cancel: 'Cancel',
    close: 'Close',
    save: 'Save',
  },
  form: {
    createTitle: 'New task',
    editTitle: 'Edit task',
    description: 'Fill in the task fields and save your changes.',
  },
  validation: {
    titleRequired: 'Enter a task title',
    titleMax: 'The title must be at most 255 characters',
    descriptionMax: 'The description must be at most 2000 characters',
  },
  errors: {
    save: 'Could not save the task. Please try again.',
  },
  emptyColumn: 'No tasks',
  mock: {
    requirements: {
      title: 'Agree on board requirements',
      description: 'Collect team wishes and define acceptance criteria.',
    },
    notifications: {
      title: 'Set up notifications',
      description: 'Notify people about assignments and upcoming due dates.',
    },
    cardLayout: {
      title: 'Build the task card',
      description: 'Show the title, description and priority in a compact layout.',
    },
    taskForm: {
      title: 'Review the task form',
      description: 'Make sure creating and editing work in every column.',
    },
    auth: {
      title: 'Connect authentication',
      description: 'Keep the board behind the login screen.',
    },
  },
};
