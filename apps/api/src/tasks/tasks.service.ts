import { randomUUID } from 'node:crypto';

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../prisma.service';
import { ProjectAccessService } from '../projects/project-access.service';
import { StorageService } from '../storage.service';
import { WorkspaceAccessService } from '../workspaces/workspace-access.service';
import { TASK_ATTACHMENT_MAX_BYTES, TASK_ATTACHMENT_MAX_COUNT } from './defaults';
import {
  TASK_PRIORITIES,
  type BoardDto,
  type CreateTaskDto,
  type CreateTaskTagDto,
  type MoveTaskDto,
  type MyWorkTaskDto,
  type TaskAttachmentDto,
  type TaskDto,
  type TaskPriority,
  type TaskStatusDto,
  type TaskTagDto,
  type TaskUserDto,
  type UpdateBoardColumnsDto,
  type UpdateTaskDto,
} from './tasks.dto';

export interface TaskUploadFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const taskUserSelect = {
  id: true,
  username: true,
  avatarUrl: true,
} satisfies Prisma.UserSelect;

const taskInclude = {
  assignee: { select: taskUserSelect },
  creator: { select: taskUserSelect },
  tagLinks: { include: { tag: true } },
  checklist: { orderBy: { position: 'asc' } },
  attachments: { orderBy: { createdAt: 'asc' } },
} satisfies Prisma.TaskInclude;

type TaskRecord = Prisma.TaskGetPayload<{ include: typeof taskInclude }>;

const myWorkInclude = {
  ...taskInclude,
  status: { select: { id: true, key: true, name: true } },
  project: {
    select: {
      id: true,
      name: true,
      workspace: { select: { id: true, name: true, slug: true } },
    },
  },
} satisfies Prisma.TaskInclude;

type MyWorkRecord = Prisma.TaskGetPayload<{ include: typeof myWorkInclude }>;

function normalizeDescription(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeBlockedReason(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : null;
}

function dateOnly(value: Date | null | undefined): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}

function parseDueDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new BadRequestException('Invalid due date');
  }
  return date;
}

function taskPriority(value: string | null | undefined): TaskPriority {
  return TASK_PRIORITIES.find((priority) => priority === value) ?? 'medium';
}

function taskUser(user: { id: string; username: string; avatarUrl: string | null }): TaskUserDto {
  return { id: user.id, username: user.username, avatarUrl: user.avatarUrl };
}

function taskTag(tag: { id: string; key: string | null; name: string }): TaskTagDto {
  return { id: tag.id, key: tag.key, name: tag.name };
}

function taskDto(task: TaskRecord): TaskDto {
  return {
    id: task.id,
    projectId: task.projectId,
    statusId: task.statusId,
    title: task.title,
    description: task.description,
    priority: taskPriority(task.priority),
    dueDate: dateOnly(task.dueDate),
    position: task.position,
    isBlocked: task.isBlocked ?? false,
    blockedReason: task.blockedReason,
    createdBy: task.createdBy,
    assigneeId: task.assigneeId,
    assignee: task.assignee ? taskUser(task.assignee) : null,
    creator: taskUser(task.creator),
    tags: [...task.tagLinks]
      .sort(
        (left, right) =>
          left.tag.position - right.tag.position || left.tag.name.localeCompare(right.tag.name),
      )
      .map((link) => taskTag(link.tag)),
    checklist: task.checklist.map((item) => ({
      id: item.id,
      title: item.title,
      done: item.done,
    })),
    attachments: task.attachments.map((attachment) => ({
      id: attachment.id,
      name: attachment.name,
      size: attachment.size,
      mimeType: attachment.mimeType,
      uploadedBy: attachment.uploadedBy,
      createdAt: attachment.createdAt?.toISOString() ?? null,
    })),
    createdAt: task.createdAt?.toISOString() ?? null,
    updatedAt: task.updatedAt?.toISOString() ?? null,
  };
}

function myWorkTaskDto(task: MyWorkRecord): MyWorkTaskDto {
  return {
    ...taskDto(task),
    status: task.status,
    workspace: task.project.workspace,
    project: { id: task.project.id, name: task.project.name },
  };
}

