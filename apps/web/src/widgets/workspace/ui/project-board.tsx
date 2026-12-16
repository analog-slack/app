'use client';

import type { WorkspaceProjectDto } from '@packages/api';
import { Pencil, Plus } from 'lucide-react';
import { useId, useState } from 'react';

import { TASK_STATUSES, type Task, type TaskPriority, type TaskStatus } from '@/entities/task';
import { TaskDialog, type TaskFormValues } from '@/features/task-form';
import { useI18n } from '@/shared/i18n';
import { Badge, Button } from '@/shared/ui';

const PRIORITY_BADGE: Record<TaskPriority, 'muted' | 'accent' | 'destructive'> = {
  low: 'muted',
  medium: 'accent',
  high: 'destructive',
};

type DialogState = { kind: 'create'; status: TaskStatus } | { kind: 'edit'; task: Task };

export interface ProjectBoardProps {
  project: WorkspaceProjectDto;
  tasks: Task[];
  onUpdateTasks: (update: (tasks: Task[]) => Task[]) => void;
}

export function ProjectBoard({ project, tasks, onUpdateTasks }: ProjectBoardProps) {
  const { t } = useI18n();
  const copy = t.desk;
  const idPrefix = useId();
  const [dialog, setDialog] = useState<DialogState | null>(null);

  async function saveTask(values: TaskFormValues) {
    if (dialog?.kind === 'edit') {
      const taskId = dialog.task.id;
      onUpdateTasks((current) =>
        current.map((task) => (task.id === taskId ? { ...task, ...values } : task)),
      );
      return;
    }
    const id = crypto.randomUUID();
    onUpdateTasks((current) => [...current, { id, ...values }]);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-semibold">{copy.board.title}</h3>
          <p className="wrap-break-word text-sm text-muted-foreground">{project.name}</p>
        </div>
        <Button icon={Plus} onClick={() => setDialog({ kind: 'create', status: 'todo' })}>
          {copy.actions.createTask}
        </Button>
      </div>

      <div className="grid grid-flow-col auto-cols-[minmax(12rem,1fr)] gap-3 overflow-x-auto pb-2">
        {TASK_STATUSES.map((status) => {
          const columnTasks = tasks.filter((task) => task.status === status);
          const titleId = `${idPrefix}-${status}`;

          return (
            <section
              key={status}
              aria-labelledby={titleId}
              className="flex min-h-40 flex-col gap-2 rounded-xl border border-border bg-muted/40 p-2"
            >
              <header className="flex items-center justify-between gap-2 px-1 py-1">
                <h4 id={titleId} className="truncate text-sm font-semibold">
                  {copy.columns[status]}
                </h4>
                <Badge variant="muted">{columnTasks.length}</Badge>
              </header>

              <div className="flex flex-1 flex-col gap-2">
                {columnTasks.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">
                    {copy.emptyColumn}
                  </p>
                ) : (
                  columnTasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => setDialog({ kind: 'edit', task })}
                      className="w-full cursor-pointer rounded-lg border border-border bg-card p-3 text-left text-card-foreground shadow-xs transition-colors hover:border-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <span className="block wrap-break-word text-sm font-medium">
                        {task.title}
                      </span>
                      {task.description && (
                        <span className="mt-1 line-clamp-3 block text-xs text-muted-foreground">
                          {task.description}
                        </span>
                      )}
                      <span className="mt-3 flex items-center justify-between gap-2">
                        <Badge variant={PRIORITY_BADGE[task.priority]}>
                          {copy.priorities[task.priority]}
                        </Badge>
                        <Pencil aria-hidden="true" className="size-3.5 text-muted-foreground" />
                      </span>
                    </button>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>

      {dialog && (
        <TaskDialog
          key={dialog.kind === 'edit' ? dialog.task.id : 'create'}
          open
          task={dialog.kind === 'edit' ? dialog.task : undefined}
          defaultStatus={dialog.kind === 'create' ? dialog.status : undefined}
          onOpenChange={(open) => {
            if (!open) setDialog(null);
          }}
          onSubmit={saveTask}
        />
      )}
    </div>
  );
}
