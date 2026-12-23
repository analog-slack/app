import { randomUUID } from 'node:crypto';

import { AUTH_ACCESS_COOKIE } from '@app/shared';

import { createOpenApiDocument } from '../openapi';
import { openWorkspaceHttp } from '../workspaces/testing/workspaces-http';
import type { BoardDto, MyWorkTaskDto, TaskDto, TaskTagDto } from './tasks.dto';

jest.setTimeout(60_000);

let http: Awaited<ReturnType<typeof openWorkspaceHttp>>;

beforeAll(async () => {
  http = await openWorkspaceHttp();
});

afterAll(async () => {
  await http?.close();
});

function projectPaths(workspaceId: string, projectId: string) {
  const base = `/workspaces/${workspaceId}/projects/${projectId}`;
  return {
    board: `${base}/board`,
    tasks: `${base}/tasks`,
    columns: `${base}/columns`,
    tags: `${base}/tags`,
  };
}

async function createProject(ownerCookie: string, workspaceId: string) {
  const response = await http.request(`/workspaces/${workspaceId}/projects`, 'POST', ownerCookie, {
    name: `Project ${randomUUID()}`,
  });
  expect(response.status).toBe(201);
  const project: { id: string; workspaceId: string; name: string } = await response.json();
  return project;
}

async function setupProject() {
  const owner = await http.register();
  const workspace = await http.createWorkspace(owner.cookie);
  const project = await createProject(owner.cookie, workspace.id);
  return {
    owner,
    workspace,
    project,
    paths: projectPaths(workspace.id, project.id),
  };
}

async function getBoard(paths: ReturnType<typeof projectPaths>, cookie: string) {
  const response = await http.request(paths.board, 'GET', cookie);
  expect(response.status).toBe(200);
  const board: BoardDto = await response.json();
  return board;
}

function columnByKey(board: BoardDto, key: string) {
  const column = board.columns.find((item) => item.key === key);
  if (!column) throw new Error(`Column ${key} not found`);
  return column;
}

function tagByKey(board: BoardDto, key: string) {
  const tag = board.tags.find((item) => item.key === key);
  if (!tag) throw new Error(`Tag ${key} not found`);
  return tag;
}

async function createTask(paths: ReturnType<typeof projectPaths>, cookie: string, body: object) {
  const response = await http.request(paths.tasks, 'POST', cookie, body);
  expect(response.status).toBe(201);
  const task: TaskDto = await response.json();
  return task;
}

function tasksInColumn(board: BoardDto, statusId: string) {
  return board.tasks
    .filter((task) => task.statusId === statusId)
    .sort((left, right) => left.position - right.position)
    .map((task) => task.title);
}

