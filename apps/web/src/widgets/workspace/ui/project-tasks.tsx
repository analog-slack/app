'use client';

import { useWorkspacesListMembers, useWorkspacesListProjects } from '@packages/api';
import { SquareKanban } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import {
  createDefaultColumns,
  createMockTasks,
  orderMockMembers,
  type Task,
  type TaskAssignee,
  type TaskColumn,
} from '@/entities/task';
import { useSessionProfile } from '@/features/auth';
import { ROUTES } from '@/shared/config';
import { useI18n } from '@/shared/i18n';
import { Button, EmptyState, Skeleton } from '@/shared/ui';

import { WorkspaceQueryState } from './workspace-query-state';

const ProjectBoard = dynamic(
  () => import('./project-board').then((module) => module.ProjectBoard),
  { ssr: false, loading: ProjectBoardSkeleton },
);

export interface ProjectTasksProps {
  workspaceId: string;
  projectId: string;
}

export function ProjectTasks({ workspaceId, projectId }: ProjectTasksProps) {
  const { t } = useI18n();
  const profile = useSessionProfile();
  const searchParams = useSearchParams();
  const projectsQuery = useWorkspacesListProjects(workspaceId, { query: { retry: false } });
  const membersQuery = useWorkspacesListMembers(workspaceId, { query: { retry: false } });
  const [tasksByProject, setTasksByProject] = useState<Record<string, Task[]>>({});
  const [columnsByProject, setColumnsByProject] = useState<Record<string, TaskColumn[]>>({});
  const projects = projectsQuery.data;
  const members = membersQuery.data;
  const openTaskId = searchParams?.get('task') ?? null;

  if (!projects || !members || projectsQuery.isError || membersQuery.isError) {
    return (
      <WorkspaceQueryState
        error={projectsQuery.isError || membersQuery.isError}
        onRetry={() => {
          void projectsQuery.refetch();
          void membersQuery.refetch();
        }}
      />
    );
  }

  const project = projects.find((item) => item.id === projectId);
  if (!project) {
    return (
      <EmptyState
        icon={SquareKanban}
        title={t.desk.board.projectNotFound}
        description={t.desk.board.projectNotFoundHint}
        action={
          <Button asChild variant="outline">
            <Link href={ROUTES.WORKSPACE(workspaceId)}>{t.desk.board.backToWorkspace}</Link>
          </Button>
        }
      />
    );
  }

  const assignees: TaskAssignee[] = members.map((member) => ({
    id: member.userId,
    username: member.username,
    avatarUrl: member.avatarUrl,
  }));
  const memberIds = orderMockMembers(
    assignees.map((assignee) => assignee.id),
    profile.data?.id,
  );

  return (
    <ProjectBoard
      key={project.id}
      project={project}
      projects={projects}
      tasks={tasksByProject[project.id] ?? createMockTasks(t.desk, memberIds)}
      columns={columnsByProject[project.id] ?? createDefaultColumns()}
      assignees={assignees}
      initialTaskId={openTaskId}
      onUpdateTasks={(update) =>
        setTasksByProject((current) => ({
          ...current,
          [project.id]: update(current[project.id] ?? createMockTasks(t.desk, memberIds)),
        }))
      }
      onUpdateColumns={(update) =>
        setColumnsByProject((current) => ({
          ...current,
          [project.id]: update(current[project.id] ?? createDefaultColumns()),
        }))
      }
    />
  );
}

function ProjectBoardSkeleton() {
  const { t } = useI18n();
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">{t.desk.board.loading}</span>
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-5 w-24" />
      </div>
      <Skeleton className="h-[72px]" />
      <div className="grid grid-flow-col auto-cols-[minmax(12rem,1fr)] gap-3 overflow-hidden">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="space-y-2 rounded-xl border border-border bg-muted/40 p-2">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
