'use client';

import { useWorkspacesListMembers, useWorkspacesListProjects } from '@packages/api';
import { SquareKanban } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { createMockTasks, type Task, type TaskAssignee } from '@/entities/task';
import { ROUTES } from '@/shared/config';
import { useI18n } from '@/shared/i18n';
import { Button, EmptyState } from '@/shared/ui';

import { ProjectBoard } from './project-board';
import { WorkspaceQueryState } from './workspace-query-state';

export interface ProjectTasksProps {
  workspaceId: string;
  projectId: string;
}

export function ProjectTasks({ workspaceId, projectId }: ProjectTasksProps) {
  const { t } = useI18n();
  const projectsQuery = useWorkspacesListProjects(workspaceId, { query: { retry: false } });
  const membersQuery = useWorkspacesListMembers(workspaceId, { query: { retry: false } });
  const [tasksByProject, setTasksByProject] = useState<Record<string, Task[]>>({});
  const projects = projectsQuery.data;
  const members = membersQuery.data;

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
  const memberIds = assignees.map((assignee) => assignee.id);

  return (
    <ProjectBoard
      key={project.id}
      project={project}
      projects={projects}
      tasks={tasksByProject[project.id] ?? createMockTasks(t.desk, memberIds)}
      assignees={assignees}
      onUpdateTasks={(update) =>
        setTasksByProject((current) => ({
          ...current,
          [project.id]: update(current[project.id] ?? createMockTasks(t.desk, memberIds)),
        }))
      }
    />
  );
}