it('creates a board and a task with checklist, tags, blocking and editable fields', async () => {
  const { owner, paths } = await setupProject();
  const board = await getBoard(paths, owner.cookie);

  expect(board.version).toBe(1);
  expect(board.columns.map((column) => column.key)).toEqual([
    'todo',
    'inProgress',
    'review',
    'done',
  ]);
  expect(board.columns.every((column) => column.isDefault)).toBe(true);
  expect(board.tags.map((tag) => tag.key)).toEqual(['design', 'frontend', 'backend', 'research']);

  const todo = columnByKey(board, 'todo');
  const design = tagByKey(board, 'design');
  const created = await createTask(paths, owner.cookie, {
    title: '  New task  ',
    description: '  Details  ',
    priority: 'high',
    assigneeId: owner.id,
    dueDate: '2026-12-31',
    tagIds: [design.id],
    checklist: [{ title: 'First item', done: true }, { title: 'Second item' }],
    isBlocked: true,
    blockedReason: '  Waiting for API  ',
  });

  expect(created).toMatchObject({
    title: 'New task',
    description: 'Details',
    statusId: todo.id,
    priority: 'high',
    assigneeId: owner.id,
    dueDate: '2026-12-31',
    position: 0,
    isBlocked: true,
    blockedReason: 'Waiting for API',
    createdBy: owner.id,
  });
  expect(created.creator).toEqual({
    id: owner.id,
    username: expect.any(String),
    avatarUrl: null,
  });
  expect(created.tags).toEqual([{ id: design.id, key: 'design', name: 'Дизайн' }]);
  expect(created.checklist).toEqual([
    expect.objectContaining({ title: 'First item', done: true }),
    expect.objectContaining({ title: 'Second item', done: false }),
  ]);
  expect(created.attachments).toEqual([]);

  const afterCreate = await getBoard(paths, owner.cookie);
  expect(afterCreate.version).toBe(2);
  expect(afterCreate.columns.find((column) => column.id === todo.id)?.taskCount).toBe(1);
  expect(afterCreate.tasks.map((task) => task.id)).toEqual([created.id]);

  const inProgress = columnByKey(afterCreate, 'inProgress');
  const update = await http.request(`${paths.tasks}/${created.id}`, 'PATCH', owner.cookie, {
    description: 'Updated details',
    priority: 'low',
    statusId: inProgress.id,
    assigneeId: null,
    dueDate: null,
    tagIds: [],
    checklist: [{ title: 'Only item' }],
    isBlocked: false,
    blockedReason: 'ignored',
  });
  expect(update.status).toBe(200);
  const updated: TaskDto = await update.json();
  expect(updated).toMatchObject({
    title: 'New task',
    description: 'Updated details',
    priority: 'low',
    statusId: inProgress.id,
    assigneeId: null,
    dueDate: null,
    position: 0,
    isBlocked: false,
    blockedReason: null,
  });
  expect(updated.tags).toEqual([]);
  expect(updated.checklist).toEqual([expect.objectContaining({ title: 'Only item', done: false })]);

  const history = await http.db.prisma.taskHistory.findMany({
    where: { taskId: created.id },
    orderBy: { createdAt: 'asc' },
  });
  expect(history.map((item) => item.fieldName)).toEqual(
    expect.arrayContaining([
      'created',
      'description',
      'priority',
      'statusId',
      'assigneeId',
      'dueDate',
      'isBlocked',
      'blockedReason',
    ]),
  );
});

it('validates access, assignee, tags, statuses, dates and blocking', async () => {
  const { owner, workspace, paths } = await setupProject();
  const outsider = await http.register();
  const otherProject = await createProject(owner.cookie, workspace.id);
  const otherPaths = projectPaths(workspace.id, otherProject.id);
  const otherBoard = await getBoard(otherPaths, owner.cookie);

  const unassigned = await http.request(paths.tasks, 'POST', owner.cookie, {
    title: 'Invalid assignee',
    assigneeId: outsider.id,
  });
  expect(unassigned.status).toBe(400);

  const blocked = await http.request(paths.tasks, 'POST', owner.cookie, {
    title: 'Blocked without reason',
    isBlocked: true,
  });
  expect(blocked.status).toBe(400);

  const badDate = await http.request(paths.tasks, 'POST', owner.cookie, {
    title: 'Bad date',
    dueDate: '2026-02-31',
  });
  expect(badDate.status).toBe(400);

  const foreignStatus = await http.request(paths.tasks, 'POST', owner.cookie, {
    title: 'Foreign status',
    statusId: columnByKey(otherBoard, 'todo').id,
  });
  expect(foreignStatus.status).toBe(400);

  const foreignTag = await http.request(paths.tasks, 'POST', owner.cookie, {
    title: 'Foreign tag',
    tagIds: [tagByKey(otherBoard, 'design').id],
  });
  expect(foreignTag.status).toBe(400);

  const outsiderBoard = await http.request(paths.board, 'GET', outsider.cookie);
  expect(outsiderBoard.status).toBe(404);
  const outsiderTask = await http.request(paths.tasks, 'POST', outsider.cookie, {
    title: 'Outsider task',
  });
  expect(outsiderTask.status).toBe(404);
});

