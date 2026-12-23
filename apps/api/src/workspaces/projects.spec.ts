import { randomUUID } from 'node:crypto';

import { AUTH_ACCESS_COOKIE } from '@app/shared';

import { createOpenApiDocument } from '../openapi';
import { openWorkspaceHttp } from './testing/workspaces-http';

jest.setTimeout(60_000);

let http: Awaited<ReturnType<typeof openWorkspaceHttp>>;

beforeAll(async () => {
  http = await openWorkspaceHttp();
});
afterAll(async () => {
  await http?.close();
});

interface ProjectApi {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  ownerId: string;
  role: 'owner' | 'admin' | 'member';
  createdAt: string | null;
  updatedAt: string | null;
  archivedAt: string | null;
}

interface BoardApi {
  version: number;
  columns: { id: string; key: string | null; name: string }[];
  tasks: { id: string; title: string }[];
}

function projectBase(workspaceId: string, projectId: string) {
  return `/workspaces/${workspaceId}/projects/${projectId}`;
}

async function addWorkspaceMember(
  workspaceId: string,
  userId: string,
  role: 'admin' | 'member' = 'member',
) {
  await http.db.prisma.workspaceMember.create({
    data: { id: randomUUID(), workspaceId, userId, role, joinedAt: new Date() },
  });
}

async function createProject(cookie: string, workspaceId: string, name = 'Project') {
  const response = await http.request(`/workspaces/${workspaceId}/projects`, 'POST', cookie, {
    name,
  });
  expect(response.status).toBe(201);
  return (await response.json()) as ProjectApi;
}

async function addProjectMember(
  cookie: string,
  workspaceId: string,
  projectId: string,
  userId: string,
  role: 'admin' | 'member' = 'member',
) {
  const response = await http.request(
    `${projectBase(workspaceId, projectId)}/members`,
    'POST',
    cookie,
    { userId, role },
  );
  expect(response.status).toBe(201);
  return (await response.json()) as { userId: string; role: string };
}

async function getBoard(cookie: string, workspaceId: string, projectId: string) {
  const response = await http.request(
    `${projectBase(workspaceId, projectId)}/board`,
    'GET',
    cookie,
  );
  expect(response.status).toBe(200);
  return (await response.json()) as BoardApi;
}

it('exports the project API for client generation', () => {
  const document = createOpenApiDocument(http.app);
  const operations = [
    [
      '/workspaces/{workspaceId}/projects/{projectId}',
      'get',
      'ProjectsGetProject',
      ['200', '401', '404'],
    ],
    [
      '/workspaces/{workspaceId}/projects/{projectId}',
      'patch',
      'ProjectsUpdateProject',
      ['200', '400', '401', '403', '404', '409'],
    ],
    [
      '/workspaces/{workspaceId}/projects/{projectId}',
      'delete',
      'ProjectsDeleteProject',
      ['204', '401', '403', '404', '409'],
    ],
    [
      '/workspaces/{workspaceId}/projects/{projectId}/archive',
      'post',
      'ProjectsArchiveProject',
      ['200', '401', '403', '404'],
    ],
    [
      '/workspaces/{workspaceId}/projects/{projectId}/unarchive',
      'post',
      'ProjectsUnarchiveProject',
      ['200', '401', '403', '404'],
    ],
    [
      '/workspaces/{workspaceId}/projects/{projectId}/members',
      'get',
      'ProjectsListMembers',
      ['200', '401', '404'],
    ],
    [
      '/workspaces/{workspaceId}/projects/{projectId}/members',
      'post',
      'ProjectsAddMember',
      ['201', '400', '401', '403', '404', '409'],
    ],
    [
      '/workspaces/{workspaceId}/projects/{projectId}/members/{userId}',
      'patch',
      'ProjectsUpdateMemberRole',
      ['200', '400', '401', '403', '404', '409'],
    ],
    [
      '/workspaces/{workspaceId}/projects/{projectId}/members/{userId}',
      'delete',
      'ProjectsRemoveMember',
      ['204', '401', '403', '404', '409'],
    ],
    [
      '/workspaces/{workspaceId}/projects/{projectId}/ownership/transfer',
      'post',
      'ProjectsTransferOwnership',
      ['200', '400', '401', '403', '404', '409'],
    ],
    ['/projects/owned', 'get', 'ProjectsListOwnedProjects', ['200', '401']],
  ] as const;

  for (const [path, method, operationId, statuses] of operations) {
    const operation = document.paths[path]?.[method];
    expect(operation).toMatchObject({
      operationId,
      tags: ['projects'],
      security: [{ [AUTH_ACCESS_COOKIE]: [] }],
    });
    expect(Object.keys(operation?.responses ?? {}).sort()).toEqual([...statuses].sort());
  }

  const schemas = document.components?.schemas;
  expect(schemas?.WorkspaceProjectDto).toMatchObject({
    properties: {
      ownerId: { type: 'string', format: 'uuid' },
      role: { enum: ['owner', 'admin', 'member'] },
      archivedAt: { nullable: true },
      updatedAt: { nullable: true },
    },
  });
  expect(schemas?.ProjectMemberDto).toHaveProperty('properties.role.enum', [
    'owner',
    'admin',
    'member',
  ]);
});

