'use client';

import {
  getMyWorkListQueryKey,
  getTasksBoardQueryKey,
  useTasksBoard,
  useTasksCreateTag,
  useTasksCreateTask,
  useTasksMoveTask,
  useTasksRemoveAttachment,
  useTasksUpdateColumns,
  useTasksUpdateTask,
  useTasksUploadAttachment,
  useWorkspacesListMembers,
  useWorkspacesListProjects,
  type BoardColumnInputDto,
  type BoardDto,
} from '@packages/api';
import { useQueryClient } from '@tanstack/react-query';
import { SquareKanban } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';

import {
  boardFromDto,
  type Task,
  type TaskAssignee,
  type TaskAttachment,
  type TaskTagOption,
} from '@/entities/task';
import type { TaskFormValues } from '@/features/task-form';
import { ROUTES } from '@/shared/config';
import { useI18n } from '@/shared/i18n';
import { Button, EmptyState, ErrorState, InlineError, Skeleton } from '@/shared/ui';

import { applyBoardMove, type BoardMove } from '../model/board-cache';
import { WorkspaceQueryState } from './workspace-query-state';

const ProjectBoard = dynamic(
  () => import('./project-board').then((module) => module.ProjectBoard),
  { ssr: false, loading: ProjectBoardSkeleton },
);

export interface ProjectTasksProps {
  workspaceId: string;
  projectId: string;
}

interface TaskMoveInput extends BoardMove {
  expectedVersion: number;
}