it('moves tasks inside and between columns with board version protection', async () => {
  const { owner, paths } = await setupProject();
  const first = await createTask(paths, owner.cookie, { title: 'A' });
  const second = await createTask(paths, owner.cookie, { title: 'B' });
  const third = await createTask(paths, owner.cookie, { title: 'C' });

  let board = await getBoard(paths, owner.cookie);
  expect(board.version).toBe(4);
  const todo = columnByKey(board, 'todo');
  const inProgress = columnByKey(board, 'inProgress');

  const reorder = await http.request(`${paths.tasks}/${third.id}/move`, 'POST', owner.cookie, {
    statusId: todo.id,
    position: 0,
    expectedVersion: board.version,
  });
  expect(reorder.status).toBe(200);

  board = await getBoard(paths, owner.cookie);
  expect(board.version).toBe(5);
  expect(tasksInColumn(board, todo.id)).toEqual(['C', 'A', 'B']);

  const crossColumn = await http.request(`${paths.tasks}/${first.id}/move`, 'POST', owner.cookie, {
    statusId: inProgress.id,
    position: 0,
    expectedVersion: board.version,
  });
  expect(crossColumn.status).toBe(200);

  board = await getBoard(paths, owner.cookie);
  expect(board.version).toBe(6);
  expect(tasksInColumn(board, todo.id)).toEqual(['C', 'B']);
  expect(tasksInColumn(board, inProgress.id)).toEqual(['A']);

  const stale = await http.request(`${paths.tasks}/${second.id}/move`, 'POST', owner.cookie, {
    statusId: todo.id,
    position: 0,
    expectedVersion: board.version - 1,
  });
  expect(stale.status).toBe(409);

  const invalidPosition = await http.request(
    `${paths.tasks}/${second.id}/move`,
    'POST',
    owner.cookie,
    {
      statusId: inProgress.id,
      position: 2,
      expectedVersion: board.version,
    },
  );
  expect(invalidPosition.status).toBe(400);
  expect(await getBoard(paths, owner.cookie)).toMatchObject({ version: 6 });
});

it('updates columns atomically and protects columns with tasks', async () => {
  const { owner, paths } = await setupProject();
  const board = await getBoard(paths, owner.cookie);
  const todo = columnByKey(board, 'todo');
  const inProgress = columnByKey(board, 'inProgress');
  const review = columnByKey(board, 'review');
  const done = columnByKey(board, 'done');

  const update = await http.request(paths.columns, 'PUT', owner.cookie, {
    columns: [
      { id: inProgress.id, title: todo.name },
      { id: todo.id, title: inProgress.name },
      { id: review.id, title: review.name },
      { title: 'Тестирование' },
      { id: done.id, title: done.name },
    ],
  });
  expect(update.status).toBe(200);
  const updated: BoardDto = await update.json();
  expect(updated.columns.map((column) => column.name)).toEqual([
    todo.name,
    inProgress.name,
    review.name,
    'Тестирование',
    done.name,
  ]);
  expect(updated.columns.slice(0, 2).map((column) => column.key)).toEqual(['inProgress', 'todo']);
  const testing = updated.columns.find((column) => column.name === 'Тестирование');
  expect(testing).toMatchObject({ key: null, isDefault: false, taskCount: 0 });
  expect(updated.version).toBe(2);

  const withoutTesting = await http.request(paths.columns, 'PUT', owner.cookie, {
    columns: updated.columns
      .filter((column) => column.name !== 'Тестирование')
      .map((column) => ({ id: column.id, title: column.name })),
  });
  expect(withoutTesting.status).toBe(200);
  const withoutTestingBoard: BoardDto = await withoutTesting.json();
  expect(withoutTestingBoard.columns.some((column) => column.name === 'Тестирование')).toBe(false);

  await createTask(paths, owner.cookie, {
    title: 'Task in review',
    statusId: review.id,
  });
  const afterTask = await getBoard(paths, owner.cookie);
  const deleteNonEmpty = await http.request(paths.columns, 'PUT', owner.cookie, {
    columns: afterTask.columns
      .filter((column) => column.id !== review.id)
      .map((column) => ({ id: column.id, title: column.name })),
  });
  expect(deleteNonEmpty.status).toBe(409);

  const empty = await http.request(paths.columns, 'PUT', owner.cookie, { columns: [] });
  expect(empty.status).toBe(400);

  const duplicate = await http.request(paths.columns, 'PUT', owner.cookie, {
    columns: afterTask.columns.map((column) => ({ id: column.id, title: 'Одинаково' })),
  });
  expect(duplicate.status).toBe(400);
});

it('creates custom tags and lists them with the defaults', async () => {
  const { owner, paths } = await setupProject();
  const create = await http.request(paths.tags, 'POST', owner.cookie, { name: '  QA  ' });
  expect(create.status).toBe(201);
  const created: TaskTagDto = await create.json();
  expect(created).toMatchObject({ key: null, name: 'QA' });

  const duplicate = await http.request(paths.tags, 'POST', owner.cookie, { name: 'qa' });
  expect(duplicate.status).toBe(409);

  const list = await http.request(paths.tags, 'GET', owner.cookie);
  expect(list.status).toBe(200);
  const tags: TaskTagDto[] = await list.json();
  expect(tags).toHaveLength(5);
  expect(tags.at(-1)).toMatchObject({ id: created.id, name: 'QA' });
});

