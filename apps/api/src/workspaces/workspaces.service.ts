import { randomUUID } from 'node:crypto';

import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import {
  Prisma,
  type ProjectMemberRole,
  type Workspace,
  type WorkspaceMemberRole,
} from '@prisma/client';

import { PrismaService } from '../prisma.service';
import { detachWorkspaceMemberFromProjects } from '../projects/project-membership';
import { DEFAULT_TASK_STATUSES, DEFAULT_TASK_TAGS } from '../tasks/defaults';
import {
  effectiveWorkspaceRole,
  WorkspaceAccessService,
  type WorkspaceRole,
} from './workspace-access.service';
import type {
  CreateWorkspaceDto,
  CreateWorkspaceProjectDto,
  WorkspaceDto,
  WorkspaceMemberDto,
  WorkspaceProjectDto,
  WorkspaceSummaryDto,
} from './workspaces.dto';

const memberUser = { select: { username: true, avatarUrl: true } } satisfies Prisma.UserDefaultArgs;

function memberDto(
  {
    userId,
    joinedAt,
    role,
    user,
  }: Prisma.WorkspaceMemberGetPayload<{ include: { user: typeof memberUser } }>,
  ownerId: string,
): WorkspaceMemberDto {
  return {
    userId,
    username: user.username,
    avatarUrl: user.avatarUrl,
    joinedAt: joinedAt?.toISOString() ?? null,
    role: effectiveWorkspaceRole(ownerId, userId, role),
  };
}

export function workspaceDto(workspace: Workspace, role: WorkspaceRole): WorkspaceDto {
  return { ...workspace, createdAt: workspace.createdAt?.toISOString() ?? null, role };
}

const summaryCounts = {
  select: { members: true },
} satisfies Prisma.WorkspaceCountOutputTypeDefaultArgs;

function workspaceSummary(
  { _count, ...workspace }: Workspace & { _count: { members: number } },
  role: WorkspaceRole,
  projectCount: number,
): WorkspaceSummaryDto {
  return {
    ...workspaceDto(workspace, role),
    memberCount: _count.members,
    projectCount,
  };
}

export const projectFields = {
  id: true,
  workspaceId: true,
  name: true,
  description: true,
  ownerId: true,
  createdAt: true,
  updatedAt: true,
  archivedAt: true,
} satisfies Prisma.ProjectSelect;

export function projectDto(
  project: Prisma.ProjectGetPayload<{ select: typeof projectFields }>,
  role: ProjectMemberRole,
): WorkspaceProjectDto {
  return {
    id: project.id,
    workspaceId: project.workspaceId,
    name: project.name,
    description: project.description,
    ownerId: project.ownerId,
    role,
    createdAt: project.createdAt?.toISOString() ?? null,
    updatedAt: project.updatedAt?.toISOString() ?? null,
    archivedAt: project.archivedAt?.toISOString() ?? null,
  };
}

function rethrowSlugConflict(error: unknown): never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002' &&
    Array.isArray(error.meta?.target) &&
    error.meta.target.includes('slug')
  ) {
    throw new ConflictException('Workspace slug already exists');
  }
  throw error;
}

function rethrowDependencyConflict(error: unknown, message: string): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
    throw new ConflictException(message);
  }
  throw error;
}