it('keeps a project private and enforces project member roles', async () => {
  const workspaceOwner = await http.register();
  const projectOwner = await http.register();
  const member = await http.register();
  const secondMember = await http.register();
  const outsider = await http.register();
  const workspace = await http.createWorkspace(workspaceOwner.cookie);
  await addWorkspaceMember(workspace.id, projectOwner.id, 'admin');
  await addWorkspaceMember(workspace.id, member.id);
  await addWorkspaceMember(workspace.id, secondMember.id);

  const createByMember = await http.request(
    `/workspaces/${workspace.id}/projects`,
    'POST',
    member.cookie,
    { name: 'Member project' },
  );
  expect(createByMember.status).toBe(403);

  const project = await createProject(projectOwner.cookie, workspace.id, '  Private  ');
  expect(project).toMatchObject({
    name: 'Private',
    ownerId: projectOwner.id,
    role: 'owner',
    archivedAt: null,
  });
  const base = projectBase(workspace.id, project.id);

  expect(
    await (
      await http.request(`/workspaces/${workspace.id}/projects`, 'GET', workspaceOwner.cookie)
    ).json(),
  ).toEqual([]);
  expect((await http.request(base, 'GET', workspaceOwner.cookie)).status).toBe(404);
  expect(
    await (await http.request(`/workspaces/${workspace.id}/projects`, 'GET', member.cookie)).json(),
  ).toEqual([]);
  expect((await http.request(base, 'GET', member.cookie)).status).toBe(404);
  expect((await http.request(`${base}/board`, 'GET', member.cookie)).status).toBe(404);
  expect((await http.request('/projects/owned', 'GET', projectOwner.cookie)).status).toBe(200);

  const addOutsider = await http.request(`${base}/members`, 'POST', projectOwner.cookie, {
    userId: outsider.id,
    role: 'member',
  });
  expect(addOutsider.status).toBe(400);

  await addProjectMember(projectOwner.cookie, workspace.id, project.id, workspaceOwner.id, 'admin');
  await addProjectMember(projectOwner.cookie, workspace.id, project.id, member.id, 'member');
  const duplicate = await http.request(`${base}/members`, 'POST', projectOwner.cookie, {
    userId: member.id,
    role: 'member',
  });
  expect(duplicate.status).toBe(409);
  expect(
    await (await http.request(`${base}/members`, 'GET', workspaceOwner.cookie)).json(),
  ).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ userId: projectOwner.id, role: 'owner' }),
      expect.objectContaining({ userId: workspaceOwner.id, role: 'admin' }),
      expect.objectContaining({ userId: member.id, role: 'member' }),
    ]),
  );
  expect(await (await http.request(base, 'GET', member.cookie)).json()).toMatchObject({
    ownerId: projectOwner.id,
    role: 'member',
  });

  const memberUpdate = await http.request(base, 'PATCH', member.cookie, { name: 'Hack' });
  expect(memberUpdate.status).toBe(403);
  const memberTag = await http.request(`${base}/tags`, 'POST', member.cookie, { name: 'QA' });
  expect(memberTag.status).toBe(403);
  const board = await getBoard(projectOwner.cookie, workspace.id, project.id);
  const memberColumns = await http.request(`${base}/columns`, 'PUT', member.cookie, {
    columns: board.columns.map((column) => ({ id: column.id, title: column.name })),
  });
  expect(memberColumns.status).toBe(403);
  const memberAdd = await http.request(`${base}/members`, 'POST', member.cookie, {
    userId: secondMember.id,
    role: 'member',
  });
  expect(memberAdd.status).toBe(403);

  const updated = await http.request(base, 'PATCH', workspaceOwner.cookie, {
    name: '  Renamed  ',
    description: '  New description  ',
  });
  expect(updated.status).toBe(200);
  expect(await updated.json()).toMatchObject({
    name: 'Renamed',
    description: 'New description',
    role: 'admin',
  });

  const adminAddsAdmin = await http.request(`${base}/members`, 'POST', workspaceOwner.cookie, {
    userId: secondMember.id,
    role: 'admin',
  });
  expect(adminAddsAdmin.status).toBe(403);
  await addProjectMember(projectOwner.cookie, workspace.id, project.id, secondMember.id, 'admin');

  const adminDemotes = await http.request(
    `${base}/members/${secondMember.id}`,
    'PATCH',
    workspaceOwner.cookie,
    {
      role: 'member',
    },
  );
  expect(adminDemotes.status).toBe(403);
  const adminRemovesAdmin = await http.request(
    `${base}/members/${secondMember.id}`,
    'DELETE',
    workspaceOwner.cookie,
  );
  expect(adminRemovesAdmin.status).toBe(403);
  const ownerDemotes = await http.request(
    `${base}/members/${secondMember.id}`,
    'PATCH',
    projectOwner.cookie,
    {
      role: 'member',
    },
  );
  expect(ownerDemotes.status).toBe(200);
  expect(await ownerDemotes.json()).toMatchObject({ userId: secondMember.id, role: 'member' });
  const adminRemovesMember = await http.request(
    `${base}/members/${secondMember.id}`,
    'DELETE',
    workspaceOwner.cookie,
  );
  expect(adminRemovesMember.status).toBe(204);
  expect((await http.request(base, 'GET', secondMember.cookie)).status).toBe(404);

  const memberTask = await http.request(`${base}/tasks`, 'POST', member.cookie, {
    title: 'Member task',
  });
  expect(memberTask.status).toBe(201);
  const memberDelete = await http.request(base, 'DELETE', member.cookie);
  expect(memberDelete.status).toBe(403);
});