it('returns assigned tasks from all accessible workspaces for My Work', async () => {
  const actor = await http.register();
  const owner = await http.register();
  const colleague = await http.register();
  const workspace = await http.createWorkspace(owner.cookie);
  await http.db.prisma.workspaceMember.create({
    data: { id: randomUUID(), workspaceId: workspace.id, userId: actor.id, role: 'member' },
  });
  await http.db.prisma.workspaceMember.create({
    data: { id: randomUUID(), workspaceId: workspace.id, userId: colleague.id },
  });
  const project = await createProject(owner.cookie, workspace.id);
  const paths = projectPaths(workspace.id, project.id);
  await http.db.prisma.projectMember.createMany({
    data: [actor, colleague].map((member) => ({
      id: randomUUID(),
      projectId: project.id,
      userId: member.id,
      role: 'member',
      joinedAt: new Date(),
    })),
  });
  await createTask(paths, owner.cookie, { title: 'Actor task', assigneeId: actor.id });
  await createTask(paths, owner.cookie, { title: 'Colleague task', assigneeId: colleague.id });

  const secondOwner = await http.register();
  const secondWorkspace = await http.createWorkspace(secondOwner.cookie);
  await http.db.prisma.workspaceMember.create({
    data: {
      id: randomUUID(),
      workspaceId: secondWorkspace.id,
      userId: actor.id,
      role: 'member',
    },
  });
  const secondProject = await createProject(secondOwner.cookie, secondWorkspace.id);
  const secondPaths = projectPaths(secondWorkspace.id, secondProject.id);
  await http.db.prisma.projectMember.create({
    data: {
      id: randomUUID(),
      projectId: secondProject.id,
      userId: actor.id,
      role: 'member',
      joinedAt: new Date(),
    },
  });
  await createTask(secondPaths, secondOwner.cookie, {
    title: 'Second workspace task',
    assigneeId: actor.id,
  });

  const hiddenOwner = await http.register();
  const hiddenWorkspace = await http.createWorkspace(hiddenOwner.cookie);
  const hiddenProject = await createProject(hiddenOwner.cookie, hiddenWorkspace.id);
  const hiddenStatus = await http.db.prisma.taskStatus.findFirstOrThrow({
    where: { projectId: hiddenProject.id },
    orderBy: { position: 'asc' },
  });
  await http.db.prisma.task.create({
    data: {
      id: randomUUID(),
      projectId: hiddenProject.id,
      statusId: hiddenStatus.id,
      title: 'Inaccessible task',
      createdBy: hiddenOwner.id,
      assigneeId: actor.id,
    },
  });

  const response = await http.request('/my-work/tasks', 'GET', actor.cookie);
  expect(response.status).toBe(200);
  const tasks: MyWorkTaskDto[] = await response.json();
  expect(tasks).toHaveLength(2);
  expect(tasks.map((task) => task.title)).toEqual(
    expect.arrayContaining(['Actor task', 'Second workspace task']),
  );
  expect(tasks.map((task) => task.title)).not.toContain('Inaccessible task');
  expect(tasks.map((task) => task.title)).not.toContain('Colleague task');
  expect(tasks).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        status: expect.objectContaining({ key: 'todo', name: 'Нужно сделать' }),
        workspace: expect.objectContaining({ id: workspace.id, slug: workspace.slug }),
        project: expect.objectContaining({ id: project.id }),
      }),
      expect.objectContaining({
        status: expect.objectContaining({ key: 'todo', name: 'Нужно сделать' }),
        workspace: expect.objectContaining({ id: secondWorkspace.id }),
        project: expect.objectContaining({ id: secondProject.id }),
      }),
    ]),
  );
});

