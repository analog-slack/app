import type { WorkspaceMemberDto, WorkspaceSummaryDto } from '@packages/api';

type Role = WorkspaceSummaryDto['role'];

export function canManageWorkspace(role: Role) {
  return role === 'owner' || role === 'admin';
}

export function canRemoveMember(role: Role, memberRole: WorkspaceMemberDto['role']) {
  return (
    (role === 'owner' && memberRole !== 'owner') || (role === 'admin' && memberRole === 'member')
  );
}
