import {
  workspacesCreate,
  workspacesCreateInvitation,
  workspacesCreateProject,
  workspacesRemove,
  workspacesRemoveMember,
  workspacesRemoveProject,
  workspacesRevokeInvitation,
  workspacesTransferOwnership,
  workspacesUpdate,
  workspacesUpdateMemberRole,
  type WorkspaceMemberDto,
  type WorkspaceProjectDto,
  type WorkspaceSummaryDto,
} from '@packages/api';
import { z } from 'zod';

import { workspaceFields, workspaceRole } from '@/entities/workspace';
import type { Dictionary } from '@/shared/i18n';

type MemberAction = { workspaceId: string; member: WorkspaceMemberDto };

export type WorkspaceAction =
  | { kind: 'createWorkspace' }
  | { kind: 'editWorkspace'; workspace: WorkspaceSummaryDto }
  | { kind: 'deleteWorkspace'; workspace: WorkspaceSummaryDto }
  | { kind: 'addProject'; workspaceId: string }
  | { kind: 'createInvitation'; workspaceId: string }
  | { kind: 'removeProject'; project: WorkspaceProjectDto }
  | { kind: 'revokeInvitation'; workspaceId: string; invitationId: string; date: string }
  | ({ kind: 'removeMember' } & MemberAction)
  | ({ kind: 'changeRole' } & MemberAction)
  | ({ kind: 'transferOwnership' } & MemberAction);

export function isDestructive(action: WorkspaceAction) {
  return (
    action.kind === 'deleteWorkspace' ||
    action.kind === 'removeProject' ||
    action.kind === 'removeMember' ||
    action.kind === 'transferOwnership' ||
    action.kind === 'revokeInvitation'
  );
}

export function createActionSchema(action: WorkspaceAction, t: Dictionary['workspaces']) {
  return z
    .object({
      name: z.string().trim(),
      slug: z.string().trim().toLowerCase(),
      description: z.string().trim(),
      expiration: z.enum(['unlimited', '7', '30', 'custom']),
      expiresInDays: z.string().trim(),
      role: workspaceRole,
    })
    .superRefine((values, ctx) => {
      if (
        action.kind === 'createWorkspace' ||
        action.kind === 'editWorkspace' ||
        action.kind === 'addProject'
      ) {
        if (!workspaceFields.shape.name.safeParse(values.name).success) {
          ctx.addIssue({ code: 'custom', path: ['name'], message: t.validation.name });
        }
      }
      if (action.kind === 'createWorkspace' || action.kind === 'editWorkspace') {
        if (!workspaceFields.shape.slug.safeParse(values.slug).success) {
          ctx.addIssue({ code: 'custom', path: ['slug'], message: t.validation.slug });
        }
      }
      if (action.kind === 'createInvitation' && values.expiration === 'custom') {
        const days = Number(values.expiresInDays);
        if (!Number.isInteger(days) || days < 1 || days > 365) {
          ctx.addIssue({
            code: 'custom',
            path: ['expiresInDays'],
            message: t.validation.expiration,
          });
        }
      }
    });
}

export type ActionValues = z.output<ReturnType<typeof createActionSchema>>;

export async function submitAction(action: WorkspaceAction, values: ActionValues) {
  const { name, slug, description, expiration, expiresInDays, role } = values;
  switch (action.kind) {
    case 'createWorkspace':
      return workspacesCreate({ name, slug });
    case 'editWorkspace':
      return workspacesUpdate(action.workspace.id, { name, slug });
    case 'deleteWorkspace':
      return workspacesRemove(action.workspace.id);
    case 'addProject':
      return workspacesCreateProject(action.workspaceId, { name, description });
    case 'removeProject':
      return workspacesRemoveProject(action.project.workspaceId, action.project.id);
    case 'createInvitation': {
      const days = expiration === 'custom' ? expiresInDays : expiration;
      return workspacesCreateInvitation(action.workspaceId, {
        expiresInDays: days === 'unlimited' ? undefined : Number(days),
      });
    }
    case 'revokeInvitation':
      return workspacesRevokeInvitation(action.workspaceId, action.invitationId);
    case 'removeMember':
      return workspacesRemoveMember(action.workspaceId, action.member.userId);
    case 'changeRole':
      return workspacesUpdateMemberRole(action.workspaceId, action.member.userId, { role });
    case 'transferOwnership':
      return workspacesTransferOwnership(action.workspaceId, { userId: action.member.userId });
  }
}

export type ActionResult = Awaited<ReturnType<typeof submitAction>>;

export function getActionDescription(action: WorkspaceAction, t: Dictionary['workspaces']) {
  switch (action.kind) {
    case 'editWorkspace':
      return action.workspace.name;
    case 'deleteWorkspace':
      return t.confirm.deleteWorkspace(action.workspace.name);
    case 'removeProject':
      return t.confirm.removeProject(action.project.name);
    case 'revokeInvitation':
      return t.confirm.revokeInvitation(action.date);
    case 'removeMember':
      return t.confirm.removeMember(action.member.username);
    case 'transferOwnership':
      return t.confirm.transferOwnership(action.member.username);
    case 'changeRole':
      return action.member.username;
    default:
      return undefined;
  }
}
