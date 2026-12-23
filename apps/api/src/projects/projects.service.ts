import { randomUUID } from 'node:crypto';

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../prisma.service';
import { WorkspaceAccessService } from '../workspaces/workspace-access.service';
import { projectDto, projectFields } from '../workspaces/workspaces.service';
import type { WorkspaceProjectDto } from '../workspaces/workspaces.dto';
import { ProjectAccessService } from './project-access.service';
import {
  type AddProjectMemberDto,
  type OwnedProjectDto,
  type ProjectMemberDto,
  type TransferProjectOwnershipDto,
  type UpdateProjectMemberRoleDto,
  type UpdateWorkspaceProjectDto,
} from './projects.dto';

const projectMemberUser = {
  select: { username: true, avatarUrl: true },
} satisfies Prisma.UserDefaultArgs;

type ProjectMemberWithUser = Prisma.ProjectMemberGetPayload<{
  include: { user: typeof projectMemberUser };
}>;

function projectMemberDto(member: ProjectMemberWithUser): ProjectMemberDto {
  return {
    userId: member.userId,
    username: member.user.username,
    avatarUrl: member.user.avatarUrl,
    joinedAt: member.joinedAt?.toISOString() ?? null,
    role: member.role,
  };
}

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workspaceAccess: WorkspaceAccessService,
    private readonly projectAccess: ProjectAccessService,
  ) {}

  async getProject(
    workspaceId: string,
    projectId: string,
    actorId: string,
  ): Promise<WorkspaceProjectDto> {
    return this.prisma.$transaction(
      async (tx) => {
        const { project, role } = await this.projectAccess.requireMember(
          tx,
          workspaceId,
          projectId,
          actorId,
        );
        return projectDto(project, role);
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }

  async updateProject(
    workspaceId: string,
    projectId: string,
    actorId: string,
    dto: UpdateWorkspaceProjectDto,
  ): Promise<WorkspaceProjectDto> {
    return this.workspaceAccess.withWorkspaceLock(workspaceId, async (tx) => {
      const { role } = await this.projectAccess.requireAdmin(
        tx,
        workspaceId,
        projectId,
        actorId,
        true,
      );
      const project = await tx.project.update({
        where: { id: projectId },
        data: {
          ...(dto.name !== undefined ? { name: dto.name } : {}),
          ...(dto.description !== undefined ? { description: dto.description || null } : {}),
          updatedAt: new Date(),
        },
        select: projectFields,
      });
      return projectDto(project, role);
    });
  }

  async setArchived(
    workspaceId: string,
    projectId: string,
    actorId: string,
    archived: boolean,
  ): Promise<WorkspaceProjectDto> {
    return this.workspaceAccess.withWorkspaceLock(workspaceId, async (tx) => {
      const { project: current, role } = await this.projectAccess.requireAdmin(
        tx,
        workspaceId,
        projectId,
        actorId,
      );
      if (Boolean(current.archivedAt) === archived) return projectDto(current, role);

      const now = new Date();
      const project = await tx.project.update({
        where: { id: projectId },
        data: { archivedAt: archived ? now : null, updatedAt: now },
        select: projectFields,
      });
      return projectDto(project, role);
    });
  }

  async deleteProject(workspaceId: string, projectId: string, actorId: string): Promise<void> {
    try {
      await this.workspaceAccess.withWorkspaceLock(workspaceId, async (tx) => {
        await this.projectAccess.requireOwner(tx, workspaceId, projectId, actorId);
        const [tasks, channels, messages] = await Promise.all([
          tx.task.count({ where: { projectId } }),
          tx.channel.count({ where: { projectId } }),
          tx.message.count({ where: { channel: { projectId } } }),
        ]);
        if (tasks || channels || messages) {
          throw new ConflictException('Project contains dependent records');
        }

        await tx.projectMember.deleteMany({ where: { projectId } });
        await tx.taskStatus.deleteMany({ where: { projectId } });
        await tx.taskTag.deleteMany({ where: { projectId } });
        await tx.project.delete({ where: { id: projectId } });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new ConflictException('Project contains dependent records');
      }
      throw error;
    }
  }

  async listMembers(
    workspaceId: string,
    projectId: string,
    actorId: string,
  ): Promise<ProjectMemberDto[]> {
    return this.prisma.$transaction(
      async (tx) => {
        await this.projectAccess.requireMember(tx, workspaceId, projectId, actorId);
        const members = await tx.projectMember.findMany({
          where: { projectId },
          include: { user: projectMemberUser },
          orderBy: [{ joinedAt: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }],
        });
        return members.map(projectMemberDto);
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }

  async addMember(
    workspaceId: string,
    projectId: string,
    actorId: string,
    dto: AddProjectMemberDto,
  ): Promise<ProjectMemberDto> {
    return this.workspaceAccess.withWorkspaceLock(workspaceId, async (tx) => {
      const { role } = await this.projectAccess.requireAdmin(
        tx,
        workspaceId,
        projectId,
        actorId,
        true,
      );
      if (role === 'admin' && dto.role !== 'member') throw new ForbiddenException();

      const workspaceMember = await tx.workspaceMember.findUnique({
        where: { workspaceId_userId: { workspaceId, userId: dto.userId } },
        select: { id: true },
      });
      if (!workspaceMember) {
        throw new BadRequestException('User must be a workspace member');
      }

      const existing = await tx.projectMember.findUnique({
        where: { projectId_userId: { projectId, userId: dto.userId } },
        select: { id: true },
      });
      if (existing) throw new ConflictException('User is already a project member');

      const member = await tx.projectMember.create({
        data: {
          id: randomUUID(),
          projectId,
          userId: dto.userId,
          role: dto.role,
          joinedAt: new Date(),
        },
        include: { user: projectMemberUser },
      });
      return projectMemberDto(member);
    });
  }

  async updateMemberRole(
    workspaceId: string,
    projectId: string,
    actorId: string,
    targetId: string,
    dto: UpdateProjectMemberRoleDto,
  ): Promise<ProjectMemberDto> {
    return this.workspaceAccess.withWorkspaceLock(workspaceId, async (tx) => {
      await this.projectAccess.requireOwner(tx, workspaceId, projectId, actorId, true);
      const target = await tx.projectMember.findFirst({
        where: { projectId, userId: targetId },
        include: { user: projectMemberUser },
      });
      if (!target) throw new NotFoundException('Project member not found');
      if (target.role === 'owner') {
        throw new ConflictException('Cannot change the role of the project owner');
      }

      const member = await tx.projectMember.update({
        where: { id: target.id },
        data: { role: dto.role },
        include: { user: projectMemberUser },
      });
      return projectMemberDto(member);
    });
  }

  async removeMember(
    workspaceId: string,
    projectId: string,
    actorId: string,
    targetId: string,
  ): Promise<void> {
    await this.workspaceAccess.withWorkspaceLock(workspaceId, async (tx) => {
      const { role } = await this.projectAccess.requireAdmin(
        tx,
        workspaceId,
        projectId,
        actorId,
        true,
      );
      const target = await tx.projectMember.findFirst({
        where: { projectId, userId: targetId },
        select: { id: true, role: true },
      });
      if (!target) throw new NotFoundException('Project member not found');
      if (target.role === 'owner') {
        throw new ConflictException('Cannot remove the project owner');
      }
      if (role === 'admin' && target.role !== 'member') throw new ForbiddenException();
      await tx.projectMember.delete({ where: { id: target.id } });
    });
  }

  async transferOwnership(
    workspaceId: string,
    projectId: string,
    actorId: string,
    dto: TransferProjectOwnershipDto,
  ): Promise<WorkspaceProjectDto> {
    return this.workspaceAccess.withWorkspaceLock(workspaceId, async (tx) => {
      await this.projectAccess.requireOwner(tx, workspaceId, projectId, actorId, true);
      if (dto.userId === actorId) {
        throw new ConflictException('Project owner cannot transfer ownership to themselves');
      }
      const target = await tx.projectMember.findFirst({
        where: { projectId, userId: dto.userId },
        select: { id: true },
      });
      if (!target) throw new BadRequestException('Target must be a project member');

      const now = new Date();
      await tx.projectMember.update({ where: { id: target.id }, data: { role: 'owner' } });
      await tx.projectMember.update({
        where: { projectId_userId: { projectId, userId: actorId } },
        data: { role: 'admin' },
      });
      const project = await tx.project.update({
        where: { id: projectId },
        data: { ownerId: dto.userId, updatedAt: now },
        select: projectFields,
      });
      return projectDto(project, 'admin');
    });
  }

  async listOwnedProjects(actorId: string): Promise<OwnedProjectDto[]> {
    return this.prisma.$transaction(
      async (tx) => {
        const projects = await tx.project.findMany({
          where: {
            ownerId: actorId,
            archivedAt: null,
            workspace: { members: { some: { userId: actorId } } },
            members: { some: { userId: actorId, role: 'owner' } },
          },
          select: {
            id: true,
            name: true,
            workspaceId: true,
            workspace: { select: { name: true, slug: true } },
          },
          orderBy: [{ workspace: { name: 'asc' } }, { name: 'asc' }, { id: 'asc' }],
        });
        return projects.map((project) => ({
          id: project.id,
          name: project.name,
          workspaceId: project.workspaceId,
          workspaceName: project.workspace.name,
          workspaceSlug: project.workspace.slug,
        }));
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }
}
