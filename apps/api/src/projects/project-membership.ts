import { randomUUID } from 'node:crypto';

import { Prisma } from '@prisma/client';

/**
 * Detach a leaving workspace member from every project in that workspace and
 * keep each project's owner invariant: earliest admin first, otherwise the
 * workspace owner becomes a project member with the owner role.
 */
export async function detachWorkspaceMemberFromProjects(
  tx: Prisma.TransactionClient,
  workspaceId: string,
  userId: string,
  workspaceOwnerId: string,
): Promise<void> {
  const ownedProjects = await tx.project.findMany({
    where: { workspaceId, ownerId: userId },
    select: { id: true },
  });

  await tx.projectMember.deleteMany({
    where: { userId, project: { workspaceId } },
  });

  for (const project of ownedProjects) {
    const nextAdmin = await tx.projectMember.findFirst({
      where: { projectId: project.id, role: 'admin' },
      orderBy: [{ joinedAt: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }],
      select: { id: true, userId: true },
    });

    let nextOwnerId: string;
    if (nextAdmin) {
      await tx.projectMember.update({
        where: { id: nextAdmin.id },
        data: { role: 'owner' },
      });
      nextOwnerId = nextAdmin.userId;
    } else {
      await tx.projectMember.upsert({
        where: { projectId_userId: { projectId: project.id, userId: workspaceOwnerId } },
        create: {
          id: randomUUID(),
          projectId: project.id,
          userId: workspaceOwnerId,
          role: 'owner',
          joinedAt: new Date(),
        },
        update: { role: 'owner' },
      });
      nextOwnerId = workspaceOwnerId;
    }

    await tx.project.update({
      where: { id: project.id },
      data: { ownerId: nextOwnerId, updatedAt: new Date() },
    });
  }
}
