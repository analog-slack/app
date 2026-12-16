'use client';

import {
  getWorkspacesListQueryKey,
  useWorkspacesGet,
  useWorkspacesListInvitations,
  useWorkspacesListMembers,
  useWorkspacesListProjects,
  type WorkspaceSummaryDto,
} from '@packages/api';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Folder, Plus, SquareKanban, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { z } from 'zod';

import { createMockTasks, type Task } from '@/entities/task';
import { canRemoveMember, canManageWorkspace } from '@/entities/workspace';
import { useSessionProfile } from '@/features/auth';
import {
  submitAction,
  WorkspaceDialog,
  type WorkspaceAction,
} from '@/features/workspace-management';
import { getApiErrorStatus } from '@/shared/api';
import { ROUTES } from '@/shared/config';
import { useI18n } from '@/shared/i18n';
import { Button, EmptyState } from '@/shared/ui';
import { cn } from '@/lib/utils';

import { refreshWorkspaceQueries } from '../model/queries';
import { ProjectBoard } from './project-board';
import { WorkspaceQueryState } from './workspace-query-state';

export function WorkspaceDetails({ id }: { id: string }) {
  const { data: actor } = useSessionProfile();
  return actor ? <WorkspaceDetailsContent key={`${actor.id}:${id}`} id={id} /> : null;
}

