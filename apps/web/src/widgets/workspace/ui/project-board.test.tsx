import type { BoardColumnInputDto, WorkspaceProjectDto } from '@packages/api';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import {
  createDefaultColumns,
  createDefaultTaskTags,
  createMockTasks,
  TASK_STATUSES,
  type Task,
  type TaskAssignee,
  type TaskColumn,
  type TaskTagOption,
} from '@/entities/task';
import type { TaskFormValues } from '@/features/task-form';
import { createId } from '@/shared/lib';
import { dictionaries, I18nProvider } from '@/shared/i18n';

import { ProjectBoard } from './project-board';

const router = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const copy = dictionaries.ru.desk;
const project: WorkspaceProjectDto = {
  id: 'project-web',
  workspaceId: 'workspace-design',
  name: 'Web',
  description: null,
  ownerId: 'member-ada',
  role: 'owner',
  createdAt: null,
  updatedAt: null,
  archivedAt: null,
};
const assignees: TaskAssignee[] = [
  { id: 'member-ada', username: 'Ada Lovelace', avatarUrl: null },
  { id: 'member-sam', username: 'Sam Lee', avatarUrl: null },
];

function applyMove(
  tasks: Task[],
  columns: TaskColumn[],
  move: { taskId: string; statusId: string; position: number },
) {
  const moving = tasks.find((task) => task.id === move.taskId);
  if (!moving) return tasks;
  const grouped = new Map<string, Task[]>();
  for (const column of columns) grouped.set(column.id, []);
  for (const task of tasks) {
    if (task.id === move.taskId) continue;
    grouped.get(task.status)?.push(task);
  }
  const target = grouped.get(move.statusId);
  if (!target) return tasks;
  target.splice(move.position, 0, { ...moving, status: move.statusId });
  return columns.flatMap((column) => grouped.get(column.id) ?? []);
}

function BoardHarness({ boardProject = project }: { boardProject?: WorkspaceProjectDto }) {
  const [tasks, setTasks] = useState<Task[]>(() =>
    createMockTasks(
      copy,
      assignees.map((assignee) => assignee.id),
    ),
  );
  const [columns, setColumns] = useState<TaskColumn[]>(() => createDefaultColumns());
  const [tags, setTags] = useState<TaskTagOption[]>(() => createDefaultTaskTags());
  const [version, setVersion] = useState(1);

  async function saveTask(values: TaskFormValues, task?: Task) {
    if (task) {
      setTasks((current) =>
        current.map((item) => (item.id === task.id ? { ...item, ...values } : item)),
      );
    } else {
      setTasks((current) => [...current, { id: createId(), ...values }]);
    }
    setVersion((current) => current + 1);
  }

  async function saveColumns(nextColumns: BoardColumnInputDto[]) {
    setColumns(
      nextColumns.map((column) => ({
        id: column.id ?? createId(),
        title: column.title,
        key: column.id ? columns.find((item) => item.id === column.id)?.key : null,
      })),
    );
    setVersion((current) => current + 1);
  }

  return (
    <ProjectBoard
      project={boardProject}
      tasks={tasks}
      columns={columns}
      tags={tags}
      assignees={assignees}
      boardVersion={version}
      onSaveTask={saveTask}
      onMoveTask={async (move) => {
        setTasks((current) => applyMove(current, columns, move));
        setVersion((current) => current + 1);
      }}
      onSaveColumns={saveColumns}
      onCreateTag={async (name) => {
        const tag: TaskTagOption = { id: createId(), key: null, name };
        setTags((current) => [...current, tag]);
        return tag;
      }}
      getAttachmentUrl={(taskId, attachmentId) => `/files/${taskId}/${attachmentId}`}
    />
  );
}

function renderBoard(boardProject?: WorkspaceProjectDto) {
  return render(
    <I18nProvider initialLocale="ru">
      <BoardHarness boardProject={boardProject} />
    </I18nProvider>,
  );
}

