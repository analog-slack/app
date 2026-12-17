'use client';

import {
  getWorkspacesListMembersQueryKey,
  getWorkspacesListProjectsQueryKey,
  useWorkspacesList,
  workspacesListMembers,
  workspacesListProjects,
  type WorkspaceProjectDto,
  type WorkspaceSummaryDto,
} from '@packages/api';
import { useQueries } from '@tanstack/react-query';
import {
  AtSign,
  CalendarDays,
  CircleAlert,
  ListChecks,
  ListTodo,
  SquareKanban,
} from 'lucide-react';
import Link from 'next/link';

import {
  createDefaultColumns,
  createMockTasks,
  findTaskColumn,
  getTaskColumnTitle,
  orderMockMembers,
  type Task,
  type TaskColumn,
  type TaskPriority,
} from '@/entities/task';
import { useSessionProfile } from '@/features/auth';
import { ROUTES } from '@/shared/config';
import { useI18n } from '@/shared/i18n';
import { Badge, Button, EmptyState, ErrorState, Skeleton, Tabs } from '@/shared/ui';

const DEFAULT_COLUMNS = createDefaultColumns();

const PRIORITY_BADGE: Record<TaskPriority, 'muted' | 'accent' | 'destructive'> = {
  low: 'muted',
  medium: 'accent',
  high: 'destructive',
};

const PRIORITY_ORDER: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 };

interface WorkEntry {
  workspace: WorkspaceSummaryDto;
  project: WorkspaceProjectDto;
  task: Task;
}

function formatTaskDate(value: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(
    new Date(`${value}T00:00:00.000Z`),
  );
}

function getStatusColumn(status: Task['status']): TaskColumn {
  return findTaskColumn(DEFAULT_COLUMNS, status) ?? { id: status, title: null };
}

function sortEntries(entries: WorkEntry[]): WorkEntry[] {
  return [...entries].sort((first, second) => {
    const dueFirst = first.task.dueDate ?? '9999-12-31';
    const dueSecond = second.task.dueDate ?? '9999-12-31';
    return (
      dueFirst.localeCompare(dueSecond) ||
      PRIORITY_ORDER[first.task.priority] - PRIORITY_ORDER[second.task.priority] ||
      first.task.title.localeCompare(second.task.title)
    );
  });
}