it('archives projects as read-only and hides archived tasks from My Work and owned projects', async () => {
  const owner = await http.register();
  const member = await http.register();
  const workspace = await http.createWorkspace(owner.cookie);
  await addWorkspaceMember(workspace.id, member.id);
  const project = await createProject(owner.cookie, workspace.id);
  const base = projectBase(workspace.id, project.id);
  await addProjectMember(owner.cookie, workspace.id, project.id, member.id);

  const board = await getBoard(owner.cookie, workspace.id, project.id);
  const todo = board.columns.find((column) => column.key === 'todo') ?? board.columns[0];
  const taskResponse = await http.request(`${base}/tasks`, 'POST', owner.cookie, {
    title: 'Active task',
    assigneeId: member.id,
    statusId: todo.id,
  });
  expect(taskResponse.status).toBe(201);
  const task: { id: string } = await taskResponse.json();

  const myWorkBefore = (await (
    await http.request('/my-work/tasks', 'GET', member.cookie)
  ).json()) as {
    id: string;
  }[];
  expect(myWorkBefore.map((item) => item.id)).toContain(task.id);
  expect(
    (
      (await (await http.request('/projects/owned', 'GET', owner.cookie)).json()) as {
        id: string;
      }[]
    ).map((item) => item.id),
  ).toContain(project.id);

  expect((await http.request(`${base}/archive`, 'POST', member.cookie)).status).toBe(403);
  const archive = await http.request(`${base}/archive`, 'POST', owner.cookie);
  expect(archive.status).toBe(200);
  expect(await archive.json()).toMatchObject({ archivedAt: expect.any(String) });
  expect((await http.request(`${base}/archive`, 'POST', owner.cookie)).status).toBe(200);

  expect(
    await (await http.request(`/workspaces/${workspace.id}/projects`, 'GET', owner.cookie)).json(),
  ).toEqual([]);
  expect(
    await (
      await http.request(`/workspaces/${workspace.id}/projects?archived=true`, 'GET', owner.cookie)
    ).json(),
  ).toEqual([expect.objectContaining({ id: project.id, archivedAt: expect.any(String) })]);
  expect((await http.request(base, 'GET', member.cookie)).status).toBe(200);
  expect((await http.request(`${base}/board`, 'GET', member.cookie)).status).toBe(200);
  expect(await (await http.request('/my-work/tasks', 'GET', member.cookie)).json()).toEqual([]);
  expect(await (await http.request('/projects/owned', 'GET', owner.cookie)).json()).toEqual([]);

  expect((await http.request(base, 'PATCH', owner.cookie, { name: 'Nope' })).status).toBe(409);
  expect(
    (await http.request(`${base}/tasks`, 'POST', owner.cookie, { title: 'Nope' })).status,
  ).toBe(409);
  expect(
    (await http.request(`${base}/tasks/${task.id}`, 'PATCH', owner.cookie, { title: 'Nope' }))
      .status,
  ).toBe(409);
  expect((await http.request(`${base}/tags`, 'POST', owner.cookie, { name: 'Nope' })).status).toBe(
    409,
  );
  expect(
    (
      await http.request(`${base}/columns`, 'PUT', owner.cookie, {
        columns: board.columns.map((column) => ({ id: column.id, title: column.name })),
      })
    ).status,
  ).toBe(409);
  expect(
    (
      await http.request(`${base}/members`, 'POST', owner.cookie, {
        userId: member.id,
        role: 'member',
      })
    ).status,
  ).toBe(409);

  const unarchive = await http.request(`${base}/unarchive`, 'POST', owner.cookie);
  expect(unarchive.status).toBe(200);
  expect(await unarchive.json()).toMatchObject({ archivedAt: null });
  expect(await (await http.request(base, 'GET', member.cookie)).json()).toMatchObject({
    archivedAt: null,
  });
  expect(
    (
      (await (await http.request('/my-work/tasks', 'GET', member.cookie)).json()) as {
        id: string;
      }[]
    ).map((item) => item.id),
  ).toContain(task.id);
  expect(
    (
      (await (await http.request('/projects/owned', 'GET', owner.cookie)).json()) as {
        id: string;
      }[]
    ).map((item) => item.id),
  ).toContain(project.id);
});