it('creates and edits tasks on the kanban board', { timeout: 120_000 }, async () => {
  const user = userEvent.setup();
  renderBoard();

  for (const status of TASK_STATUSES) {
    expect(screen.getByRole('region', { name: copy.columns[status] })).toBeInTheDocument();
  }

  await user.click(screen.getByRole('button', { name: copy.actions.createTask }));
  let dialog = await screen.findByRole('dialog', { name: copy.form.createTitle });
  await user.click(within(dialog).getByRole('button', { name: copy.actions.save }));
  expect(await within(dialog).findByText(copy.validation.titleRequired)).toBeVisible();

  await user.type(within(dialog).getByRole('textbox', { name: copy.fields.title }), 'Новая задача');
  await user.type(
    within(dialog).getByRole('textbox', { name: copy.fields.description }),
    'Описание новой задачи',
  );
  await user.selectOptions(
    within(dialog).getByRole('combobox', { name: copy.fields.status }),
    'inProgress',
  );
  await user.selectOptions(
    within(dialog).getByRole('combobox', { name: copy.fields.priority }),
    'high',
  );
  const assigneeSelect = within(dialog).getByRole('combobox', { name: copy.fields.assignee });
  expect(assigneeSelect).toHaveValue('');
  await user.selectOptions(assigneeSelect, assignees[0].id);
  await user.type(within(dialog).getByLabelText(copy.fields.dueDate), '2026-12-31');
  await user.click(within(dialog).getByRole('button', { name: copy.fields.tagsPlaceholder }));
  await user.click(await screen.findByRole('menuitem', { name: copy.tags.frontend }));
  await user.click(screen.getByRole('menuitem', { name: copy.tags.design }));
  await user.keyboard('{Escape}');
  await user.click(within(dialog).getByRole('button', { name: copy.actions.save }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

  const inProgress = screen.getByRole('region', { name: copy.columns.inProgress });
  const createdTask = within(inProgress).getByRole('button', { name: /^Новая задача/ });
  expect(within(createdTask).getByText(copy.priorities.high)).toBeVisible();
  expect(within(createdTask).getByText(assignees[0].username)).toBeVisible();
  expect(within(createdTask).getByText(copy.tags.frontend)).toBeVisible();
  expect(within(createdTask).getByText(copy.tags.design)).toBeVisible();
  const dueDate = new Intl.DateTimeFormat('ru', { dateStyle: 'medium', timeZone: 'UTC' }).format(
    new Date('2026-12-31T00:00:00.000Z'),
  );
  expect(within(createdTask).getByText(dueDate)).toBeVisible();

  await user.click(createdTask);
  dialog = await screen.findByRole('dialog', { name: copy.form.editTitle });
  const title = within(dialog).getByRole('textbox', { name: copy.fields.title });
  expect(title).toHaveValue('Новая задача');
  await user.clear(title);
  await user.type(title, 'Готовая задача');
  await user.selectOptions(
    within(dialog).getByRole('combobox', { name: copy.fields.status }),
    'done',
  );
  await user.selectOptions(
    within(dialog).getByRole('combobox', { name: copy.fields.assignee }),
    assignees[1].id,
  );
  await user.click(within(dialog).getByRole('button', { name: copy.actions.save }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

  const done = screen.getByRole('region', { name: copy.columns.done });
  const movedTask = within(done).getByRole('button', { name: /^Готовая задача/ });
  expect(within(movedTask).getByText(assignees[1].username)).toBeVisible();
  expect(within(inProgress).queryByText('Готовая задача')).not.toBeInTheDocument();
});
it('switches the board between full and compact card views', { timeout: 60_000 }, async () => {
  const user = userEvent.setup();
  renderBoard();

  const viewSwitch = screen.getByRole('group', { name: copy.view.label });
  const compactButton = within(viewSwitch).getByRole('button', { name: copy.view.compact });
  const fullButton = within(viewSwitch).getByRole('button', { name: copy.view.full });
  expect(fullButton).toHaveAttribute('aria-pressed', 'true');
  expect(compactButton).toHaveAttribute('aria-pressed', 'false');

  const inProgress = screen.getByRole('region', { name: copy.columns.inProgress });
  const fullCard = within(inProgress).getByRole('button', {
    name: new RegExp(`^${copy.mock.cardLayout.title}`),
  });
  expect(within(fullCard).getByText(copy.mock.cardLayout.description)).toBeVisible();
  expect(within(fullCard).getByText(copy.priorities.high)).toBeVisible();
  expect(within(fullCard).getByText(copy.tags.frontend)).toBeVisible();

  await user.click(compactButton);
  expect(compactButton).toHaveAttribute('aria-pressed', 'true');
  expect(fullButton).toHaveAttribute('aria-pressed', 'false');
  expect(within(inProgress).queryByText(copy.mock.cardLayout.description)).not.toBeInTheDocument();
  expect(within(inProgress).queryByText(copy.tags.frontend)).not.toBeInTheDocument();

  const compactCard = within(inProgress).getByRole('button', {
    name: new RegExp(`^${copy.mock.cardLayout.title}`),
  });
  expect(within(compactCard).getByText(copy.mock.cardLayout.title)).toBeVisible();
  expect(within(compactCard).getByText(copy.columns.inProgress)).toBeVisible();
  expect(
    within(inProgress).getByRole('button', {
      name: `${copy.actions.dragTask}: ${copy.mock.cardLayout.title}`,
    }),
  ).toBeInTheDocument();

  await user.click(fullButton);
  expect(within(inProgress).getByText(copy.mock.cardLayout.description)).toBeVisible();
  expect(within(inProgress).getByText(copy.tags.frontend)).toBeVisible();
});
it('filters tasks by title, assignee and tags', { timeout: 60_000 }, async () => {
  const user = userEvent.setup();
  renderBoard();

  const search = screen.getByRole('searchbox', { name: copy.filters.search });
  await user.type(search, copy.mock.cardLayout.title.split(' ')[0]);
  expect(screen.getByText(copy.mock.cardLayout.title)).toBeVisible();
  expect(screen.queryByText(copy.mock.requirements.title)).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: copy.filters.reset }));
  expect(screen.getByText(copy.mock.requirements.title)).toBeVisible();

  await user.click(screen.getByRole('button', { name: new RegExp(`^${copy.filters.assignees}`) }));
  await user.click(await screen.findByRole('menuitem', { name: assignees[0].username }));
  await user.keyboard('{Escape}');
  expect(screen.getByText(copy.mock.requirements.title)).toBeVisible();
  expect(screen.getByText(copy.mock.cardLayout.title)).toBeVisible();
  expect(screen.queryByText(copy.mock.notifications.title)).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: copy.filters.reset }));
  await user.click(screen.getByRole('button', { name: new RegExp(`^${copy.filters.tags}`) }));
  await user.click(await screen.findByRole('menuitem', { name: copy.tags.research }));
  await user.keyboard('{Escape}');
  expect(screen.getByText(copy.mock.requirements.title)).toBeVisible();
  expect(screen.queryByText(copy.mock.cardLayout.title)).not.toBeInTheDocument();
  expect(screen.queryByText(copy.mock.notifications.title)).not.toBeInTheDocument();

  await user.type(search, 'нет такой задачи');
  expect(await screen.findByText(copy.filters.noResults)).toBeVisible();
  await user.click(screen.getByRole('button', { name: copy.filters.reset }));
  expect(screen.getByText(copy.mock.cardLayout.title)).toBeVisible();
});
it('adds a custom tag and filters by it', { timeout: 60_000 }, async () => {
  const user = userEvent.setup();
  renderBoard();

  await user.click(screen.getByRole('button', { name: copy.actions.createTask }));
  const dialog = await screen.findByRole('dialog', { name: copy.form.createTitle });
  await user.type(
    within(dialog).getByRole('textbox', { name: copy.fields.title }),
    'Задача со своим тегом',
  );
  await user.type(within(dialog).getByRole('textbox', { name: copy.fields.newTag }), 'Срочно');
  await user.click(within(dialog).getByRole('button', { name: copy.actions.addTag }));
  await user.click(within(dialog).getByRole('button', { name: copy.actions.save }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

  expect(screen.getByText('Задача со своим тегом')).toBeVisible();
  expect(screen.getByText('Срочно')).toBeVisible();

  await user.click(screen.getByRole('button', { name: new RegExp(`^${copy.filters.tags}`) }));
  await user.click(await screen.findByRole('menuitem', { name: 'Срочно' }));
  await user.keyboard('{Escape}');
  expect(screen.getByText('Задача со своим тегом')).toBeVisible();
  expect(screen.queryByText(copy.mock.requirements.title)).not.toBeInTheDocument();
});

it('filters tasks by priority and due date', { timeout: 60_000 }, async () => {
  const user = userEvent.setup();
  renderBoard();

  await user.click(screen.getByRole('button', { name: new RegExp(`^${copy.filters.priority}`) }));
  await user.click(await screen.findByRole('menuitem', { name: copy.priorities.high }));
  await user.keyboard('{Escape}');
  expect(screen.getByText(copy.mock.requirements.title)).toBeVisible();
  expect(screen.getByText(copy.mock.cardLayout.title)).toBeVisible();
  expect(screen.queryByText(copy.mock.notifications.title)).not.toBeInTheDocument();
  expect(screen.queryByText(copy.mock.taskForm.title)).not.toBeInTheDocument();
  expect(screen.queryByText(copy.mock.auth.title)).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: copy.filters.reset }));
  await user.click(screen.getByRole('button', { name: new RegExp(`^${copy.filters.dueDate}`) }));
  await user.click(await screen.findByRole('menuitem', { name: copy.filters.dueDateOptions.none }));
  await user.keyboard('{Escape}');
  expect(screen.getByText(copy.mock.auth.title)).toBeVisible();
  expect(screen.queryByText(copy.mock.requirements.title)).not.toBeInTheDocument();
});