export function MyWork() {
  const { t } = useI18n();
  const copy = t.myWork;
  const desk = t.desk;
  const profile = useSessionProfile();
  const actor = profile.data;
  const workspacesQuery = useWorkspacesList({ query: { retry: false } });
  const workspaces = workspacesQuery.data ?? [];
  const projectQueries = useQueries({
    queries: workspaces.map((workspace) => ({
      queryKey: getWorkspacesListProjectsQueryKey(workspace.id),
      queryFn: ({ signal }) => workspacesListProjects(workspace.id, signal),
      enabled: Boolean(actor),
      retry: false,
      staleTime: 30_000,
    })),
  });
  const memberQueries = useQueries({
    queries: workspaces.map((workspace) => ({
      queryKey: getWorkspacesListMembersQueryKey(workspace.id),
      queryFn: ({ signal }) => workspacesListMembers(workspace.id, signal),
      enabled: Boolean(actor),
      retry: false,
      staleTime: 30_000,
    })),
  });
  const isLoading =
    profile.isPending ||
    workspacesQuery.isPending ||
    projectQueries.some((query) => query.isPending) ||
    memberQueries.some((query) => query.isPending);
  const isError =
    profile.isError ||
    workspacesQuery.isError ||
    projectQueries.some((query) => query.isError) ||
    memberQueries.some((query) => query.isError);
  const isFetching =
    profile.isFetching ||
    workspacesQuery.isFetching ||
    projectQueries.some((query) => query.isFetching) ||
    memberQueries.some((query) => query.isFetching);

  const entries =
    actor === undefined
      ? []
      : workspaces.flatMap((workspace, index) => {
          const projects = projectQueries[index]?.data ?? [];
          const members = memberQueries[index]?.data ?? [];
          const memberIds = orderMockMembers(
            members.map((member) => member.userId),
            actor.id,
          );
          return projects.flatMap((project) =>
            createMockTasks(desk, memberIds).map((task) => ({ workspace, project, task })),
          );
        });
  const myTasks = sortEntries(entries.filter((entry) => entry.task.assigneeId === actor?.id));
  const reviewTasks = myTasks.filter((entry) => entry.task.status === 'review');

  function retry() {
    void profile.refetch();
    void workspacesQuery.refetch();
    for (const query of [...projectQueries, ...memberQueries]) void query.refetch();
  }

  return (
    <section aria-labelledby="my-work-title" className="space-y-5">
      <header className="space-y-1">
        <h1 id="my-work-title" className="font-display text-2xl font-semibold tracking-tight">
          {copy.title}
        </h1>
        <p className="text-sm text-muted-foreground">{copy.description}</p>
      </header>

      {isLoading ? (
        <div role="status" className="space-y-3">
          <span className="sr-only">{copy.loading}</span>
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : isError ? (
        <ErrorState
          message={copy.errors.load}
          retryLabel={t.auth.retry}
          loading={isFetching}
          onRetry={retry}
        />
      ) : (
        <Tabs
          label={copy.tabsLabel}
          items={[
            {
              value: 'tasks',
              label: copy.tabs.tasks,
              content:
                myTasks.length > 0 ? (
                  <WorkTaskList entries={myTasks} />
                ) : (
                  <EmptyState
                    icon={SquareKanban}
                    title={copy.empty.tasks}
                    description={copy.empty.tasksHint}
                  />
                ),
            },
            {
              value: 'review',
              label: copy.tabs.review,
              content:
                reviewTasks.length > 0 ? (
                  <WorkTaskList entries={reviewTasks} />
                ) : (
                  <EmptyState
                    icon={ListTodo}
                    title={copy.empty.review}
                    description={copy.empty.reviewHint}
                  />
                ),
            },
            {
              value: 'mentions',
              label: copy.tabs.mentions,
              content: (
                <EmptyState
                  icon={AtSign}
                  title={copy.empty.mentions}
                  description={copy.empty.mentionsHint}
                />
              ),
            },
          ]}
        />
      )}
    </section>
  );
}

function WorkTaskList({ entries }: { entries: WorkEntry[] }) {
  return (
    <ul className="space-y-3">
      {entries.map((entry) => (
        <li key={`${entry.project.id}:${entry.task.id}`}>
          <WorkTaskCard entry={entry} />
        </li>
      ))}
    </ul>
  );
}

function WorkTaskCard({ entry }: { entry: WorkEntry }) {
  const { t, locale } = useI18n();
  const copy = t.myWork;
  const desk = t.desk;
  const { workspace, project, task } = entry;
  const column = getStatusColumn(task.status);
  const href = `${ROUTES.PROJECT_TASKS(workspace.id, project.id)}?task=${encodeURIComponent(task.id)}`;
  const checklistDone = task.checklist.filter((item) => item.done).length;
  const checklistTotal = task.checklist.length;

  return (
    <article className="space-y-3 rounded-xl border border-border bg-card p-4 text-card-foreground">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="wrap-break-word font-display text-lg font-semibold">
            <Link
              href={href}
              className="rounded-md hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {task.title}
            </Link>
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {copy.context(workspace.name, project.name)}
          </p>
        </div>
        <Badge variant="muted">{getTaskColumnTitle(column, desk)}</Badge>
      </div>

      {task.isBlocked && (
        <p className="flex items-start gap-1.5 text-sm text-destructive">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span className="wrap-break-word">{task.blockedReason ?? desk.fields.blocked}</span>
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge variant={PRIORITY_BADGE[task.priority]}>{desk.priorities[task.priority]}</Badge>
        {task.dueDate && (
          <span className="inline-flex items-center gap-1">
            <CalendarDays aria-hidden="true" className="size-3.5" />
            <time dateTime={task.dueDate}>{formatTaskDate(task.dueDate, locale)}</time>
          </span>
        )}
        {checklistTotal > 0 && (
          <span className="inline-flex items-center gap-1">
            <ListChecks aria-hidden="true" className="size-3.5" />
            {desk.checklist.progress(checklistDone, checklistTotal)}
          </span>
        )}
      </div>

      <div>
        <Button asChild variant="outline" size="sm">
          <Link href={href} aria-label={`${copy.openTask}: ${task.title}`}>
            {copy.openTask}
          </Link>
        </Button>
      </div>
    </article>
  );
}