it('copies and moves tasks between owned projects with mapping and reset rules', async () => {
  const owner = await http.register();
  const workspace = await http.createWorkspace(owner.cookie);
  const sourceProject = await createProject(owner.cookie, workspace.id);
  const targetProject = await createProject(owner.cookie, workspace.id);
  const source = projectPaths(workspace.id, sourceProject.id);
  const targetPaths = projectPaths(workspace.id, targetProject.id);
  const sourceBoard = await getBoard(source, owner.cookie);
  const targetBoard = await getBoard(targetPaths, owner.cookie);
  const sourceProgress = columnByKey(sourceBoard, 'inProgress');
  const targetProgress = columnByKey(targetBoard, 'inProgress');
  const designTag = tagByKey(sourceBoard, 'design');

  const customTagResponse = await http.request(source.tags, 'POST', owner.cookie, {
    name: 'Urgent',
  });
  expect(customTagResponse.status).toBe(201);
  const customTag: TaskTagDto = await customTagResponse.json();
  const created = await createTask(source, owner.cookie, {
    title: 'Transfer me',
    description: 'Details to keep',
    statusId: sourceProgress.id,
    priority: 'high',
    assigneeId: owner.id,
    dueDate: '2026-12-31',
    tagIds: [designTag.id, customTag.id],
    checklist: [
      { title: 'First', done: true },
      { title: 'Second', done: false },
    ],
    isBlocked: true,
    blockedReason: 'Waiting for access',
  });
  await http.db.prisma.taskAttachment.create({
    data: {
      id: randomUUID(),
      taskId: created.id,
      uploadedBy: owner.id,
      name: 'spec.txt',
      size: 4,
      mimeType: 'text/plain',
      storageKey: `tasks/${created.id}/${randomUUID()}`,
      createdAt: new Date(),
    },
  });
  const sourceBefore = await getBoard(source, owner.cookie);
  const targetBefore = await getBoard(targetPaths, owner.cookie);

  const copyResponse = await http.request(
    `${source.tasks}/${created.id}/transfer`,
    'POST',
    owner.cookie,
    {
      targetProjectId: targetProject.id,
      copy: true,
    },
  );
  expect(copyResponse.status).toBe(200);
  const copied: TaskDto = await copyResponse.json();
  expect(copied.id).not.toBe(created.id);
  expect(copied).toMatchObject({
    projectId: targetProject.id,
    statusId: targetProgress.id,
    title: 'Transfer me',
    description: 'Details to keep',
    priority: 'high',
    dueDate: '2026-12-31',
    isBlocked: true,
    blockedReason: 'Waiting for access',
    assigneeId: null,
    assignee: null,
    createdBy: owner.id,
    attachments: [],
  });
  expect(copied.tags.map((tag) => tag.name).sort()).toEqual(['Urgent', 'Дизайн'].sort());
  expect(copied.tags.find((tag) => tag.key === 'design')?.id).toBe(
    tagByKey(targetBefore, 'design').id,
  );
  expect(copied.tags.find((tag) => tag.name === 'Urgent')?.id).not.toBe(customTag.id);
  expect(copied.checklist.map(({ title, done }) => ({ title, done }))).toEqual([
    { title: 'First', done: true },
    { title: 'Second', done: false },
  ]);
  expect(copied.checklist.map((item) => item.id)).not.toEqual(
    created.checklist.map((item) => item.id),
  );

  const sourceAfterCopy = await getBoard(source, owner.cookie);
  const targetAfterCopy = await getBoard(targetPaths, owner.cookie);
  expect(sourceAfterCopy.tasks.some((task) => task.id === created.id)).toBe(true);
  expect(sourceAfterCopy.version).toBe(sourceBefore.version);
  expect(targetAfterCopy.version).toBe(targetBefore.version + 1);
  expect(targetAfterCopy.tasks.find((task) => task.id === copied.id)).toBeDefined();
  expect(targetAfterCopy.tags.some((tag) => tag.key === null && tag.name === 'Urgent')).toBe(true);
  expect(await http.db.prisma.taskHistory.count({ where: { taskId: copied.id } })).toBe(1);

  const moveResponse = await http.request(
    `${source.tasks}/${created.id}/transfer`,
    'POST',
    owner.cookie,
    {
      targetProjectId: targetProject.id,
    },
  );
  expect(moveResponse.status).toBe(200);
  const moved: TaskDto = await moveResponse.json();
  expect(moved).toMatchObject({
    id: created.id,
    projectId: targetProject.id,
    statusId: targetProgress.id,
    assigneeId: null,
    assignee: null,
    title: 'Transfer me',
  });
  expect(moved.attachments).toHaveLength(1);
  expect(moved.attachments[0].name).toBe('spec.txt');
  expect(moved.checklist.map((item) => item.id)).toEqual(created.checklist.map((item) => item.id));
  expect(moved.tags.find((tag) => tag.key === 'design')?.id).toBe(
    tagByKey(targetAfterCopy, 'design').id,
  );

  const sourceAfterMove = await getBoard(source, owner.cookie);
  const targetAfterMove = await getBoard(targetPaths, owner.cookie);
  expect(sourceAfterMove.tasks.some((task) => task.id === created.id)).toBe(false);
  expect(targetAfterMove.tasks.some((task) => task.id === created.id)).toBe(true);
  expect(sourceAfterMove.version).toBe(sourceAfterCopy.version + 1);
  expect(targetAfterMove.version).toBe(targetAfterCopy.version + 1);

  const history = await http.db.prisma.taskHistory.findMany({
    where: { taskId: created.id },
    select: { fieldName: true, oldValue: true, newValue: true },
  });
  expect(history).toEqual(
    expect.arrayContaining([
      { fieldName: 'projectId', oldValue: sourceProject.id, newValue: targetProject.id },
      { fieldName: 'statusId', oldValue: sourceProgress.id, newValue: targetProgress.id },
      { fieldName: 'assigneeId', oldValue: owner.id, newValue: null },
    ]),
  );
});