@Injectable()
export class WorkspacesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: WorkspaceAccessService,
  ) {}

  async create(userId: string, dto: CreateWorkspaceDto): Promise<WorkspaceDto> {
    const now = new Date();
    try {
      const workspace = await this.prisma.workspace.create({
        data: {
          id: randomUUID(),
          name: dto.name,
          slug: dto.slug,
          ownerId: userId,
          createdAt: now,
          members: { create: { id: randomUUID(), userId, joinedAt: now } },
        },
      });
      return workspaceDto(workspace, 'owner');
    } catch (error) {
      rethrowSlugConflict(error);
    }
  }

  async list(userId: string): Promise<WorkspaceSummaryDto[]> {
    const memberships = await this.prisma.$transaction(
      async (tx) => {
        const memberships = await tx.workspaceMember.findMany({
          where: { userId },
          include: { workspace: { include: { _count: summaryCounts } } },
          orderBy: { workspace: { slug: 'asc' } },
        });
        const workspaceIds = memberships.map((membership) => membership.workspaceId);
        const accessibleProjects = workspaceIds.length
          ? await tx.project.findMany({
              where: {
                workspaceId: { in: workspaceIds },
                archivedAt: null,
                members: { some: { userId } },
              },
              select: { workspaceId: true },
            })
          : [];
        const projectCounts = new Map<string, number>();
        for (const project of accessibleProjects) {
          projectCounts.set(project.workspaceId, (projectCounts.get(project.workspaceId) ?? 0) + 1);
        }
        return { memberships, projectCounts };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
    return memberships.memberships.map(({ workspace, role }) =>
      workspaceSummary(
        workspace,
        effectiveWorkspaceRole(workspace.ownerId, userId, role),
        memberships.projectCounts.get(workspace.id) ?? 0,
      ),
    );
  }

  async get(workspaceId: string, userId: string): Promise<WorkspaceSummaryDto> {
    return this.prisma.$transaction(
      async (tx) => {
        const { role } = await this.access.requireMembership(workspaceId, userId, tx);
        const workspace = await tx.workspace.findUniqueOrThrow({
          where: { id: workspaceId },
          include: { _count: summaryCounts },
        });
        const projectCount = await tx.project.count({
          where: { workspaceId, archivedAt: null, members: { some: { userId } } },
        });
        return workspaceSummary(workspace, role, projectCount);
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }

  async update(
    workspaceId: string,
    actorId: string,
    dto: CreateWorkspaceDto,
  ): Promise<WorkspaceDto> {
    try {
      return await this.access.withWorkspaceLock(workspaceId, async (tx) => {
        const { role } = await this.access.requireRole(workspaceId, actorId, tx, 'owner', 'admin');
        const workspace = await tx.workspace.update({
          where: { id: workspaceId },
          data: { name: dto.name, slug: dto.slug },
        });
        return workspaceDto(workspace, role);
      });
    } catch (error) {
      rethrowSlugConflict(error);
    }
  }

  async remove(workspaceId: string, actorId: string): Promise<void> {
    const message = 'Workspace contains projects, teams or conversations';
    try {
      await this.access.withWorkspaceLock(workspaceId, async (tx) => {
        await this.access.requireRole(workspaceId, actorId, tx, 'owner');
        const where = { workspaceId };
        const [projects, teams, conversations] = await Promise.all([
          tx.project.count({ where }),
          tx.team.count({ where }),
          tx.conversation.count({ where }),
        ]);
        if (projects || teams || conversations) throw new ConflictException(message);

        await tx.workspaceInviteLink.deleteMany({ where });
        await tx.workspaceInvitation.deleteMany({ where });
        await tx.workspaceMember.deleteMany({ where });
        await tx.workspace.delete({ where: { id: workspaceId } });
      });
    } catch (error) {
      rethrowDependencyConflict(error, message);
    }
  }

  async listProjects(
    workspaceId: string,
    actorId: string,
    archived = false,
  ): Promise<WorkspaceProjectDto[]> {
    return this.prisma.$transaction(
      async (tx) => {
        await this.access.requireMembership(workspaceId, actorId, tx);
        const projects = await tx.project.findMany({
          where: {
            workspaceId,
            archivedAt: archived ? { not: null } : null,
            members: { some: { userId: actorId } },
          },
          select: {
            ...projectFields,
            members: {
              where: { userId: actorId },
              select: { role: true },
              take: 1,
            },
          },
          orderBy: [{ createdAt: { sort: 'desc', nulls: 'last' } }, { id: 'asc' }],
        });
        return projects.flatMap(({ members, ...project }) =>
          members[0] ? [projectDto(project, members[0].role)] : [],
        );
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }

  async createProject(
    workspaceId: string,
    actorId: string,
    dto: CreateWorkspaceProjectDto,
  ): Promise<WorkspaceProjectDto> {
    return this.access.withWorkspaceLock(workspaceId, async (tx) => {
      await this.access.requireRole(workspaceId, actorId, tx, 'owner', 'admin');
      const now = new Date();
      const project = await tx.project.create({
        data: {
          id: randomUUID(),
          workspaceId,
          name: dto.name,
          description: dto.description || null,
          createdBy: actorId,
          ownerId: actorId,
          createdAt: now,
          members: {
            create: {
              id: randomUUID(),
              userId: actorId,
              role: 'owner',
              joinedAt: now,
            },
          },
          taskStatuses: {
            create: DEFAULT_TASK_STATUSES.map((status) => ({
              id: randomUUID(),
              key: status.key,
              name: status.name,
              position: status.position,
              isDefault: true,
            })),
          },
          taskTags: {
            create: DEFAULT_TASK_TAGS.map((tag) => ({
              id: randomUUID(),
              key: tag.key,
              name: tag.name,
              position: tag.position,
              createdAt: now,
            })),
          },
        },
        select: projectFields,
      });
      return projectDto(project, 'owner');
    });
  }

  async listMembers(workspaceId: string, actorId: string): Promise<WorkspaceMemberDto[]> {
    return this.prisma.$transaction(
      async (tx) => {
        const { workspace } = await this.access.requireMembership(workspaceId, actorId, tx);
        const members = await tx.workspaceMember.findMany({
          where: { workspaceId },
          include: { user: memberUser },
          orderBy: { userId: 'asc' },
        });
        return members.map((member) => memberDto(member, workspace.ownerId));
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }

  async updateMemberRole(
    workspaceId: string,
    actorId: string,
    targetId: string,
    role: WorkspaceMemberRole,
  ): Promise<WorkspaceMemberDto> {
    return this.access.withWorkspaceLock(workspaceId, async (tx) => {
      const { workspace } = await this.access.requireRole(workspaceId, actorId, tx, 'owner');
      const target = await this.access.requireMembership(workspaceId, targetId, tx);
      if (target.role === 'owner')
        throw new ConflictException('Cannot change the role of the workspace owner');

      const member = await tx.workspaceMember.update({
        where: { workspaceId_userId: { workspaceId, userId: targetId } },
        data: { role },
        include: { user: memberUser },
      });
      return memberDto(member, workspace.ownerId);
    });
  }

  async removeMember(workspaceId: string, actorId: string, targetId: string): Promise<void> {
    await this.access.withWorkspaceLock(workspaceId, async (tx) => {
      const actor = await this.access.requireRole(workspaceId, actorId, tx, 'owner', 'admin');
      const target = await this.access.requireMembership(workspaceId, targetId, tx);
      if (target.role === 'owner') throw new ConflictException('Cannot remove the workspace owner');
      if (actor.role === 'admin' && target.role === 'admin') throw new ForbiddenException();

      await detachWorkspaceMemberFromProjects(tx, workspaceId, targetId, actor.workspace.ownerId);
      await tx.workspaceMember.delete({
        where: { workspaceId_userId: { workspaceId, userId: targetId } },
      });
    });
  }

  async transferOwnership(
    workspaceId: string,
    actorId: string,
    targetId: string,
  ): Promise<WorkspaceDto> {
    return this.access.withWorkspaceLock(workspaceId, async (tx) => {
      await this.access.requireRole(workspaceId, actorId, tx, 'owner');
      const target = await this.access.requireMembership(workspaceId, targetId, tx);
      if (target.role === 'owner')
        throw new ConflictException('Workspace owner cannot transfer ownership to themselves');

      const workspace = await tx.workspace.update({
        where: { id: workspaceId },
        data: { ownerId: targetId },
      });
      await tx.workspaceMember.update({
        where: { workspaceId_userId: { workspaceId, userId: actorId } },
        data: { role: 'admin' },
      });
      return workspaceDto(workspace, 'admin');
    });
  }
}
