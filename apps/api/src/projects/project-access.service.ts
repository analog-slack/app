import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, type Project, type ProjectMemberRole } from '@prisma/client';

import { PrismaService } from '../prisma.service';
import { WorkspaceAccessService } from '../workspaces/workspace-access.service';

const roleRank: Record<ProjectMemberRole, number> = {
  member: 1,
  admin: 2,
  owner: 3,
};

export interface ProjectAccess {
  project: Project;
  role: ProjectMemberRole;
}

@Injectable()
export class ProjectAccessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workspaces: WorkspaceAccessService,
  ) {}

  requireMember(
    tx: Prisma.TransactionClient,
    workspaceId: string,
    projectId: string,
    userId: string,
    write = false,
  ): Promise<ProjectAccess> {
    return this.requireRole(tx, workspaceId, projectId, userId, 'member', write);
  }

  requireAdmin(
    tx: Prisma.TransactionClient,
    workspaceId: string,
    projectId: string,
    userId: string,
    write = false,
  ): Promise<ProjectAccess> {
    return this.requireRole(tx, workspaceId, projectId, userId, 'admin', write);
  }

  requireOwner(
    tx: Prisma.TransactionClient,
    workspaceId: string,
    projectId: string,
    userId: string,
    write = false,
  ): Promise<ProjectAccess> {
    return this.requireRole(tx, workspaceId, projectId, userId, 'owner', write);
  }

  async requireOwnedProject(
    tx: Prisma.TransactionClient,
    projectId: string,
    userId: string,
  ): Promise<ProjectAccess> {
    const project = await tx.project.findUnique({
      where: { id: projectId },
      select: { workspaceId: true },
    });
    if (!project) throw new NotFoundException('Project not found');
    return this.requireOwner(tx, project.workspaceId, projectId, userId, true);
  }

  private async requireRole(
    tx: Prisma.TransactionClient,
    workspaceId: string,
    projectId: string,
    userId: string,
    minRole: ProjectMemberRole,
    write: boolean,
  ): Promise<ProjectAccess> {
    // Workspace membership comes first: a non-member must not learn whether a
    // project exists. For project outsiders we return 404 as well.
    await this.workspaces.requireMembership(workspaceId, userId, tx);
    const membership = await tx.projectMember.findFirst({
      where: { projectId, userId, project: { workspaceId } },
      select: { role: true, project: true },
    });
    if (!membership) throw new NotFoundException('Project not found');
    if (roleRank[membership.role] < roleRank[minRole]) throw new ForbiddenException();
    if (write && membership.project.archivedAt) {
      throw new ConflictException('Project is archived');
    }
    return { project: membership.project, role: membership.role };
  }
}