it('rejects invalid task transfer targets', async () => {
  const owner = await http.register();
  const admin = await http.register();
  const workspace = await http.createWorkspace(owner.cookie);
  await http.db.prisma.workspaceMember.create({
    data: { id: randomUUID(), workspaceId: workspace.id, userId: admin.id, role: 'admin' },
  });
  const sourceProject = await createProject(owner.cookie, workspace.id);
  const source = projectPaths(workspace.id, sourceProject.id);
  const task = await createTask(source, owner.cookie, { title: 'Stays here' });
  const foreignProject = await createProject(admin.cookie, workspace.id);
  const archivedProject = await createProject(owner.cookie, workspace.id);
  const archiveResponse = await http.request(
    `/workspaces/${workspace.id}/projects/${archivedProject.id}/archive`,
    'POST',
    owner.cookie,
  );
  expect(archiveResponse.status).toBe(200);

  const toForeign = await http.request(
    `${source.tasks}/${task.id}/transfer`,
    'POST',
    owner.cookie,
    {
      targetProjectId: foreignProject.id,
    },
  );
  expect(toForeign.status).toBe(404);
  const toArchived = await http.request(
    `${source.tasks}/${task.id}/transfer`,
    'POST',
    owner.cookie,
    {
      targetProjectId: archivedProject.id,
    },
  );
  expect(toArchived.status).toBe(409);
  const toSame = await http.request(`${source.tasks}/${task.id}/transfer`, 'POST', owner.cookie, {
    targetProjectId: sourceProject.id,
  });
  expect(toSame.status).toBe(400);
  const missing = await http.request(`${source.tasks}/${task.id}/transfer`, 'POST', owner.cookie, {
    targetProjectId: randomUUID(),
  });
  expect(missing.status).toBe(404);
  expect((await getBoard(source, owner.cookie)).tasks.some((item) => item.id === task.id)).toBe(
    true,
  );
});

