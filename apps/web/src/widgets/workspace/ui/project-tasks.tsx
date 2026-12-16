'use client';

import { useWorkspacesListProjects } from '@packages/api';
import { SquareKanban } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { createMockTasks, type Task } from '@/entities/task';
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
  const [tasksByProject, setTasksByProject] = useState<Record<string, Task[]>>({});
  const projects = projectsQuery.data;

  if (!projects || projectsQuery.isError) {
    return (
      <WorkspaceQueryState
        error={projectsQuery.isError}
        onRetry={() => void projectsQuery.refetch()}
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

  return (
    <ProjectBoard
      key={project.id}
      project={project}
      tasks={tasksByProject[project.id] ?? createMockTasks(t.desk)}
      onUpdateTasks={(update) =>
        setTasksByProject((current) => ({
          ...current,
          [project.id]: update(current[project.id] ?? createMockTasks(t.desk)),
        }))
      }
    />
  );
}
