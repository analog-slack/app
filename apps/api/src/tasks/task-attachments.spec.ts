import { randomUUID } from 'node:crypto';

import { StorageService } from '../storage.service';
import { openWorkspaceHttp } from '../workspaces/testing/workspaces-http';
import type { BoardDto, TaskAttachmentDto, TaskDto } from './tasks.dto';

jest.setTimeout(60_000);

class MemoryStorageService extends StorageService {
  readonly files = new Map<string, { body: Buffer; contentType: string }>();

  override async upload(key: string, body: Buffer, contentType: string) {
    this.files.set(key, { body: Buffer.from(body), contentType });
    return key;
  }

  override async read(key: string): Promise<Uint8Array> {
    const file = this.files.get(key);
    if (!file) throw new Error('Stored file not found');
    return file.body;
  }

  override async remove(key: string) {
    this.files.delete(key);
  }
}

const storage = new MemoryStorageService();
let http: Awaited<ReturnType<typeof openWorkspaceHttp>>;

beforeAll(async () => {
  http = await openWorkspaceHttp({ storage });
});

afterAll(async () => {
  await http?.close();
});

async function setupTask() {
  const owner = await http.register();
  const workspace = await http.createWorkspace(owner.cookie);
  const projectResponse = await http.request(
    `/workspaces/${workspace.id}/projects`,
    'POST',
    owner.cookie,
    { name: `Project ${randomUUID()}` },
  );
  expect(projectResponse.status).toBe(201);
  const project: { id: string } = await projectResponse.json();
  const base = `/workspaces/${workspace.id}/projects/${project.id}`;
  const boardResponse = await http.request(`${base}/board`, 'GET', owner.cookie);
  expect(boardResponse.status).toBe(200);
  const board: BoardDto = await boardResponse.json();
  const status = board.columns.find((column) => column.key === 'todo');
  if (!status) throw new Error('Todo column not found');
  const taskResponse = await http.request(`${base}/tasks`, 'POST', owner.cookie, {
    title: 'Task with files',
    statusId: status.id,
  });
  expect(taskResponse.status).toBe(201);
  const task: TaskDto = await taskResponse.json();
  return { owner, workspace, project, base, task };
}

it('uploads, lists, downloads and deletes a task attachment', async () => {
  const { owner, workspace, project, base, task } = await setupTask();
  const origin = await http.app.getUrl();
  const form = new FormData();
  form.append('file', new Blob(['hello'], { type: 'text/plain' }), 'brief.txt');

  const upload = await fetch(
    `${origin}/workspaces/${workspace.id}/projects/${project.id}/tasks/${task.id}/attachments`,
    {
      method: 'POST',
      headers: { cookie: owner.cookie },
      body: form,
    },
  );
  expect(upload.status).toBe(201);
  const attachment: TaskAttachmentDto = await upload.json();
  expect(attachment).toMatchObject({
    name: 'brief.txt',
    size: 5,
    mimeType: 'text/plain',
    uploadedBy: owner.id,
  });
  expect(storage.files.size).toBe(1);

  const boardResponse = await http.request(`${base}/board`, 'GET', owner.cookie);
  const board: BoardDto = await boardResponse.json();
  expect(board.tasks.find((item) => item.id === task.id)?.attachments).toEqual([attachment]);
  expect(board.version).toBe(3);

  const downloadPath = `${base}/tasks/${task.id}/attachments/${attachment.id}`;
  const download = await http.request(downloadPath, 'GET', owner.cookie);
  expect(download.status).toBe(200);
  expect(await download.text()).toBe('hello');
  expect(download.headers.get('content-disposition')).toContain('brief.txt');

  const outsider = await http.register();
  expect((await http.request(downloadPath, 'GET', outsider.cookie)).status).toBe(404);

  const remove = await http.request(downloadPath, 'DELETE', owner.cookie);
  expect(remove.status).toBe(204);
  expect(storage.files.size).toBe(0);
  expect((await http.request(downloadPath, 'GET', owner.cookie)).status).toBe(404);
});

it('rejects an upload without a file', async () => {
  const { owner, workspace, project, base, task } = await setupTask();
  const origin = await http.app.getUrl();
  const upload = await fetch(
    `${origin}/workspaces/${workspace.id}/projects/${project.id}/tasks/${task.id}/attachments`,
    {
      method: 'POST',
      headers: { cookie: owner.cookie },
      body: new FormData(),
    },
  );

  expect(upload.status).toBe(400);
  expect(storage.files.size).toBe(0);
  const board = await http.request(`${base}/board`, 'GET', owner.cookie);
  const snapshot: BoardDto = await board.json();
  expect(snapshot.tasks.find((item) => item.id === task.id)?.attachments).toEqual([]);
});
