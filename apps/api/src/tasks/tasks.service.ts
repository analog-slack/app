import { randomUUID } from 'node:crypto';

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { isUUID } from 'class-validator';

import { PrismaService } from '../prisma.service';
import { ProjectAccessService } from '../projects/project-access.service';
import { StorageService } from '../storage.service';
import { WorkspaceAccessService } from '../workspaces/workspace-access.service';
import { TASK_ATTACHMENT_MAX_BYTES, TASK_ATTACHMENT_MAX_COUNT } from './defaults';
import {
  TASK_DUE_DATE_FILTERS,
  TASK_PRIORITIES,
  type BoardTasksQueryDto,
  type BoardDto,
  type CreateTaskDto,
  type CreateTaskTagDto,
  type MoveTaskDto,
  type MyWorkTaskDto,
  type TaskAttachmentDto,
  type TaskDto,
  type TaskBoardSort,
  type TaskDueDateFilter,
  type TaskPriority,
  type TaskSortOrder,
  type TaskStatusDto,
  type TaskTagDto,
  type TaskUserDto,
  type TransferTaskDto,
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

const UNASSIGNED_ASSIGNEE_FILTER = '__unassigned__';
const TASK_PRIORITY_RANK: Record<TaskPriority, number> = { low: 1, medium: 2, high: 3 };

interface ParsedBoardQuery {
  search?: string;
  assigneeIds: string[];
  includeUnassigned: boolean;
  priorities: TaskPriority[];
  dueDates: TaskDueDateFilter[];
  tagIds: string[];
  sort: TaskBoardSort;
  order: TaskSortOrder;
  page: number;
  pageSize: number;
}

function splitQueryList(value: string | undefined): string[] {
  return value
    ? value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    : [];
}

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

  async getBoard(
    workspaceId: string,
    projectId: string,
    actorId: string,
    query?: BoardTasksQueryDto,
  ): Promise<BoardDto> {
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
        return this.boardInTransaction(tx, project, query);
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

  async transferTask(
    workspaceId: string,
    projectId: string,
    taskId: string,
    actorId: string,
    dto: TransferTaskDto,
  ): Promise<TaskDto> {
    return this.access.withWorkspaceLock(workspaceId, async (tx) => {
      await this.requireProject(tx, workspaceId, projectId, actorId, 'member', true);
      const task = await tx.task.findFirst({
        where: { id: taskId, projectId },
        include: taskInclude,
      });
      if (!task) throw new NotFoundException('Task not found');
      if (dto.targetProjectId === projectId) {
        throw new BadRequestException('Target project must differ from the current project');
      }

      const { project: targetProject } = await this.projects.requireOwnedProject(
        tx,
        dto.targetProjectId,
        actorId,
      );
      const sourceStatus = await tx.taskStatus.findUniqueOrThrow({
        where: { id: task.statusId },
        select: { id: true, key: true, name: true },
      });
      const targetStatus = await this.resolveTransferStatus(tx, targetProject.id, sourceStatus);
      const now = new Date();
      const targetTagIds = await this.resolveTransferTags(tx, task, targetProject.id, now);
      const last = await tx.task.aggregate({
        where: { projectId: targetProject.id, statusId: targetStatus.id },
        _max: { position: true },
      });
      const targetPosition = (last._max.position ?? -1) + 1;

      if (dto.copy) {
        const newTaskId = randomUUID();
        await tx.task.create({
          data: {
            id: newTaskId,
            projectId: targetProject.id,
            statusId: targetStatus.id,
            title: task.title,
            description: task.description,
            createdBy: actorId,
            assigneeId: null,
            priority: task.priority ?? 'medium',
            dueDate: task.dueDate,
            position: targetPosition,
            isBlocked: task.isBlocked ?? false,
            blockedReason: task.blockedReason,
            sourceMessageId: null,
            createdAt: now,
            updatedAt: now,
          },
        });
        if (task.checklist.length) {
          await tx.taskChecklistItem.createMany({
            data: task.checklist.map((item, index) => ({
              id: randomUUID(),
              taskId: newTaskId,
              title: item.title,
              done: item.done,
              position: index,
            })),
          });
        }
        if (targetTagIds.length) {
          await tx.taskTagLink.createMany({
            data: targetTagIds.map((tagId) => ({ taskId: newTaskId, tagId })),
          });
        }
        await tx.taskHistory.create({
          data: {
            id: randomUUID(),
            taskId: newTaskId,
            changedBy: actorId,
            fieldName: 'created',
            oldValue: null,
            newValue: task.title,
            createdAt: now,
          },
        });
        await this.reindexColumn(tx, targetProject.id, targetStatus.id);
        await this.bumpBoardVersion(tx, targetProject.id);
        return taskDto(
          await tx.task.findUniqueOrThrow({ where: { id: newTaskId }, include: taskInclude }),
        );
      }

      const sourceStatusId = task.statusId;
      await tx.task.update({
        where: { id: taskId },
        data: {
          projectId: targetProject.id,
          statusId: targetStatus.id,
          position: targetPosition,
          assigneeId: null,
          sourceMessageId: null,
          updatedAt: now,
        },
      });
      await tx.taskTagLink.deleteMany({ where: { taskId } });
      if (targetTagIds.length) {
        await tx.taskTagLink.createMany({
          data: targetTagIds.map((tagId) => ({ taskId, tagId })),
        });
      }

      const history: Prisma.TaskHistoryCreateManyInput[] = [
        {
          id: randomUUID(),
          taskId,
          changedBy: actorId,
          fieldName: 'projectId',
          oldValue: projectId,
          newValue: targetProject.id,
          createdAt: now,
        },
        {
          id: randomUUID(),
          taskId,
          changedBy: actorId,
          fieldName: 'statusId',
          oldValue: sourceStatusId,
          newValue: targetStatus.id,
          createdAt: now,
        },
      ];
      if (task.assigneeId) {
        history.push({
          id: randomUUID(),
          taskId,
          changedBy: actorId,
          fieldName: 'assigneeId',
          oldValue: task.assigneeId,
          newValue: null,
          createdAt: now,
        });
      }
      await tx.taskHistory.createMany({ data: history });
      await this.reindexColumn(tx, projectId, sourceStatusId);
      await this.reindexColumn(tx, targetProject.id, targetStatus.id);
      await this.bumpBoardVersion(tx, projectId);
      await this.bumpBoardVersion(tx, targetProject.id);
      return taskDto(
        await tx.task.findUniqueOrThrow({ where: { id: taskId }, include: taskInclude }),
      );
    });
  }

  private async resolveTransferStatus(
    tx: Prisma.TransactionClient,
    targetProjectId: string,
    sourceStatus: { key: string | null; name: string },
  ) {
    const statuses = await tx.taskStatus.findMany({
      where: { projectId: targetProjectId },
      orderBy: { position: 'asc' },
    });
    if (!statuses.length) throw new ConflictException('Project board has no columns');
    if (sourceStatus.key) {
      const byKey = statuses.find((status) => status.key === sourceStatus.key);
      if (byKey) return byKey;
    }
    const byName = statuses.find(
      (status) => status.name.toLocaleLowerCase() === sourceStatus.name.toLocaleLowerCase(),
    );
    const fallback = byName ?? statuses.find((status) => status.isDefault) ?? statuses[0];
    if (!fallback) throw new ConflictException('Project board has no columns');
    return fallback;
  }

  private async resolveTransferTags(
    tx: Prisma.TransactionClient,
    task: TaskRecord,
    targetProjectId: string,
    now: Date,
  ): Promise<string[]> {
    const sourceTags = [...task.tagLinks]
      .map((link) => link.tag)
      .sort((left, right) => left.position - right.position || left.name.localeCompare(right.name));
    const targetTags = await tx.taskTag.findMany({ where: { projectId: targetProjectId } });
    let nextPosition = targetTags.reduce((max, tag) => Math.max(max, tag.position), -1) + 1;
    const result: string[] = [];

    for (const sourceTag of sourceTags) {
      let targetTag = sourceTag.key
        ? targetTags.find((tag) => tag.key === sourceTag.key)
        : undefined;
      if (!targetTag) {
        const sourceName = sourceTag.name.toLocaleLowerCase();
        targetTag = targetTags.find((tag) => tag.name.toLocaleLowerCase() === sourceName);
      }
      if (!targetTag) {
        targetTag = await tx.taskTag.create({
          data: {
            id: randomUUID(),
            projectId: targetProjectId,
            key: null,
            name: sourceTag.name,
            position: nextPosition++,
            createdAt: now,
          },
        });
        targetTags.push(targetTag);
      }
      if (!result.includes(targetTag.id)) result.push(targetTag.id);
    }
    return result;
  }

  private async reindexColumn(
    tx: Prisma.TransactionClient,
    projectId: string,
    statusId: string,
  ): Promise<void> {
    const tasks = await tx.task.findMany({
      where: { projectId, statusId },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
      select: { id: true },
    });
    for (const [index, item] of tasks.entries()) {
      await tx.task.update({ where: { id: item.id }, data: { position: index } });
    }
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
    query?: BoardTasksQueryDto,
  ): Promise<BoardDto> {
    const parsed = this.parseBoardQuery(query);
    const where = this.boardWhere(project.id, parsed);
    const [statuses, tags, statusRows, page] = await Promise.all([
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
        select: { statusId: true },
      }),
      this.selectBoardTasks(tx, where, parsed),
    ]);
    const counts = new Map<string, number>();
    for (const row of statusRows) {
      counts.set(row.statusId, (counts.get(row.statusId) ?? 0) + 1);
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
      tasks: page.tasks.map(taskDto),
      tags: tags.map(taskTag),
      total: page.total,
      page: page.page,
      pageSize: page.pageSize,
      totalPages: page.totalPages,
    };
  }

  private parseBoardQuery(query?: BoardTasksQueryDto): ParsedBoardQuery {
    const assigneeTokens = splitQueryList(query?.assignees);
    const includeUnassigned = assigneeTokens.includes(UNASSIGNED_ASSIGNEE_FILTER);
    const assigneeIds = Array.from(
      new Set(assigneeTokens.filter((token) => token !== UNASSIGNED_ASSIGNEE_FILTER)),
    );
    if (assigneeIds.some((token) => !isUUID(token))) {
      throw new BadRequestException('Invalid assignee filter');
    }

    const tagIds = Array.from(new Set(splitQueryList(query?.tags)));
    if (tagIds.some((token) => !isUUID(token))) {
      throw new BadRequestException('Invalid tag filter');
    }

    return {
      search: query?.search?.trim() || undefined,
      assigneeIds,
      includeUnassigned,
      priorities: this.parseChoiceList(query?.priorities, TASK_PRIORITIES, 'priority'),
      dueDates: this.parseChoiceList(query?.dueDates, TASK_DUE_DATE_FILTERS, 'due date'),
      tagIds,
      sort: query?.sort ?? 'position',
      order: query?.order ?? 'asc',
      page: query?.page ?? 1,
      pageSize: query?.pageSize ?? 50,
    };
  }

  private parseChoiceList<T extends string>(
    value: string | undefined,
    allowed: readonly T[],
    label: string,
  ): T[] {
    const result: T[] = [];
    for (const token of splitQueryList(value)) {
      const match = allowed.find((item) => item === token);
      if (!match) throw new BadRequestException(`Invalid ${label} filter`);
      if (!result.includes(match)) result.push(match);
    }
    return result;
  }

  private boardWhere(projectId: string, query: ParsedBoardQuery): Prisma.TaskWhereInput {
    const conditions: Prisma.TaskWhereInput[] = [];
    if (query.search) {
      conditions.push({ title: { contains: query.search, mode: 'insensitive' } });
    }
    if (query.assigneeIds.length || query.includeUnassigned) {
      const assigneeConditions: Prisma.TaskWhereInput[] = [];
      if (query.assigneeIds.length)
        assigneeConditions.push({ assigneeId: { in: query.assigneeIds } });
      if (query.includeUnassigned) assigneeConditions.push({ assigneeId: null });
      conditions.push({ OR: assigneeConditions });
    }
    if (query.priorities.length) {
      conditions.push({ priority: { in: query.priorities } });
    }
    if (query.tagIds.length) {
      conditions.push({ tagLinks: { some: { tagId: { in: query.tagIds } } } });
    }
    if (query.dueDates.length) {
      const now = new Date();
      const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
      const weekEnd = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
      const dueConditions: Prisma.TaskWhereInput[] = [];
      for (const filter of query.dueDates) {
        switch (filter) {
          case 'overdue':
            dueConditions.push({ dueDate: { lt: today } });
            break;
          case 'today':
            dueConditions.push({ dueDate: { equals: today } });
            break;
          case 'week':
            dueConditions.push({ dueDate: { gt: today, lte: weekEnd } });
            break;
          case 'later':
            dueConditions.push({ dueDate: { gt: weekEnd } });
            break;
          case 'none':
            dueConditions.push({ dueDate: null });
            break;
        }
      }
      conditions.push({ OR: dueConditions });
    }
    return conditions.length ? { projectId, AND: conditions } : { projectId };
  }

  private boardOrderBy(query: ParsedBoardQuery): Prisma.TaskOrderByWithRelationInput[] {
    const { sort, order } = query;
    switch (sort) {
      case 'dueDate':
        return [{ dueDate: { sort: order, nulls: 'last' } }, { id: 'asc' }];
      case 'createdAt':
        return [{ createdAt: { sort: order, nulls: 'last' } }, { id: 'asc' }];
      case 'updatedAt':
        return [{ updatedAt: { sort: order, nulls: 'last' } }, { id: 'asc' }];
      case 'position':
      default:
        return [{ status: { position: order } }, { position: order }, { id: 'asc' }];
    }
  }

  private async selectBoardTasks(
    tx: Prisma.TransactionClient,
    where: Prisma.TaskWhereInput,
    query: ParsedBoardQuery,
  ): Promise<{
    tasks: TaskRecord[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }> {
    const total = await tx.task.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / query.pageSize));
    const page = Math.min(query.page, totalPages);
    const skip = (page - 1) * query.pageSize;

    if (query.sort === 'priority' || query.sort === 'title') {
      const rows = await tx.task.findMany({
        where,
        select: { id: true, priority: true, title: true },
      });
      const direction = query.order === 'desc' ? -1 : 1;
      rows.sort((left, right) => {
        const primary =
          query.sort === 'priority'
            ? TASK_PRIORITY_RANK[taskPriority(left.priority)] -
              TASK_PRIORITY_RANK[taskPriority(right.priority)]
            : left.title.localeCompare(right.title, 'ru', { sensitivity: 'base' });
        return direction * primary || left.id.localeCompare(right.id);
      });
      const pageRows = rows.slice(skip, skip + query.pageSize);
      const tasks = pageRows.length
        ? await tx.task.findMany({
            where: { id: { in: pageRows.map((row) => row.id) } },
            include: taskInclude,
          })
        : [];
      const order = new Map(pageRows.map((row, index) => [row.id, index]));
      tasks.sort((left, right) => (order.get(left.id) ?? 0) - (order.get(right.id) ?? 0));
      return { tasks, total, page, pageSize: query.pageSize, totalPages };
    }

    const tasks = await tx.task.findMany({
      where,
      include: taskInclude,
      orderBy: this.boardOrderBy(query),
      skip,
      take: query.pageSize,
    });
    return { tasks, total, page, pageSize: query.pageSize, totalPages };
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