it('supports task checklists and blocking', { timeout: 60_000 }, async () => {
  const user = userEvent.setup();
  renderBoard();

  await user.click(screen.getByRole('button', { name: copy.actions.createTask }));
  const dialog = await screen.findByRole('dialog', { name: copy.form.createTitle });
  await user.type(
    within(dialog).getByRole('textbox', { name: copy.fields.title }),
    'Задача с чеклистом',
  );
  await user.type(
    within(dialog).getByRole('textbox', { name: copy.checklist.newItem }),
    'Проверить вёрстку',
  );
  await user.click(within(dialog).getByRole('button', { name: copy.checklist.add }));
  await user.click(within(dialog).getByRole('checkbox', { name: 'Проверить вёрстку' }));
  await user.click(within(dialog).getByRole('checkbox', { name: copy.fields.blockTask }));
  await user.click(within(dialog).getByRole('button', { name: copy.actions.save }));
  expect(await within(dialog).findByText(copy.validation.blockedReasonRequired)).toBeVisible();
  await user.type(
    within(dialog).getByRole('textbox', { name: copy.fields.blockedReason }),
    'Нет доступа к API',
  );
  await user.click(within(dialog).getByRole('button', { name: copy.actions.save }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

  const card = screen.getByRole('button', { name: /^Задача с чеклистом/ });
  expect(within(card).getByText(copy.checklist.progress(1, 1))).toBeVisible();
  expect(within(card).getByText(copy.fields.blocked)).toBeVisible();
  expect(within(card).getByText('Нет доступа к API')).toBeVisible();
});

it('attaches files to a task', { timeout: 60_000 }, async () => {
  const user = userEvent.setup();
  renderBoard();

  await user.click(screen.getByRole('button', { name: copy.actions.createTask }));
  const dialog = await screen.findByRole('dialog', { name: copy.form.createTitle });
  await user.type(
    within(dialog).getByRole('textbox', { name: copy.fields.title }),
    'Задача с файлом',
  );

  const fileInput = dialog.querySelector('input[type="file"]');
  if (!(fileInput instanceof HTMLInputElement)) throw new Error('File input not found');
  await user.upload(fileInput, new File(['hello'], 'brief.pdf', { type: 'application/pdf' }));

  expect(within(dialog).getByText('brief.pdf')).toBeVisible();
  await user.click(within(dialog).getByRole('button', { name: copy.actions.save }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

  const card = screen.getByRole('button', { name: /^Задача с файлом/ });
  expect(within(card).getByText(copy.attachments.count(1))).toBeVisible();

  await user.click(card);
  const editDialog = await screen.findByRole('dialog', { name: copy.form.editTitle });
  expect(within(editDialog).getByText('brief.pdf')).toBeVisible();
});

it('adds, renames, reorders and removes board columns', { timeout: 60_000 }, async () => {
  const user = userEvent.setup();
  renderBoard();

  await user.click(screen.getByRole('button', { name: copy.columnsSettings.action }));
  let dialog = await screen.findByRole('dialog', { name: copy.columnsSettings.title });
  const nameInput = within(dialog).getByRole('textbox', {
    name: `${copy.columnsSettings.columnName}: ${copy.columns.inProgress}`,
  });
  await user.clear(nameInput);
  await user.type(nameInput, 'Разработка');
  await user.type(
    within(dialog).getByRole('textbox', { name: copy.columnsSettings.newColumn }),
    'Тестирование',
  );
  await user.click(within(dialog).getByRole('button', { name: copy.columnsSettings.add }));
  await user.click(
    within(dialog).getByRole('button', {
      name: `${copy.columnsSettings.moveUp}: Тестирование`,
    }),
  );
  await user.click(within(dialog).getByRole('button', { name: copy.actions.save }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

  expect(screen.getByRole('region', { name: 'Разработка' })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Тестирование' })).toBeInTheDocument();
  expect(
    screen.getAllByRole('heading', { level: 4 }).map((heading) => heading.textContent),
  ).toEqual([
    copy.columns.todo,
    'Разработка',
    copy.columns.review,
    'Тестирование',
    copy.columns.done,
  ]);

  await user.click(screen.getByRole('button', { name: copy.actions.createTask }));
  const taskDialog = await screen.findByRole('dialog', { name: copy.form.createTitle });
  expect(within(taskDialog).getByRole('option', { name: 'Тестирование' })).toBeInTheDocument();
  await user.click(within(taskDialog).getByRole('button', { name: copy.actions.cancel }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

  await user.click(screen.getByRole('button', { name: copy.columnsSettings.action }));
  dialog = await screen.findByRole('dialog', { name: copy.columnsSettings.title });
  expect(
    within(dialog).getByRole('button', {
      name: `${copy.columnsSettings.remove}: Разработка`,
    }),
  ).toBeDisabled();
  await user.click(
    within(dialog).getByRole('button', {
      name: `${copy.columnsSettings.remove}: Тестирование`,
    }),
  );
  await user.click(within(dialog).getByRole('button', { name: copy.actions.save }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.queryByRole('region', { name: 'Тестирование' })).not.toBeInTheDocument();
});

it('returns focus to the task dialog opener', { timeout: 60_000 }, async () => {
  const user = userEvent.setup();
  renderBoard();

  const createTask = screen.getByRole('button', { name: copy.actions.createTask });
  await user.click(createTask);
  const dialog = await screen.findByRole('dialog', { name: copy.form.createTitle });
  await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));

  await user.keyboard('{Escape}');
  await waitFor(() => expect(createTask).toHaveFocus());
});

it(
  'hides board settings for a member and makes an archived board read-only',
  { timeout: 60_000 },
  async () => {
    const user = userEvent.setup();
    const memberView = renderBoard({ ...project, role: 'member' });

    expect(
      screen.queryByRole('button', { name: copy.columnsSettings.action }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: copy.actions.createTask })).toBeInTheDocument();
    memberView.unmount();

    renderBoard({ ...project, archivedAt: '2026-12-23T10:00:00.000Z' });

    expect(screen.queryByRole('button', { name: copy.actions.createTask })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: copy.columnsSettings.action }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: new RegExp(copy.actions.dragTask) }),
    ).not.toBeInTheDocument();

    const title = copy.mock.requirements.title;
    const taskButton = screen.getByText(title).closest('button');
    if (!taskButton) throw new Error('Archived task button not found');
    await user.click(taskButton);
    const dialog = await screen.findByRole('dialog', { name: copy.form.editTitle });
    expect(within(dialog).getByRole('textbox', { name: copy.fields.title })).toBeDisabled();
    expect(
      within(dialog).queryByRole('button', { name: copy.actions.save }),
    ).not.toBeInTheDocument();
    expect(within(dialog).getByText(copy.project.readOnly)).toBeVisible();
  },
);
