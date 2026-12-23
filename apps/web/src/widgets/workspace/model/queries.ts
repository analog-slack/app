import {
  getWorkspacesGetQueryKey,
  getWorkspacesListInvitationsQueryKey,
  getWorkspacesListMembersQueryKey,
  getWorkspacesListProjectsQueryKey,
  getWorkspacesListQueryKey,
} from '@packages/api';
import type { QueryClient, QueryKey } from '@tanstack/react-query';

import type { WorkspaceAction } from '@/features/workspace-management';

export async function refreshWorkspaceQueries(client: QueryClient, action: WorkspaceAction) {
  const list = getWorkspacesListQueryKey();
  const invalidate = (queryKey: QueryKey) => client.invalidateQueries({ queryKey });

  switch (action.kind) {
    case 'createWorkspace':
      await invalidate(list);
      break;
    case 'deleteWorkspace': {
      const id = action.workspace.id;
      for (const queryKey of [
        getWorkspacesGetQueryKey(id),
        getWorkspacesListMembersQueryKey(id),
        getWorkspacesListProjectsQueryKey(id),
        getWorkspacesListInvitationsQueryKey(id),
      ]) {
        client.removeQueries({ queryKey, exact: true });
      }
      await invalidate(list);
      break;
    }
    case 'editWorkspace':
      await Promise.all([
        invalidate(list),
        invalidate(getWorkspacesGetQueryKey(action.workspace.id)),
      ]);
      break;
    case 'addProject':
    case 'removeProject': {
      const id = action.kind === 'addProject' ? action.workspaceId : action.project.workspaceId;
      await Promise.all([
        invalidate(list),
        invalidate(getWorkspacesGetQueryKey(id)),
        invalidate(getWorkspacesListProjectsQueryKey(id)),
      ]);
      break;
    }
    case 'removeMember':
    case 'transferOwnership':
      await Promise.all([
        invalidate(list),
        invalidate(getWorkspacesGetQueryKey(action.workspaceId)),
        invalidate(getWorkspacesListMembersQueryKey(action.workspaceId)),
      ]);
      break;
    case 'changeRole':
      await invalidate(getWorkspacesListMembersQueryKey(action.workspaceId));
      break;
    case 'createInvitation':
    case 'revokeInvitation':
      await invalidate(getWorkspacesListInvitationsQueryKey(action.workspaceId));
      break;
  }
}