function attachmentDto(attachment: {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  uploadedBy: string;
  createdAt: Date | null;
}): TaskAttachmentDto {
  return {
    id: attachment.id,
    name: attachment.name,
    size: attachment.size,
    mimeType: attachment.mimeType,
    uploadedBy: attachment.uploadedBy,
    createdAt: attachment.createdAt?.toISOString() ?? null,
  };
}

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: WorkspaceAccessService,
    private readonly projects: ProjectAccessService,
    private readonly storage: StorageService,
  ) {}

  async getBoard(workspaceId: string, projectId: string, actorId: string): Promise<BoardDto> {
    return this.prisma.$transaction(
      async (tx) => {
        const project = await this.requireProject(
          tx,
          workspaceId,
          projectId,
          actorId,
          'member',
          false,
        );
        return this.boardInTransaction(tx, project);
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }

  async listTags(workspaceId: string, projectId: string, actorId: string): Promise<TaskTagDto[]> {
    return this.prisma.$transaction(
      async (tx) => {
        await this.requireProject(tx, workspaceId, projectId, actorId, 'member', false);
        const tags = await tx.taskTag.findMany({
          where: { projectId },
          orderBy: [{ position: 'asc' }, { name: 'asc' }],
        });
        return tags.map(taskTag);
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }

  async createTag(
    workspaceId: string,
    projectId: string,
    actorId: string,
    dto: CreateTaskTagDto,
  ): Promise<TaskTagDto> {
    return this.access.withWorkspaceLock(workspaceId, async (tx) => {
      await this.requireProject(tx, workspaceId, projectId, actorId, 'admin', true);
      const duplicate = await tx.taskTag.findFirst({
        where: {
          projectId,
          name: { equals: dto.name, mode: 'insensitive' },
        },
        select: { id: true },
      });
      if (duplicate) throw new ConflictException('Task tag already exists');

      const last = await tx.taskTag.aggregate({
        where: { projectId },
        _max: { position: true },
      });
      const tag = await tx.taskTag.create({
        data: {
          id: randomUUID(),
          projectId,
          key: null,
          name: dto.name,
          position: (last._max.position ?? -1) + 1,
          createdAt: new Date(),
        },
      });
      await this.bumpBoardVersion(tx, projectId);
      return taskTag(tag);
    });
  }

  async createTask(
    workspaceId: string,
    projectId: string,
    actorId: string,
    dto: CreateTaskDto,
  ): Promise<TaskDto> {
    return this.access.withWorkspaceLock(workspaceId, async (tx) => {
      await this.requireProject(tx, workspaceId, projectId, actorId, 'member', true);
      const status = dto.statusId
        ? await this.requireStatus(tx, projectId, dto.statusId)
        : await this.defaultStatus(tx, projectId);
      const assigneeId = dto.assigneeId ?? null;
      if (assigneeId) await this.validateAssignee(tx, projectId, assigneeId);
      const tagIds = dto.tagIds ? await this.validateTagIds(tx, projectId, dto.tagIds) : [];
      const isBlocked = dto.isBlocked ?? false;
      const blockedReason = this.resolveBlockedReason(isBlocked, dto.blockedReason);
      const now = new Date();
      const taskId = randomUUID();
      const position = await tx.task.count({ where: { projectId, statusId: status.id } });

      await tx.task.create({
        data: {
          id: taskId,
          projectId,
          statusId: status.id,
          title: dto.title,
          description: normalizeDescription(dto.description),
          createdBy: actorId,
          assigneeId,
          priority: dto.priority ?? 'medium',
          dueDate: parseDueDate(dto.dueDate),
          position,
          isBlocked,
          blockedReason,
          createdAt: now,
          updatedAt: now,
        },
        select: { id: true },
      });

      if (dto.checklist?.length) {
        await tx.taskChecklistItem.createMany({
          data: dto.checklist.map((item, index) => ({
            id: randomUUID(),
            taskId,
            title: item.title,
            done: item.done ?? false,
            position: index,
          })),
        });
      }
      if (tagIds.length) {
        await tx.taskTagLink.createMany({
          data: tagIds.map((tagId) => ({ taskId, tagId })),
        });
      }
      await tx.taskHistory.create({
        data: {
          id: randomUUID(),
          taskId,
          changedBy: actorId,
          fieldName: 'created',
          oldValue: null,
          newValue: dto.title,
          createdAt: now,
        },
      });
      await this.bumpBoardVersion(tx, projectId);

      return taskDto(
        await tx.task.findUniqueOrThrow({ where: { id: taskId }, include: taskInclude }),
      );
    });
  }

  async updateTask(
    workspaceId: string,
    projectId: string,
    taskId: string,
    actorId: string,
    dto: UpdateTaskDto,
  ): Promise<TaskDto> {
    return this.access.withWorkspaceLock(workspaceId, async (tx) => {
      await this.requireProject(tx, workspaceId, projectId, actorId, 'member', true);
      const existing = await tx.task.findFirst({
        where: { id: taskId, projectId },
        include: taskInclude,
      });
      if (!existing) throw new NotFoundException('Task not found');

      const nextTitle = dto.title ?? existing.title;
      const nextDescription =
        dto.description !== undefined
          ? normalizeDescription(dto.description)
          : existing.description;
      const nextPriority = dto.priority ?? taskPriority(existing.priority);
      const nextAssigneeId = dto.assigneeId !== undefined ? dto.assigneeId : existing.assigneeId;
      const nextDueDate = dto.dueDate !== undefined ? parseDueDate(dto.dueDate) : existing.dueDate;
      const nextIsBlocked = dto.isBlocked ?? existing.isBlocked ?? false;
      const nextBlockedReason = this.resolveBlockedReason(
        nextIsBlocked,
        dto.blockedReason !== undefined ? dto.blockedReason : existing.blockedReason,
      );
      const targetStatus = dto.statusId
        ? await this.requireStatus(tx, projectId, dto.statusId)
        : null;
      const nextStatusId = targetStatus?.id ?? existing.statusId;
      const nextTagIds =
        dto.tagIds !== undefined && dto.tagIds !== null
          ? await this.validateTagIds(tx, projectId, dto.tagIds)
          : undefined;
      const replaceChecklist = dto.checklist !== undefined && dto.checklist !== null;

      if (nextAssigneeId && dto.assigneeId !== undefined) {
        await this.validateAssignee(tx, projectId, nextAssigneeId);
      }

      const now = new Date();
      await tx.task.update({
        where: { id: taskId },
        data: {
          title: nextTitle,
          description: nextDescription,
          priority: nextPriority,
          assigneeId: nextAssigneeId,
          dueDate: nextDueDate,
          isBlocked: nextIsBlocked,
          blockedReason: nextBlockedReason,
          updatedAt: now,
        },
      });

      if (nextTagIds !== undefined) {
        await tx.taskTagLink.deleteMany({ where: { taskId } });
        if (nextTagIds.length) {
          await tx.taskTagLink.createMany({
            data: nextTagIds.map((tagId) => ({ taskId, tagId })),
          });
        }
      }
      if (replaceChecklist) {
        await tx.taskChecklistItem.deleteMany({ where: { taskId } });
        if (dto.checklist?.length) {
          await tx.taskChecklistItem.createMany({
            data: dto.checklist.map((item, index) => ({
              id: randomUUID(),
              taskId,
              title: item.title,
              done: item.done ?? false,
              position: index,
            })),
          });
        }
      }

      if (targetStatus && targetStatus.id !== existing.statusId) {
        const targetPosition = await tx.task.count({
          where: { projectId, statusId: targetStatus.id, id: { not: taskId } },
        });
        await this.moveTaskRecord(tx, taskId, targetStatus.id, targetPosition, now);
      }

      const history: Prisma.TaskHistoryCreateManyInput[] = [];
      const record = (fieldName: string, oldValue: string | null, newValue: string | null) => {
        if (oldValue !== newValue) {
          history.push({
            id: randomUUID(),
            taskId,
            changedBy: actorId,
            fieldName,
            oldValue,
            newValue,
            createdAt: now,
          });
        }
      };
      record('title', existing.title, nextTitle);
      record('description', existing.description, nextDescription);
      record('priority', taskPriority(existing.priority), nextPriority);
      record('statusId', existing.statusId, nextStatusId);
      record('assigneeId', existing.assigneeId, nextAssigneeId);
      record('dueDate', dateOnly(existing.dueDate), dateOnly(nextDueDate));
      record('isBlocked', String(existing.isBlocked ?? false), String(nextIsBlocked));
      record('blockedReason', existing.blockedReason, nextBlockedReason);
      if (history.length) await tx.taskHistory.createMany({ data: history });

      await this.bumpBoardVersion(tx, projectId);
      return taskDto(
        await tx.task.findUniqueOrThrow({ where: { id: taskId }, include: taskInclude }),
      );
    });
  }

  async moveTask(
    workspaceId: string,
    projectId: string,
    taskId: string,
    actorId: string,
    dto: MoveTaskDto,
  ): Promise<TaskDto> {
    return this.access.withWorkspaceLock(workspaceId, async (tx) => {
      const project = await this.requireProject(
        tx,
        workspaceId,
        projectId,
        actorId,
        'member',
        true,
      );
      if (project.boardVersion !== dto.expectedVersion) {
        throw new ConflictException('Board has been updated; reload the board');
      }
      const existing = await tx.task.findFirst({
        where: { id: taskId, projectId },
        select: { id: true, statusId: true },
      });
      if (!existing) throw new NotFoundException('Task not found');
      const target = await this.requireStatus(tx, projectId, dto.statusId);
      const targetCount = await tx.task.count({
        where: { projectId, statusId: target.id, id: { not: taskId } },
      });
      if (dto.position > targetCount) throw new BadRequestException('Invalid task position');

      const now = new Date();
      await this.moveTaskRecord(tx, taskId, target.id, dto.position, now);
      if (existing.statusId !== target.id) {
        await tx.taskHistory.create({
          data: {
            id: randomUUID(),
            taskId,
            changedBy: actorId,
            fieldName: 'statusId',
            oldValue: existing.statusId,
            newValue: target.id,
            createdAt: now,
          },
        });
      }
      await this.bumpBoardVersion(tx, projectId);
      return taskDto(
        await tx.task.findUniqueOrThrow({ where: { id: taskId }, include: taskInclude }),
      );
    });
  }

  async updateColumns(
    workspaceId: string,
    projectId: string,
    actorId: string,
    dto: UpdateBoardColumnsDto,
  ): Promise<BoardDto> {
    return this.access.withWorkspaceLock(workspaceId, async (tx) => {
      await this.requireProject(tx, workspaceId, projectId, actorId, 'admin', true);
      const statuses = await tx.taskStatus.findMany({
        where: { projectId },
        orderBy: { position: 'asc' },
      });
      const statusById = new Map(statuses.map((status) => [status.id, status]));
      const inputIds = new Set<string>();
      const titles = new Set<string>();
      for (const column of dto.columns) {
        if (column.id) {
          if (inputIds.has(column.id)) throw new BadRequestException('Duplicate column id');
          if (!statusById.has(column.id)) {
            throw new BadRequestException('Column does not belong to project');
          }
          inputIds.add(column.id);
        }
        const normalizedTitle = column.title.toLocaleLowerCase();
        if (titles.has(normalizedTitle)) {
          throw new BadRequestException('Column names must be unique');
        }
        titles.add(normalizedTitle);
      }

      const removedIds = statuses
        .filter((status) => !inputIds.has(status.id))
        .map((status) => status.id);
      for (const statusId of removedIds) {
        const taskCount = await tx.task.count({ where: { projectId, statusId } });
        if (taskCount > 0) throw new ConflictException('Column contains tasks');
      }
      if (removedIds.length) {
        await tx.taskStatus.deleteMany({ where: { projectId, id: { in: removedIds } } });
      }

      const kept = statuses.filter((status) => inputIds.has(status.id));
      const maxPosition = statuses.reduce((max, status) => Math.max(max, status.position), -1);
      for (const [index, status] of kept.entries()) {
        await tx.taskStatus.update({
          where: { id: status.id },
          data: { name: `__tmp_${randomUUID()}`, position: maxPosition + 1000 + index },
        });
      }

      for (const [index, column] of dto.columns.entries()) {
        if (!column.id) {
          await tx.taskStatus.create({
            data: {
              id: randomUUID(),
              projectId,
              key: null,
              name: column.title,
              position: index,
              isDefault: false,
            },
          });
        }
      }
      for (const [index, column] of dto.columns.entries()) {
        if (column.id) {
          await tx.taskStatus.update({
            where: { id: column.id },
            data: { name: column.title, position: index },
          });
        }
      }

      const project = await tx.project.update({
        where: { id: projectId },
        data: { boardVersion: { increment: 1 } },
        select: { id: true, boardVersion: true },
      });
      return this.boardInTransaction(tx, project);
    });
  }

  async getMyWork(actorId: string): Promise<MyWorkTaskDto[]> {
    return this.prisma.$transaction(
      async (tx) => {
        const tasks = await tx.task.findMany({
          where: {
            assigneeId: actorId,
            project: {
              archivedAt: null,
              members: { some: { userId: actorId } },
              workspace: {
                members: { some: { userId: actorId } },
              },
            },
          },
          include: myWorkInclude,
          orderBy: [{ dueDate: { sort: 'asc', nulls: 'last' } }, { createdAt: 'asc' }],
        });
        return tasks.map(myWorkTaskDto);
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }

  async uploadAttachment(
    workspaceId: string,
    projectId: string,
    taskId: string,
    actorId: string,
    file: TaskUploadFile | undefined,
  ): Promise<TaskAttachmentDto> {
    return this.access.withWorkspaceLock(workspaceId, async (tx) => {
      await this.requireProject(tx, workspaceId, projectId, actorId, 'member', true);
      await this.requireTask(tx, projectId, taskId);
      if (!file) throw new BadRequestException('File is required');
      if (file.originalname.length === 0 || file.originalname.length > 255) {
        throw new BadRequestException('Invalid file name');
      }
      if (file.size > TASK_ATTACHMENT_MAX_BYTES) {
        throw new PayloadTooLargeException('File is too large');
      }
      const count = await tx.taskAttachment.count({ where: { taskId } });
      if (count >= TASK_ATTACHMENT_MAX_COUNT) {
        throw new ConflictException('Too many attachments');
      }
      const mimeType = file.mimetype || 'application/octet-stream';
      if (mimeType.length > 255) throw new BadRequestException('Invalid file type');

      const id = randomUUID();
      const storageKey = `tasks/${taskId}/${id}`;
      await this.storage.upload(storageKey, file.buffer, mimeType);
      try {
        const attachment = await tx.taskAttachment.create({
          data: {
            id,
            taskId,
            uploadedBy: actorId,
            name: file.originalname,
            size: file.size,
            mimeType,
            storageKey,
            createdAt: new Date(),
          },
        });
        await this.bumpBoardVersion(tx, projectId);
        return attachmentDto(attachment);
      } catch (error) {
        await this.storage.remove(storageKey).catch(() => undefined);
        throw error;
      }
    });
  }

  async downloadAttachment(
    workspaceId: string,
    projectId: string,
    taskId: string,
    attachmentId: string,
    actorId: string,
  ): Promise<{ attachment: TaskAttachmentDto; data: Buffer }> {
    const attachment = await this.prisma.$transaction(
      async (tx) => {
        await this.requireProject(tx, workspaceId, projectId, actorId, 'member', false);
        await this.requireTask(tx, projectId, taskId);
        const found = await tx.taskAttachment.findFirst({
          where: { id: attachmentId, taskId },
        });
        if (!found) throw new NotFoundException('Attachment not found');
        return found;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
    const data = await this.storage.read(attachment.storageKey);
    return { attachment: attachmentDto(attachment), data: Buffer.from(data) };
  }

  async removeAttachment(
    workspaceId: string,
    projectId: string,
    taskId: string,
    attachmentId: string,
    actorId: string,
  ): Promise<void> {
    await this.access.withWorkspaceLock(workspaceId, async (tx) => {
      await this.requireProject(tx, workspaceId, projectId, actorId, 'member', true);
      await this.requireTask(tx, projectId, taskId);
      const attachment = await tx.taskAttachment.findFirst({
        where: { id: attachmentId, taskId },
      });
      if (!attachment) throw new NotFoundException('Attachment not found');
      await this.storage.remove(attachment.storageKey);
      await tx.taskAttachment.delete({ where: { id: attachment.id } });
      await this.bumpBoardVersion(tx, projectId);
    });
  }

  private async boardInTransaction(
    tx: Prisma.TransactionClient,
    project: { id: string; boardVersion: number },
  ): Promise<BoardDto> {
    const [statuses, tags, tasks] = await Promise.all([
      tx.taskStatus.findMany({
        where: { projectId: project.id },
        orderBy: { position: 'asc' },
      }),
      tx.taskTag.findMany({
        where: { projectId: project.id },
        orderBy: [{ position: 'asc' }, { name: 'asc' }],
      }),
      tx.task.findMany({
        where: { projectId: project.id },
        include: taskInclude,
        orderBy: [{ status: { position: 'asc' } }, { position: 'asc' }, { id: 'asc' }],
      }),
    ]);
    const counts = new Map<string, number>();
    for (const task of tasks) {
      counts.set(task.statusId, (counts.get(task.statusId) ?? 0) + 1);
    }
    return {
      version: project.boardVersion,
      columns: statuses.map<TaskStatusDto>((status) => ({
        id: status.id,
        key: status.key,
        name: status.name,
        position: status.position,
        isDefault: status.isDefault ?? false,
        taskCount: counts.get(status.id) ?? 0,
      })),
      tasks: tasks.map(taskDto),
      tags: tags.map(taskTag),
    };
  }

  private async requireProject(
    tx: Prisma.TransactionClient,
    workspaceId: string,
    projectId: string,
    actorId: string,
    minRole: 'member' | 'admin' | 'owner' = 'member',
    write = false,
  ) {
    const access =
      minRole === 'owner'
        ? this.projects.requireOwner(tx, workspaceId, projectId, actorId, write)
        : minRole === 'admin'
          ? this.projects.requireAdmin(tx, workspaceId, projectId, actorId, write)
          : this.projects.requireMember(tx, workspaceId, projectId, actorId, write);
    return (await access).project;
  }

  private async requireTask(tx: Prisma.TransactionClient, projectId: string, taskId: string) {
    const task = await tx.task.findFirst({
      where: { id: taskId, projectId },
      select: { id: true },
    });
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  private async requireStatus(tx: Prisma.TransactionClient, projectId: string, statusId: string) {
    const status = await tx.taskStatus.findFirst({ where: { id: statusId, projectId } });
    if (!status) throw new BadRequestException('Task status does not belong to project');
    return status;
  }

  private async defaultStatus(tx: Prisma.TransactionClient, projectId: string) {
    const status =
      (await tx.taskStatus.findFirst({
        where: { projectId, isDefault: true },
        orderBy: { position: 'asc' },
      })) ??
      (await tx.taskStatus.findFirst({
        where: { projectId },
        orderBy: { position: 'asc' },
      }));
    if (!status) throw new ConflictException('Project board has no columns');
    return status;
  }

  private async validateAssignee(
    tx: Prisma.TransactionClient,
    projectId: string,
    assigneeId: string,
  ) {
    const membership = await tx.projectMember.findFirst({
      where: {
        projectId,
        userId: assigneeId,
        project: { workspace: { members: { some: { userId: assigneeId } } } },
      },
      select: { id: true },
    });
    if (!membership) throw new BadRequestException('Assignee must be a project member');
  }

  private async validateTagIds(
    tx: Prisma.TransactionClient,
    projectId: string,
    tagIds: string[],
  ): Promise<string[]> {
    const unique = Array.from(new Set(tagIds));
    if (unique.length === 0) return [];
    const count = await tx.taskTag.count({ where: { projectId, id: { in: unique } } });
    if (count !== unique.length) throw new BadRequestException('Unknown task tag');
    return unique;
  }

  private resolveBlockedReason(
    isBlocked: boolean,
    value: string | null | undefined,
  ): string | null {
    if (!isBlocked) return null;
    const reason = normalizeBlockedReason(value);
    if (!reason) throw new BadRequestException('Blocked reason is required');
    return reason;
  }

  private async bumpBoardVersion(tx: Prisma.TransactionClient, projectId: string) {
    await tx.project.update({
      where: { id: projectId },
      data: { boardVersion: { increment: 1 } },
    });
  }

  private async moveTaskRecord(
    tx: Prisma.TransactionClient,
    taskId: string,
    targetStatusId: string,
    targetPosition: number,
    now: Date,
  ) {
    const task = await tx.task.findUniqueOrThrow({
      where: { id: taskId },
      select: { id: true, projectId: true, statusId: true },
    });
    const targetTasks = await tx.task.findMany({
      where: {
        projectId: task.projectId,
        statusId: targetStatusId,
        id: { not: taskId },
      },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
      select: { id: true },
    });
    if (targetPosition < 0 || targetPosition > targetTasks.length) {
      throw new BadRequestException('Invalid task position');
    }

    const orderedTarget = [...targetTasks];
    orderedTarget.splice(targetPosition, 0, { id: taskId });
    for (const [index, item] of orderedTarget.entries()) {
      await tx.task.update({
        where: { id: item.id },
        data: {
          position: index,
          ...(item.id === taskId ? { statusId: targetStatusId, updatedAt: now } : {}),
        },
      });
    }
    if (task.statusId !== targetStatusId) {
      const sourceTasks = await tx.task.findMany({
        where: {
          projectId: task.projectId,
          statusId: task.statusId,
          id: { not: taskId },
        },
        orderBy: [{ position: 'asc' }, { id: 'asc' }],
        select: { id: true },
      });
      for (const [index, item] of sourceTasks.entries()) {
        await tx.task.update({ where: { id: item.id }, data: { position: index } });
      }
    }
  }
}