it('filters, sorts and paginates board tasks on the server', async () => {
  const { owner, workspace, project, paths } = await setupProject();
  const teammate = await http.register();
  await http.db.prisma.workspaceMember.create({
    data: { id: randomUUID(), workspaceId: workspace.id, userId: teammate.id },
  });
  await http.db.prisma.projectMember.create({
    data: {
      id: randomUUID(),
      projectId: project.id,
      userId: teammate.id,
      role: 'member',
      joinedAt: new Date(),
    },
  });
  const board = await getBoard(paths, owner.cookie);
  const todo = columnByKey(board, 'todo');
  const design = tagByKey(board, 'design');
  const frontend = tagByKey(board, 'frontend');
  const backend = tagByKey(board, 'backend');
  const today = new Date();
  const dateFromToday = (days: number) => {
    const date = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + days),
    );
    return date.toISOString().slice(0, 10);
  };

  const createFilteredTask = (body: object) =>
    createTask(paths, owner.cookie, { statusId: todo.id, ...body });
  await createFilteredTask({
    title: 'Alpha bug',
    priority: 'high',
    assigneeId: owner.id,
    dueDate: dateFromToday(-1),
    tagIds: [design.id],
  });
  await createFilteredTask({
    title: 'Beta feature',
    priority: 'medium',
    assigneeId: teammate.id,
    dueDate: dateFromToday(0),
    tagIds: [frontend.id],
  });
  await createFilteredTask({
    title: 'Gamma bug',
    priority: 'low',
    assigneeId: owner.id,
    dueDate: dateFromToday(3),
    tagIds: [backend.id],
  });
  await createFilteredTask({
    title: 'Delta bug',
    priority: 'high',
    assigneeId: teammate.id,
    dueDate: dateFromToday(10),
  });
  await createFilteredTask({
    title: 'Epsilon docs',
    priority: 'medium',
    tagIds: [design.id, frontend.id],
  });
  await createFilteredTask({
    title: 'Zeta bug',
    priority: 'low',
  });

  const queryBoard = async (params: Record<string, string>) => {
    const response = await http.request(
      `${paths.board}?${new URLSearchParams(params).toString()}`,
      'GET',
      owner.cookie,
    );
    expect(response.status).toBe(200);
    return (await response.json()) as BoardDto;
  };
  const titles = (result: BoardDto) => result.tasks.map((task) => task.title).sort();

  const unfiltered = await getBoard(paths, owner.cookie);
  expect(unfiltered).toMatchObject({ total: 6, page: 1, pageSize: 50, totalPages: 1 });
  expect(titles(unfiltered)).toEqual(
    ['Alpha bug', 'Beta feature', 'Delta bug', 'Epsilon docs', 'Gamma bug', 'Zeta bug'].sort(),
  );
  expect(titles(await queryBoard({ search: 'BUG' }))).toEqual(
    ['Alpha bug', 'Delta bug', 'Gamma bug', 'Zeta bug'].sort(),
  );
  expect(titles(await queryBoard({ assignees: owner.id }))).toEqual(
    ['Alpha bug', 'Gamma bug'].sort(),
  );
  expect(titles(await queryBoard({ assignees: '__unassigned__' }))).toEqual(
    ['Epsilon docs', 'Zeta bug'].sort(),
  );
  expect(titles(await queryBoard({ assignees: `${owner.id},__unassigned__` }))).toEqual(
    ['Alpha bug', 'Epsilon docs', 'Gamma bug', 'Zeta bug'].sort(),
  );
  expect(titles(await queryBoard({ priorities: 'high' }))).toEqual(
    ['Alpha bug', 'Delta bug'].sort(),
  );
  expect(titles(await queryBoard({ tags: design.id }))).toEqual(
    ['Alpha bug', 'Epsilon docs'].sort(),
  );
  expect(titles(await queryBoard({ dueDates: 'overdue' }))).toEqual(['Alpha bug']);
  expect(titles(await queryBoard({ dueDates: 'today' }))).toEqual(['Beta feature']);
  expect(titles(await queryBoard({ dueDates: 'week' }))).toEqual(['Gamma bug']);
  expect(titles(await queryBoard({ dueDates: 'later' }))).toEqual(['Delta bug']);
  expect(titles(await queryBoard({ dueDates: 'none' }))).toEqual(
    ['Epsilon docs', 'Zeta bug'].sort(),
  );
  expect(
    titles(
      await queryBoard({
        search: 'bug',
        assignees: teammate.id,
        priorities: 'high',
      }),
    ),
  ).toEqual(['Delta bug']);

  const titleAsc = await queryBoard({ sort: 'title', order: 'asc', pageSize: '100' });
  expect(titleAsc.tasks.map((task) => task.title)).toEqual([
    'Alpha bug',
    'Beta feature',
    'Delta bug',
    'Epsilon docs',
    'Gamma bug',
    'Zeta bug',
  ]);
  const titleDesc = await queryBoard({ sort: 'title', order: 'desc', pageSize: '100' });
  expect(titleDesc.tasks.map((task) => task.title)).toEqual([
    'Zeta bug',
    'Gamma bug',
    'Epsilon docs',
    'Delta bug',
    'Beta feature',
    'Alpha bug',
  ]);
  const priorityDesc = await queryBoard({ sort: 'priority', order: 'desc', pageSize: '100' });
  expect(priorityDesc.tasks.map((task) => task.priority)).toEqual([
    'high',
    'high',
    'medium',
    'medium',
    'low',
    'low',
  ]);

  const secondPage = await queryBoard({
    sort: 'position',
    order: 'asc',
    page: '2',
    pageSize: '2',
  });
  expect(secondPage).toMatchObject({ total: 6, page: 2, pageSize: 2, totalPages: 3 });
  expect(secondPage.tasks.map((task) => task.id)).toEqual(
    unfiltered.tasks.slice(2, 4).map((task) => task.id),
  );
  const filteredPage = await queryBoard({ search: 'bug', pageSize: '2', page: '1' });
  expect(filteredPage).toMatchObject({ total: 4, page: 1, pageSize: 2, totalPages: 2 });
  expect(filteredPage.tasks).toHaveLength(2);

  const invalidPriority = await http.request(
    `${paths.board}?priorities=urgent`,
    'GET',
    owner.cookie,
  );
  expect(invalidPriority.status).toBe(400);
  const invalidPageSize = await http.request(`${paths.board}?pageSize=101`, 'GET', owner.cookie);
  expect(invalidPageSize.status).toBe(400);
});