export function ProjectTasks({ workspaceId, projectId }: ProjectTasksProps) {
  const { t } = useI18n();
  const copy = t.desk;
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const projectsQuery = useWorkspacesListProjects(workspaceId, { query: { retry: false } });
  const membersQuery = useWorkspacesListMembers(workspaceId, { query: { retry: false } });
  const projects = projectsQuery.data;
  const members = membersQuery.data;
  const project = projects?.find((item) => item.id === projectId);
  const boardQuery = useTasksBoard(workspaceId, projectId, {
    query: { enabled: Boolean(project), retry: false },
  });
  const createTaskMutation = useTasksCreateTask();
  const updateTaskMutation = useTasksUpdateTask();
  const moveTaskMutation = useTasksMoveTask();
  const updateColumnsMutation = useTasksUpdateColumns();
  const createTagMutation = useTasksCreateTag();
  const uploadAttachmentMutation = useTasksUploadAttachment();
  const removeAttachmentMutation = useTasksRemoveAttachment();
  const [actionError, setActionError] = useState<string | null>(null);
  const boardKey = getTasksBoardQueryKey(workspaceId, projectId);
  const board = useMemo(
    () => (boardQuery.data ? boardFromDto(boardQuery.data) : undefined),
    [boardQuery.data],
  );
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

  if (!project) {
    return (
      <EmptyState
        icon={SquareKanban}
        title={copy.board.projectNotFound}
        description={copy.board.projectNotFoundHint}
        action={
          <Button asChild variant="outline">
            <Link href={ROUTES.WORKSPACE(workspaceId)}>{copy.board.backToWorkspace}</Link>
          </Button>
        }
      />
    );
  }

  if (boardQuery.isError) {
    return (
      <ErrorState
        message={copy.board.loadError}
        retryLabel={t.auth.retry}
        loading={boardQuery.isFetching}
        onRetry={() => void boardQuery.refetch()}
      />
    );
  }

  if (!board) return <ProjectBoardSkeleton />;

  const assignees: TaskAssignee[] = members.map((member) => ({
    id: member.userId,
    username: member.username,
    avatarUrl: member.avatarUrl,
  }));

  async function refreshAfterTaskChange() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: boardKey }),
      queryClient.invalidateQueries({ queryKey: getMyWorkListQueryKey() }),
    ]);
  }

  async function syncAttachments(
    taskId: string,
    previous: TaskAttachment[],
    next: TaskAttachment[],
  ) {
    let failed = false;
    const nextIds = new Set(next.map((attachment) => attachment.id));

    for (const attachment of previous) {
      if (nextIds.has(attachment.id)) continue;
      try {
        await removeAttachmentMutation.mutateAsync({
          workspaceId,
          projectId,
          taskId,
          attachmentId: attachment.id,
        });
      } catch {
        failed = true;
      }
    }

    for (const attachment of next) {
      const file = attachment.file;
      if (!file) continue;
      try {
        await uploadAttachmentMutation.mutateAsync({
          workspaceId,
          projectId,
          taskId,
          data: { file },
        });
      } catch {
        failed = true;
      }
    }

    return failed;
  }

  async function handleSaveTask(values: TaskFormValues, task?: Task) {
    setActionError(null);
    const data = {
      title: values.title,
      description: values.description,
      statusId: values.status,
      priority: values.priority,
      assigneeId: values.assigneeId,
      dueDate: values.dueDate,
      tagIds: values.tagIds,
      checklist: values.checklist.map(({ title, done }) => ({ title, done })),
      isBlocked: values.isBlocked,
      blockedReason: values.isBlocked ? values.blockedReason : null,
    };
    let taskId: string;
    let previousAttachments: TaskAttachment[] = [];

    if (task) {
      taskId = task.id;
      previousAttachments = task.attachments;
      await updateTaskMutation.mutateAsync({ workspaceId, projectId, taskId, data });
    } else {
      const created = await createTaskMutation.mutateAsync({ workspaceId, projectId, data });
      taskId = created.id;
    }

    const attachmentFailed = await syncAttachments(taskId, previousAttachments, values.attachments);
    await refreshAfterTaskChange();
    if (attachmentFailed) setActionError(copy.errors.attachments);
  }

  async function handleMoveTask(move: TaskMoveInput) {
    setActionError(null);
    await queryClient.cancelQueries({ queryKey: boardKey });
    const previous = queryClient.getQueryData<BoardDto>(boardKey);
    if (previous) {
      queryClient.setQueryData<BoardDto>(
        boardKey,
        applyBoardMove(previous, {
          taskId: move.taskId,
          statusId: move.statusId,
          position: move.position,
        }),
      );
    }
    try {
      await moveTaskMutation.mutateAsync({
        workspaceId,
        projectId,
        taskId: move.taskId,
        data: {
          statusId: move.statusId,
          position: move.position,
          expectedVersion: move.expectedVersion,
        },
      });
    } catch (error) {
      if (previous) queryClient.setQueryData(boardKey, previous);
      throw error;
    } finally {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: boardKey }),
        queryClient.invalidateQueries({ queryKey: getMyWorkListQueryKey() }),
      ]);
    }
  }

  async function handleSaveColumns(columns: BoardColumnInputDto[]) {
    setActionError(null);
    await updateColumnsMutation.mutateAsync({
      workspaceId,
      projectId,
      data: { columns },
    });
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: boardKey }),
      queryClient.invalidateQueries({ queryKey: getMyWorkListQueryKey() }),
    ]);
  }

  async function handleCreateTag(name: string): Promise<TaskTagOption> {
    setActionError(null);
    const tag = await createTagMutation.mutateAsync({
      workspaceId,
      projectId,
      data: { name },
    });
    await queryClient.invalidateQueries({ queryKey: boardKey });
    return { id: tag.id, key: tag.key, name: tag.name };
  }

  function getAttachmentUrl(taskId: string, attachmentId: string) {
    return `/api/workspaces/${encodeURIComponent(workspaceId)}/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/attachments/${encodeURIComponent(attachmentId)}`;
  }

  return (
    <>
      {actionError && <InlineError>{actionError}</InlineError>}
      <ProjectBoard
        key={project.id}
        project={project}
        tasks={board.tasks}
        columns={board.columns}
        tags={board.tags}
        assignees={assignees}
        boardVersion={board.version}
        initialTaskId={openTaskId}
        onSaveTask={handleSaveTask}
        onMoveTask={handleMoveTask}
        onSaveColumns={handleSaveColumns}
        onCreateTag={handleCreateTag}
        getAttachmentUrl={getAttachmentUrl}
      />
    </>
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