function WorkspaceDetailsContent({ id }: { id: string }) {
  const { t, locale } = useI18n();
  const copy = t.workspaces;
  const client = useQueryClient();
  const router = useRouter();
  const validId = z.uuid().safeParse(id).success;
  const workspaceQuery = useWorkspacesGet(id, { query: { enabled: validId, retry: false } });
  const workspace = workspaceQuery.data;
  const manage = workspace ? canManageWorkspace(workspace.role) : false;
  const membersQuery = useWorkspacesListMembers(id, {
    query: { enabled: Boolean(workspace), retry: false },
  });
  const projectsQuery = useWorkspacesListProjects(id, {
    query: { enabled: Boolean(workspace), retry: false },
  });
  const invitationsQuery = useWorkspacesListInvitations(id, {
    query: { enabled: manage, retry: false },
  });
  const workspaceMissing = !validId || getApiErrorStatus(workspaceQuery.error) === 404;
  const members = membersQuery.data;
  const projects = projectsQuery.data;
  const [action, setAction] = useState<WorkspaceAction | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [tasksByProject, setTasksByProject] = useState<Record<string, Task[]>>({});
  const selectedProject = projects?.find((project) => project.id === selectedProjectId) ?? null;
  const membersTitle = useRef<HTMLHeadingElement>(null);
  const invitationsTitle = useRef<HTMLHeadingElement>(null);
  const projectsTitle = useRef<HTMLHeadingElement>(null);
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });

  async function onSaved(saved: WorkspaceAction) {
    if (saved.kind === 'removeProject') {
      if (saved.project.id === selectedProjectId) setSelectedProjectId(null);
      setTasksByProject((current) => {
        if (!(saved.project.id in current)) return current;
        const next = { ...current };
        delete next[saved.project.id];
        return next;
      });
    }
    if (saved.kind === 'deleteWorkspace') {
      client.setQueryData<WorkspaceSummaryDto[]>(getWorkspacesListQueryKey(), (items) =>
        items?.filter((item) => item.id !== id),
      );
      await refreshWorkspaceQueries(client, saved);
      router.replace(ROUTES.WORKSPACES);
      return;
    }
    if (saved.kind === 'removeMember' || saved.kind === 'transferOwnership')
      membersTitle.current?.focus();
    if (saved.kind === 'revokeInvitation') invitationsTitle.current?.focus();
    if (saved.kind === 'removeProject') projectsTitle.current?.focus();
    await refreshWorkspaceQueries(client, saved);
  }

  function handleSelectProject(projectId: string) {
    setSelectedProjectId(projectId);
    setTasksByProject((current) =>
      current[projectId] ? current : { ...current, [projectId]: createMockTasks(t.desk) },
    );
  }

  function updateProjectTasks(projectId: string, update: (tasks: Task[]) => Task[]) {
    setTasksByProject((current) => ({
      ...current,
      [projectId]: update(current[projectId] ?? []),
    }));
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <Button asChild variant="ghost" size="sm">
        <Link href={ROUTES.WORKSPACES}>
          <ArrowLeft aria-hidden="true" className="size-4" />
          {copy.back}
        </Link>
      </Button>

      {workspaceMissing ? (
        <h1 className="font-display text-2xl font-semibold">{copy.errors.notFound}</h1>
      ) : !workspace ? (
        <WorkspaceQueryState
          error={workspaceQuery.isError}
          onRetry={() => void workspaceQuery.refetch()}
        />
      ) : (
        <>
          <header className="space-y-4 rounded-xl border border-border bg-card p-5 text-card-foreground sm:p-6">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="min-w-0 wrap-break-word font-display text-3xl font-semibold tracking-tight">
                {workspace.name}
              </h1>
              <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground">
                {copy.roles[workspace.role]}
              </span>
            </div>
            <p className="wrap-break-word text-sm text-muted-foreground">{workspace.slug}</p>
            {manage && (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  onClick={() => setAction({ kind: 'editWorkspace', workspace })}
                >
                  {copy.edit}
                </Button>
                {workspace.role === 'owner' && (
                  <Button
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setAction({ kind: 'deleteWorkspace', workspace })}
                  >
                    {copy.actions.deleteWorkspace}
                  </Button>
                )}
              </div>
            )}
          </header>

          <section
            aria-labelledby="workspace-members"
            className="space-y-4 rounded-xl border border-border bg-card p-5 text-card-foreground sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="workspace-members"
                ref={membersTitle}
                tabIndex={-1}
                className="font-display text-xl font-semibold"
              >
                {copy.members}
              </h2>
            </div>
            {!members || membersQuery.isError ? (
              <WorkspaceQueryState
                error={membersQuery.isError}
                onRetry={() => void membersQuery.refetch()}
              />
            ) : (
              <>
                <ul className="divide-y divide-border">
                  {members.map((member) => (
                    <li
                      key={member.userId}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {member.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element -- profile avatars may come from any provider
                          <img
                            src={member.avatarUrl}
                            width={40}
                            height={40}
                            alt=""
                            className="size-10 shrink-0 rounded-full bg-secondary object-cover"
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground"
                          >
                            {Array.from(member.username)[0]?.toLocaleUpperCase(locale)}
                          </span>
                        )}
                        <p className="min-w-0 wrap-break-word font-medium">{member.username}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground">
                          {copy.roles[member.role]}
                        </span>
                        {workspace.role === 'owner' && member.role !== 'owner' && (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                setAction({ kind: 'changeRole', workspaceId: id, member })
                              }
                            >
                              {copy.actions.changeRole}
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                setAction({ kind: 'transferOwnership', workspaceId: id, member })
                              }
                            >
                              {copy.actions.transferOwnership}
                            </Button>
                          </>
                        )}
                        {canRemoveMember(workspace.role, member.role) && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() =>
                              setAction({ kind: 'removeMember', workspaceId: id, member })
                            }
                          >
                            {copy.actions.removeMember}
                          </Button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
                {members.every((member) => member.role === 'owner') && (
                  <p className="text-sm text-muted-foreground">{copy.noMembers}</p>
                )}
              </>
            )}
          </section>

          {manage && (
            <section
              aria-labelledby="workspace-invitations"
              className="space-y-4 rounded-xl border border-border bg-card p-5 text-card-foreground sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2
                  id="workspace-invitations"
                  ref={invitationsTitle}
                  tabIndex={-1}
                  className="font-display text-xl font-semibold"
                >
                  {copy.invitations}
                </h2>
                <Button
                  variant="outline"
                  onClick={() => setAction({ kind: 'createInvitation', workspaceId: id })}
                >
                  <UserPlus aria-hidden="true" className="size-4" />
                  {copy.actions.createInvitation}
                </Button>
              </div>
              {!invitationsQuery.data || invitationsQuery.isError ? (
                <WorkspaceQueryState
                  error={invitationsQuery.isError}
                  onRetry={() => void invitationsQuery.refetch()}
                />
              ) : invitationsQuery.data.length === 0 ? (
                <p className="text-sm text-muted-foreground">{copy.noInvitations}</p>
              ) : (
                <ul className="divide-y divide-border">
                  {invitationsQuery.data.map((invitation) => {
                    const date = dateFormat.format(new Date(invitation.createdAt));
                    return (
                      <li
                        key={invitation.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                      >
                        <div>
                          <time dateTime={invitation.createdAt} className="block font-medium">
                            {copy.createdAt(date)}
                          </time>
                          <p className="text-muted-foreground">
                            {invitation.expiresAt
                              ? copy.invite.expires(
                                  dateFormat.format(new Date(invitation.expiresAt)),
                                )
                              : copy.invite.unlimited}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground">
                            {copy.invite[invitation.status]}
                          </span>
                          {invitation.status === 'active' && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              onClick={() =>
                                setAction({
                                  kind: 'revokeInvitation',
                                  workspaceId: id,
                                  invitationId: invitation.id,
                                  date,
                                })
                              }
                            >
                              {copy.actions.revokeInvitation}
                            </Button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}

          <section
            aria-labelledby="workspace-projects"
            className="space-y-4 rounded-xl border border-border bg-card p-5 text-card-foreground sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="workspace-projects"
                ref={projectsTitle}
                tabIndex={-1}
                className="font-display text-xl font-semibold"
              >
                {copy.projects}
              </h2>
              {manage && (
                <Button
                  variant="outline"
                  onClick={() => setAction({ kind: 'addProject', workspaceId: id })}
                >
                  <Plus aria-hidden="true" className="size-4" />
                  {copy.actions.addProject}
                </Button>
              )}
            </div>
            {!projects || projectsQuery.isError ? (
              <WorkspaceQueryState
                error={projectsQuery.isError}
                onRetry={() => void projectsQuery.refetch()}
              />
            ) : projects.length === 0 ? (
              <p className="text-sm text-muted-foreground">{copy.noProjects}</p>
            ) : (
              <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
                <ul className="divide-y divide-border self-start rounded-lg border border-border">
                  {projects.map((project) => {
                    const selected = project.id === selectedProjectId;

                    return (
                      <li key={project.id} className="flex items-center gap-1 p-1.5">
                        <button
                          type="button"
                          aria-pressed={selected}
                          onClick={() => handleSelectProject(project.id)}
                          className={cn(
                            'flex min-w-0 flex-1 cursor-pointer items-start gap-3 rounded-md p-2.5 text-left transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                            selected && 'bg-accent',
                          )}
                        >
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
                            <Folder aria-hidden="true" className="size-4" />
                          </span>
                          <span className="min-w-0 flex-1 space-y-0.5">
                            <span className="block wrap-break-word font-medium">
                              {project.name}
                            </span>
                            {project.description && (
                              <span className="block wrap-break-word whitespace-pre-line text-sm text-muted-foreground">
                                {project.description}
                              </span>
                            )}
                            {project.createdAt && (
                              <time
                                dateTime={project.createdAt}
                                className="block text-sm text-muted-foreground"
                              >
                                {copy.createdAt(dateFormat.format(new Date(project.createdAt)))}
                              </time>
                            )}
                          </span>
                        </button>
                        {manage && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="shrink-0 text-destructive hover:text-destructive"
                            onClick={() => setAction({ kind: 'removeProject', project })}
                          >
                            {copy.actions.removeProject}
                          </Button>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <div className="min-w-0">
                  {selectedProject ? (
                    <ProjectBoard
                      key={selectedProject.id}
                      project={selectedProject}
                      tasks={tasksByProject[selectedProject.id] ?? []}
                      onUpdateTasks={(update) => updateProjectTasks(selectedProject.id, update)}
                    />
                  ) : (
                    <EmptyState
                      icon={SquareKanban}
                      title={t.desk.board.selectProject}
                      description={t.desk.board.selectProjectHint}
                    />
                  )}
                </div>
              </div>
            )}
          </section>
        </>
      )}
      {action && (
        <WorkspaceDialog
          action={action}
          onSubmit={(values) => submitAction(action, values)}
          onClose={() => setAction(null)}
          onSaved={onSaved}
        />
      )}
    </div>
  );
}
