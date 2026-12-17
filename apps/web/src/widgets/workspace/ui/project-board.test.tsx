import type { WorkspaceProjectDto } from '@packages/api';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import { createMockTasks, TASK_STATUSES, type Task, type TaskAssignee } from '@/entities/task';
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
  createdAt: null,
};
const assignees: TaskAssignee[] = [
  { id: 'member-ada', username: 'Ada Lovelace', avatarUrl: null },
  { id: 'member-sam', username: 'Sam Lee', avatarUrl: null },
];
const projects: WorkspaceProjectDto[] = [
  project,
  {
    id: 'project-mobile',
    workspaceId: project.workspaceId,
    name: 'Mobile',
    description: null,
    createdAt: null,
  },
];

function BoardHarness() {
  const [tasks, setTasks] = useState<Task[]>(() =>
    createMockTasks(
      copy,
      assignees.map((assignee) => assignee.id),
    ),
  );
  return (
    <ProjectBoard
      project={project}
      projects={projects}
      tasks={tasks}
      assignees={assignees}
      onUpdateTasks={(update) => setTasks(update)}
    />
  );
}

function renderBoard() {
  return render(
    <I18nProvider initialLocale="ru">
      <BoardHarness />
    </I18nProvider>,
  );
}

it('creates and edits tasks on the kanban board', { timeout: 30_000 }, async () => {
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
it('switches the board between full and compact card views', { timeout: 20_000 }, async () => {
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
it('filters tasks by title, assignee and tags', { timeout: 30_000 }, async () => {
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
it('adds a custom tag and filters by it', { timeout: 30_000 }, async () => {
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

it('moves or copies a task to another project', { timeout: 30_000 }, async () => {
  const user = userEvent.setup();
  renderBoard();

  async function openTransferDialog() {
    await user.click(
      screen.getByRole('button', { name: new RegExp(`^${copy.mock.cardLayout.title}`) }),
    );
    const editDialog = await screen.findByRole('dialog', { name: copy.form.editTitle });
    await user.click(within(editDialog).getByRole('button', { name: copy.actions.transferTask }));
    return screen.findByRole('dialog', { name: copy.transfer.title });
  }

  let transferDialog = await openTransferDialog();
  let projectSelect = within(transferDialog).getByRole('combobox', {
    name: copy.transfer.project,
  });
  expect(within(projectSelect).queryByRole('option', { name: 'Web' })).not.toBeInTheDocument();
  expect(within(projectSelect).getByRole('option', { name: 'Mobile' })).toBeInTheDocument();
  await user.selectOptions(projectSelect, 'project-mobile');
  await user.click(within(transferDialog).getByRole('checkbox', { name: copy.transfer.copy }));
  await user.click(within(transferDialog).getByRole('button', { name: copy.actions.copyTask }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.getByText(copy.mock.cardLayout.title)).toBeVisible();

  transferDialog = await openTransferDialog();
  projectSelect = within(transferDialog).getByRole('combobox', { name: copy.transfer.project });
  await user.selectOptions(projectSelect, 'project-mobile');
  await user.click(within(transferDialog).getByRole('button', { name: copy.actions.moveTask }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.queryByText(copy.mock.cardLayout.title)).not.toBeInTheDocument();
});