it('transfers project ownership and keeps the previous owner as admin', async () => {
  const owner = await http.register();
  const target = await http.register();
  const outsider = await http.register();
  const workspace = await http.createWorkspace(owner.cookie);
  await addWorkspaceMember(workspace.id, target.id);
  await addWorkspaceMember(workspace.id, outsider.id);
  const project = await createProject(owner.cookie, workspace.id);
  const base = projectBase(workspace.id, project.id);
  await addProjectMember(owner.cookie, workspace.id, project.id, target.id, 'member');
  await addProjectMember(owner.cookie, workspace.id, project.id, outsider.id, 'admin');

  expect(
    (
      await http.request(`${base}/ownership/transfer`, 'POST', target.cookie, {
        userId: outsider.id,
      })
    ).status,
  ).toBe(403);
  const transfer = await http.request(`${base}/ownership/transfer`, 'POST', owner.cookie, {
    userId: target.id,
  });
  expect(transfer.status).toBe(200);
  expect(await transfer.json()).toMatchObject({ ownerId: target.id, role: 'admin' });

  expect(await (await http.request(base, 'GET', target.cookie)).json()).toMatchObject({
    ownerId: target.id,
    role: 'owner',
  });
  expect(await (await http.request(base, 'GET', owner.cookie)).json()).toMatchObject({
    ownerId: target.id,
    role: 'admin',
  });
  const owners = await http.db.prisma.projectMember.findMany({
    where: { projectId: project.id, role: 'owner' },
    select: { userId: true },
  });
  expect(owners).toEqual([{ userId: target.id }]);
  expect(
    (
      await http.request(`${base}/ownership/transfer`, 'POST', owner.cookie, {
        userId: outsider.id,
      })
    ).status,
  ).toBe(403);
});

it('auto-transfers owned projects when a workspace member is removed', async () => {
  const workspaceOwner = await http.register();
  const creator = await http.register();
  const workspace = await http.createWorkspace(workspaceOwner.cookie);
  await addWorkspaceMember(workspace.id, creator.id, 'admin');

  const withAdmin = await createProject(creator.cookie, workspace.id, 'With admin');
  const withoutAdmin = await createProject(creator.cookie, workspace.id, 'Without admin');
  await addProjectMember(creator.cookie, workspace.id, withAdmin.id, workspaceOwner.id, 'admin');

  const remove = await http.request(
    `/workspaces/${workspace.id}/members/${creator.id}`,
    'DELETE',
    workspaceOwner.cookie,
  );
  expect(remove.status).toBe(204);

  expect(
    await http.db.prisma.projectMember.count({
      where: { userId: creator.id, projectId: { in: [withAdmin.id, withoutAdmin.id] } },
    }),
  ).toBe(0);

  for (const project of [withAdmin, withoutAdmin]) {
    const row = await http.db.prisma.project.findUniqueOrThrow({
      where: { id: project.id },
      select: { ownerId: true },
    });
    expect(row.ownerId).toBe(workspaceOwner.id);
    const ownerMembership = await http.db.prisma.projectMember.findUniqueOrThrow({
      where: { projectId_userId: { projectId: project.id, userId: workspaceOwner.id } },
      select: { role: true },
    });
    expect(ownerMembership.role).toBe('owner');
    const owners = await http.db.prisma.projectMember.findMany({
      where: { projectId: project.id, role: 'owner' },
      select: { userId: true },
    });
    expect(owners).toEqual([{ userId: workspaceOwner.id }]);
  }

  expect(
    (await http.request(projectBase(workspace.id, withAdmin.id), 'GET', creator.cookie)).status,
  ).toBe(404);
  const owned = (await (
    await http.request('/projects/owned', 'GET', workspaceOwner.cookie)
  ).json()) as {
    id: string;
  }[];
  expect(owned.map((project) => project.id)).toEqual(
    expect.arrayContaining([withAdmin.id, withoutAdmin.id]),
  );
});
