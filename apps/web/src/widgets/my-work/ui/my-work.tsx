'use client';

import { useMyWorkList, type MyWorkTaskDto } from '@packages/api';
import {
  AtSign,
  CalendarDays,
  CircleAlert,
  GitPullRequest,
  ListChecks,
  SquareKanban,
} from 'lucide-react';
import Link from 'next/link';

import { getTaskColumnTitle, taskColumnFromTaskStatus, type TaskPriority } from '@/entities/task';
import { ROUTES } from '@/shared/config';
import { useI18n } from '@/shared/i18n';
import { Badge, Button, EmptyState, ErrorState, Skeleton, Tabs } from '@/shared/ui';

const PRIORITY_BADGE: Record<TaskPriority, 'muted' | 'accent' | 'destructive'> = {
  low: 'muted',
  medium: 'accent',
  high: 'destructive',
};

const PRIORITY_ORDER: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 };

function formatTaskDate(value: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(
    new Date(`${value}T00:00:00.000Z`),
  );
}

function sortTasks(tasks: MyWorkTaskDto[]): MyWorkTaskDto[] {
  return [...tasks].sort((first, second) => {
    const dueFirst = first.dueDate ?? '9999-12-31';
    const dueSecond = second.dueDate ?? '9999-12-31';
    return (
      dueFirst.localeCompare(dueSecond) ||
      PRIORITY_ORDER[first.priority] - PRIORITY_ORDER[second.priority] ||
      first.title.localeCompare(second.title)
    );
  });
}

export function MyWork() {
  const { t } = useI18n();
  const copy = t.myWork;
  const tasksQuery = useMyWorkList({ query: { retry: false } });
  const myTasks = sortTasks(tasksQuery.data ?? []);

  return (
    <section aria-labelledby="my-work-title" className="space-y-5">
      <header className="space-y-1">
        <h1 id="my-work-title" className="font-display text-2xl font-semibold tracking-tight">
          {copy.title}
        </h1>
        <p className="text-sm text-muted-foreground">{copy.description}</p>
      </header>

      {tasksQuery.isError ? (
        <ErrorState
          message={copy.errors.load}
          retryLabel={t.auth.retry}
          loading={tasksQuery.isFetching}
          onRetry={() => void tasksQuery.refetch()}
        />
      ) : tasksQuery.isPending ? (
        <div role="status" className="space-y-3">
          <span className="sr-only">{copy.loading}</span>
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : (
        <Tabs
          label={copy.tabsLabel}
          items={[
            {
              value: 'tasks',
              label: copy.tabs.tasks,
              content:
                myTasks.length > 0 ? (
                  <WorkTaskList tasks={myTasks} />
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
              content: (
                <EmptyState
                  icon={GitPullRequest}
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

function WorkTaskList({ tasks }: { tasks: MyWorkTaskDto[] }) {
  return (
    <ul className="space-y-3">
      {tasks.map((task) => (
        <li key={`${task.projectId}:${task.id}`}>
          <WorkTaskCard task={task} />
        </li>
      ))}
    </ul>
  );
}

function WorkTaskCard({ task }: { task: MyWorkTaskDto }) {
  const { t, locale } = useI18n();
  const copy = t.myWork;
  const desk = t.desk;
  const column = taskColumnFromTaskStatus(task.status);
  const href = `${ROUTES.PROJECT_TASKS(task.workspace.id, task.project.id)}?task=${encodeURIComponent(task.id)}`;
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
            {copy.context(task.workspace.name, task.project.name)}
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