it('exports the tasks and My Work API for client generation', () => {
  const document = createOpenApiDocument(http.app);
  const operations = [
    [
      '/workspaces/{workspaceId}/projects/{projectId}/board',
      'get',
      'TasksBoard',
      ['200', '400', '401', '404'],
    ],
    [
      '/workspaces/{workspaceId}/projects/{projectId}/tags',
      'get',
      'TasksListTags',
      ['200', '400', '401', '404'],
    ],
    [
      '/workspaces/{workspaceId}/projects/{projectId}/tags',
      'post',
      'TasksCreateTag',
      ['201', '400', '401', '403', '404', '409'],
    ],
    [
      '/workspaces/{workspaceId}/projects/{projectId}/tasks',
      'post',
      'TasksCreateTask',
      ['201', '400', '401', '403', '404', '409'],
    ],
    [
      '/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}',
      'patch',
      'TasksUpdateTask',
      ['200', '400', '401', '403', '404', '409'],
    ],
    [
      '/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/move',
      'post',
      'TasksMoveTask',
      ['200', '400', '401', '403', '404', '409'],
    ],
    [
      '/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/transfer',
      'post',
      'TasksTransferTask',
      ['200', '400', '401', '403', '404', '409'],
    ],
    [
      '/workspaces/{workspaceId}/projects/{projectId}/columns',
      'put',
      'TasksUpdateColumns',
      ['200', '400', '401', '403', '404', '409'],
    ],
    [
      '/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/attachments',
      'post',
      'TasksUploadAttachment',
      ['201', '400', '401', '403', '404', '409', '413'],
    ],
    [
      '/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/attachments/{attachmentId}',
      'get',
      'TasksDownloadAttachment',
      ['200', '400', '401', '404'],
    ],
    [
      '/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/attachments/{attachmentId}',
      'delete',
      'TasksRemoveAttachment',
      ['204', '400', '401', '403', '404'],
    ],
    ['/my-work/tasks', 'get', 'MyWorkList', ['200', '401']],
  ] as const;

  for (const [path, method, operationId, statuses] of operations) {
    const operation = document.paths[path]?.[method];
    expect(operation).toMatchObject({
      operationId,
      tags: ['tasks'],
      security: [{ [AUTH_ACCESS_COOKIE]: [] }],
    });
    expect(Object.keys(operation?.responses ?? {}).sort()).toEqual([...statuses].sort());
  }
  expect(document.components?.schemas?.TaskDto).toHaveProperty('properties.checklist');
  expect(document.components?.schemas?.BoardDto).toHaveProperty('properties.version');
  expect(document.components?.schemas?.BoardDto).toHaveProperty('properties.total');
  expect(document.components?.schemas?.BoardDto).toHaveProperty('properties.totalPages');
  expect(document.components?.schemas?.MyWorkTaskDto).toHaveProperty('properties.status');
  const boardParameters = document.paths[
    '/workspaces/{workspaceId}/projects/{projectId}/board'
  ]?.get?.parameters?.map((parameter) => ('name' in parameter ? parameter.name : ''));
  expect(boardParameters).toEqual(expect.arrayContaining(['search', 'assignees', 'sort', 'page']));
});
