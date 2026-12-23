'use client';

import * as Modal from '@radix-ui/react-dialog';
import {
  getMyWorkListQueryKey,
  getProjectsGetProjectQueryKey,
  getProjectsListMembersQueryKey,
  getProjectsListOwnedProjectsQueryKey,
  getWorkspacesGetQueryKey,
  getWorkspacesListProjectsQueryKey,
  getWorkspacesListQueryKey,
  useProjectsAddMember,
  useProjectsArchiveProject,
  useProjectsDeleteProject,
  useProjectsListMembers,
  useProjectsRemoveMember,
  useProjectsTransferOwnership,
  useProjectsUnarchiveProject,
  useProjectsUpdateMemberRole,
  useProjectsUpdateProject,
  useWorkspacesListMembers,
  type WorkspaceProjectDto,
} from '@packages/api';
import { useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type SubmitEvent, useState } from 'react';

import { getApiErrorStatus } from '@/shared/api';
import { ROUTES } from '@/shared/config';
import { useI18n } from '@/shared/i18n';
import {
  Button,
  IconButton,
  InlineError,
  Select,
  Skeleton,
  Textarea,
  TextField,
} from '@/shared/ui';

export function ProjectManagementDialog({
  workspaceId,
  project,
  onOpenChange,
}: {
  workspaceId: string;
  project: WorkspaceProjectDto;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();
  const copy = t.desk.project;
  const router = useRouter();
  const queryClient = useQueryClient();
  const projectMembersQuery = useProjectsListMembers(workspaceId, project.id, {
    query: { retry: false },
  });
  const workspaceMembersQuery = useWorkspacesListMembers(workspaceId, {
    query: { retry: false },
  });
  const updateProject = useProjectsUpdateProject();
  const archiveProject = useProjectsArchiveProject();
  const unarchiveProject = useProjectsUnarchiveProject();
  const deleteProject = useProjectsDeleteProject();
  const addMember = useProjectsAddMember();
  const updateMemberRole = useProjectsUpdateMemberRole();
  const removeMember = useProjectsRemoveMember();
  const transferOwnership = useProjectsTransferOwnership();

  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description ?? '');
  const [error, setError] = useState<string | null>(null);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [newMemberId, setNewMemberId] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<'admin' | 'member'>('member');
  const [confirmTransferId, setConfirmTransferId] = useState<string | null>(null);
  const [memberBusy, setMemberBusy] = useState(false);

  const archived = Boolean(project.archivedAt);
  const isOwner = project.role === 'owner';
  const canManage = project.role !== 'member';
  const canEditMembers = !archived && canManage;
  const projectMembers = projectMembersQuery.data ?? [];
  const projectMemberIds = new Set(projectMembers.map((member) => member.userId));
  const availableMembers =
    workspaceMembersQuery.data?.filter((member) => !projectMemberIds.has(member.userId)) ?? [];
  const busy = settingsSaving || memberBusy;

  function messageFor(cause: unknown, fallback: string) {
    return getApiErrorStatus(cause) === 403 ? copy.errors.forbidden : fallback;
  }

  async function refreshProjectData() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: getProjectsGetProjectQueryKey(workspaceId, project.id),
      }),
      queryClient.invalidateQueries({
        queryKey: getProjectsListMembersQueryKey(workspaceId, project.id),
      }),
      queryClient.invalidateQueries({ queryKey: getProjectsListOwnedProjectsQueryKey() }),
      queryClient.invalidateQueries({
        queryKey: getWorkspacesListProjectsQueryKey(workspaceId),
      }),
      queryClient.invalidateQueries({ queryKey: getWorkspacesGetQueryKey(workspaceId) }),
      queryClient.invalidateQueries({ queryKey: getWorkspacesListQueryKey() }),
      queryClient.invalidateQueries({ queryKey: getMyWorkListQueryKey() }),
    ]);
  }

  async function saveSettings(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (archived || settingsSaving) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError(copy.errors.nameRequired);
      return;
    }
    setError(null);
    setSettingsSaving(true);
    try {
      await updateProject.mutateAsync({
        workspaceId,
        projectId: project.id,
        data: { name: trimmedName, description: description.trim() },
      });
      await refreshProjectData();
    } catch (cause) {
      setError(messageFor(cause, copy.errors.save));
    } finally {
      setSettingsSaving(false);
    }
  }

  async function setArchived(nextArchived: boolean) {
    setError(null);
    setSettingsSaving(true);
    try {
      if (nextArchived) {
        await archiveProject.mutateAsync({ workspaceId, projectId: project.id });
      } else {
        await unarchiveProject.mutateAsync({ workspaceId, projectId: project.id });
      }
      await refreshProjectData();
    } catch (cause) {
      setError(messageFor(cause, copy.errors.archive));
    } finally {
      setSettingsSaving(false);
    }
  }

  async function removeProject() {
    setError(null);
    setSettingsSaving(true);
    try {
      await deleteProject.mutateAsync({ workspaceId, projectId: project.id });
      await refreshProjectData();
      onOpenChange(false);
      router.replace(ROUTES.WORKSPACE(workspaceId));
    } catch (cause) {
      setError(messageFor(cause, copy.errors.delete));
      setConfirmDelete(false);
    } finally {
      setSettingsSaving(false);
    }
  }

  async function addProjectMember() {
    if (!newMemberId || memberBusy) return;
    setError(null);
    setMemberBusy(true);
    try {
      await addMember.mutateAsync({
        workspaceId,
        projectId: project.id,
        data: { userId: newMemberId, role: newMemberRole },
      });
      setNewMemberId('');
      setNewMemberRole('member');
      await refreshProjectData();
      await projectMembersQuery.refetch();
    } catch (cause) {
      setError(messageFor(cause, copy.errors.member));
    } finally {
      setMemberBusy(false);
    }
  }

  async function changeMemberRole(userId: string, role: 'admin' | 'member') {
    if (memberBusy) return;
    setError(null);
    setMemberBusy(true);
    try {
      await updateMemberRole.mutateAsync({
        workspaceId,
        projectId: project.id,
        userId,
        data: { role },
      });
      await refreshProjectData();
      await projectMembersQuery.refetch();
    } catch (cause) {
      setError(messageFor(cause, copy.errors.member));
    } finally {
      setMemberBusy(false);
    }
  }

  async function removeProjectMember(userId: string) {
    if (memberBusy) return;
    setError(null);
    setConfirmTransferId(null);
    setMemberBusy(true);
    try {
      await removeMember.mutateAsync({ workspaceId, projectId: project.id, userId });
      await refreshProjectData();
      await projectMembersQuery.refetch();
    } catch (cause) {
      setError(messageFor(cause, copy.errors.member));
    } finally {
      setMemberBusy(false);
    }
  }

  async function transferProjectOwnership(userId: string) {
    if (memberBusy) return;
    setError(null);
    setMemberBusy(true);
    try {
      await transferOwnership.mutateAsync({
        workspaceId,
        projectId: project.id,
        data: { userId },
      });
      setConfirmTransferId(null);
      await refreshProjectData();
      await projectMembersQuery.refetch();
    } catch (cause) {
      setError(messageFor(cause, copy.errors.transfer));
    } finally {
      setMemberBusy(false);
    }
  }

  return (
    <Modal.Root
      open
      onOpenChange={(open) => {
        if (!busy) onOpenChange(open);
      }}
    >
      <Modal.Portal>
        <Modal.Overlay className="fixed inset-0 z-40 bg-foreground/40" />
        <Modal.Content
          aria-busy={busy}
          className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl -translate-1/2 space-y-6 overflow-y-auto rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xl sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <Modal.Title className="font-display text-xl font-semibold tracking-tight">
                {copy.title}
              </Modal.Title>
              <Modal.Description className="mt-1 text-sm text-muted-foreground">
                {copy.description}
              </Modal.Description>
            </div>
            <Modal.Close asChild>
              <IconButton icon={X} label={t.desk.actions.close} disabled={busy} />
            </Modal.Close>
          </div>

          {error && <InlineError>{error}</InlineError>}

          <section className="space-y-3">
            <h3 className="font-display text-lg font-semibold">{copy.settings}</h3>
            {archived && (
              <p
                role="status"
                className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm text-muted-foreground"
              >
                {copy.archivedBanner}
              </p>
            )}
            <form onSubmit={saveSettings} noValidate className="space-y-3">
              <TextField
                label={copy.fields.name}
                value={name}
                onChange={setName}
                disabled={archived || settingsSaving}
                required
              />
              <Textarea
                label={copy.fields.description}
                value={description}
                onChange={setDescription}
                disabled={archived || settingsSaving}
                rows={3}
              />
              {canManage && (
                <div className="flex flex-wrap items-center gap-2">
                  {!archived && (
                    <Button type="submit" loading={settingsSaving} disabled={busy}>
                      {t.desk.actions.save}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    loading={settingsSaving}
                    onClick={() => void setArchived(!archived)}
                  >
                    {archived ? copy.unarchive : copy.archive}
                  </Button>
                </div>
              )}
            </form>
            {isOwner && (
              <div className="border-t border-border pt-3">
                {confirmDelete ? (
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      {copy.deleteConfirm(project.name)}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="destructive"
                        loading={settingsSaving}
                        disabled={busy}
                        onClick={() => void removeProject()}
                      >
                        {copy.deleteConfirmAction}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={() => setConfirmDelete(false)}
                      >
                        {t.desk.actions.cancel}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    disabled={busy}
                    onClick={() => setConfirmDelete(true)}
                  >
                    {copy.delete}
                  </Button>
                )}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-lg font-semibold">{copy.members}</h3>
            {projectMembersQuery.isPending ? (
              <div role="status" className="space-y-2">
                <span className="sr-only">{copy.membersLoading}</span>
                <Skeleton className="h-10" />
                <Skeleton className="h-10 w-2/3" />
              </div>
            ) : projectMembersQuery.isError ? (
              <div className="flex flex-wrap items-center gap-2">
                <InlineError>{copy.errors.load}</InlineError>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void projectMembersQuery.refetch()}
                >
                  {t.auth.retry}
                </Button>
              </div>
            ) : projectMembers.length === 0 ? (
              <p className="text-sm text-muted-foreground">{copy.noMembers}</p>
            ) : (
              <ul className="divide-y divide-border">
                {projectMembers.map((member) => {
                  const canRemove = !archived && isOwner && member.role !== 'owner';
                  const canChangeRole = !archived && isOwner && member.role !== 'owner';
                  const adminCanRemove =
                    !archived && project.role === 'admin' && member.role === 'member';
                  return (
                    <li
                      key={member.userId}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {member.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element -- avatars may come from any provider
                          <img
                            src={member.avatarUrl}
                            width={36}
                            height={36}
                            alt=""
                            className="size-9 shrink-0 rounded-full bg-secondary object-cover"
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground"
                          >
                            {Array.from(member.username)[0]?.toLocaleUpperCase()}
                          </span>
                        )}
                        <p className="min-w-0 wrap-break-word font-medium">{member.username}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground">
                          {copy.roles[member.role]}
                        </span>
                        {canChangeRole && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={memberBusy}
                            onClick={() =>
                              void changeMemberRole(
                                member.userId,
                                member.role === 'admin' ? 'member' : 'admin',
                              )
                            }
                          >
                            {member.role === 'admin' ? copy.makeMember : copy.makeAdmin}
                          </Button>
                        )}
                        {(canRemove || adminCanRemove) && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            disabled={memberBusy}
                            onClick={() => void removeProjectMember(member.userId)}
                          >
                            {copy.removeMember}
                          </Button>
                        )}
                        {canRemove &&
                          (confirmTransferId === member.userId ? (
                            <span className="flex flex-wrap items-center gap-2">
                              <span className="text-sm text-muted-foreground">
                                {copy.transferConfirm(member.username)}
                              </span>
                              <Button
                                type="button"
                                size="sm"
                                disabled={memberBusy}
                                onClick={() => void transferProjectOwnership(member.userId)}
                              >
                                {copy.transferConfirmAction}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={memberBusy}
                                onClick={() => setConfirmTransferId(null)}
                              >
                                {t.desk.actions.cancel}
                              </Button>
                            </span>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={memberBusy}
                              onClick={() => setConfirmTransferId(member.userId)}
                            >
                              {copy.transferOwnership}
                            </Button>
                          ))}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {canEditMembers && workspaceMembersQuery.isError && (
              <InlineError>{copy.errors.load}</InlineError>
            )}
            {canEditMembers &&
              !workspaceMembersQuery.isPending &&
              availableMembers.length === 0 && (
                <p className="text-sm text-muted-foreground">{copy.noAvailableMembers}</p>
              )}
            {canEditMembers && availableMembers.length > 0 && (
              <div className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2">
                <Select
                  label={copy.selectMember}
                  value={newMemberId}
                  disabled={memberBusy}
                  onChange={setNewMemberId}
                >
                  <option value="">{copy.selectMemberPlaceholder}</option>
                  {availableMembers.map((member) => (
                    <option key={member.userId} value={member.userId}>
                      {member.username}
                    </option>
                  ))}
                </Select>
                {isOwner && (
                  <Select
                    label={copy.addRole}
                    value={newMemberRole}
                    disabled={memberBusy}
                    onChange={(value) => setNewMemberRole(value === 'admin' ? 'admin' : 'member')}
                  >
                    <option value="member">{copy.roles.member}</option>
                    <option value="admin">{copy.roles.admin}</option>
                  </Select>
                )}
                <div className="flex items-end">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!newMemberId || memberBusy}
                    loading={memberBusy}
                    onClick={() => void addProjectMember()}
                  >
                    {copy.add}
                  </Button>
                </div>
              </div>
            )}
          </section>
        </Modal.Content>
      </Modal.Portal>
    </Modal.Root>
  );
}
