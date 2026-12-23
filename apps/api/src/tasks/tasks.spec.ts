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
  expect(document.components?.schemas?.MyWorkTaskDto).toHaveProperty('properties.status');
});
