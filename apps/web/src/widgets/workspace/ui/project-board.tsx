'use client';

import {
  closestCorners,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { WorkspaceProjectDto } from '@packages/api';
import { LayoutGrid, List, Plus } from 'lucide-react';
import { useId, useState } from 'react';

import {
  moveTask,
  TASK_STATUSES,
  type Task,
  type TaskAssignee,
  type TaskPriority,
  type TaskStatus,
} from '@/entities/task';
import { TaskDialog, type TaskFormValues } from '@/features/task-form';
import { cn } from '@/lib/utils';
import { useI18n } from '@/shared/i18n';
import { Avatar, Badge, Button, DragHandle } from '@/shared/ui';

const PRIORITY_BADGE: Record<TaskPriority, 'muted' | 'accent' | 'destructive'> = {
  low: 'muted',
  medium: 'accent',
  high: 'destructive',
};

type DialogState = { kind: 'create'; status: TaskStatus } | { kind: 'edit'; task: Task };
type BoardView = 'compact' | 'full';

export interface ProjectBoardProps {
  project: WorkspaceProjectDto;
  tasks: Task[];
  assignees: TaskAssignee[];
  onUpdateTasks: (update: (tasks: Task[]) => Task[]) => void;
}

export function ProjectBoard({ project, tasks, assignees, onUpdateTasks }: ProjectBoardProps) {
  const { t } = useI18n();
  const copy = t.desk;
  const idPrefix = useId();
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [view, setView] = useState<BoardView>('full');
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const assigneeById = new Map(assignees.map((assignee) => [assignee.id, assignee]));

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

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeRect = active.rect.current.translated;
    const afterDrop = Boolean(activeRect && activeRect.top > over.rect.top + over.rect.height / 2);
    onUpdateTasks((current) => moveTask(current, String(active.id), String(over.id), afterDrop));
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={handleDragEnd}>
      <div className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-semibold">{copy.board.title}</h3>
            <p className="wrap-break-word text-sm text-muted-foreground">{project.name}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label={copy.view.label}
              className="inline-flex gap-1 rounded-xl border border-border bg-card p-1"
            >
              <Button
                size="sm"
                variant={view === 'compact' ? 'secondary' : 'ghost'}
                aria-pressed={view === 'compact'}
                icon={List}
                onClick={() => setView('compact')}
              >
                {copy.view.compact}
              </Button>
              <Button
                size="sm"
                variant={view === 'full' ? 'secondary' : 'ghost'}
                aria-pressed={view === 'full'}
                icon={LayoutGrid}
                onClick={() => setView('full')}
              >
                {copy.view.full}
              </Button>
            </div>
            <Button icon={Plus} onClick={() => setDialog({ kind: 'create', status: 'todo' })}>
              {copy.actions.createTask}
            </Button>
          </div>
        </div>

        <div className="grid grid-flow-col auto-cols-[minmax(12rem,1fr)] gap-3 overflow-x-auto pb-2">
          {TASK_STATUSES.map((status) => (
            <BoardColumn
              key={status}
              status={status}
              titleId={`${idPrefix}-${status}`}
              tasks={tasks.filter((task) => task.status === status)}
              assigneeById={assigneeById}
              view={view}
              onEdit={(task) => setDialog({ kind: 'edit', task })}
            />
          ))}
        </div>

        {dialog && (
          <TaskDialog
            key={dialog.kind === 'edit' ? dialog.task.id : 'create'}
            open
            task={dialog.kind === 'edit' ? dialog.task : undefined}
            assignees={assignees}
            defaultStatus={dialog.kind === 'create' ? dialog.status : undefined}
            onOpenChange={(open) => {
              if (!open) setDialog(null);
            }}
            onSubmit={saveTask}
          />
        )}
      </div>
    </DndContext>
  );
}

function BoardColumn({
  status,
  titleId,
  tasks,
  assigneeById,
  view,
  onEdit,
}: {
  status: TaskStatus;
  titleId: string;
  tasks: Task[];
  assigneeById: Map<string, TaskAssignee>;
  view: BoardView;
  onEdit: (task: Task) => void;
}) {
  const { t } = useI18n();
  const copy = t.desk;
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <section
      ref={setNodeRef}
      aria-labelledby={titleId}
      className={cn(
        'flex min-h-40 flex-col gap-2 rounded-xl border border-border bg-muted/40 p-2 transition-colors',
        isOver && 'border-primary/60 bg-primary/5',
      )}
    >
      <header className="flex items-center justify-between gap-2 px-1 py-1">
        <h4 id={titleId} className="truncate text-sm font-semibold">
          {copy.columns[status]}
        </h4>
        <Badge variant="muted">{tasks.length}</Badge>
      </header>

      <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-1 flex-col gap-2">
          {tasks.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">
              {copy.emptyColumn}
            </p>
          ) : (
            tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                assignee={task.assigneeId ? assigneeById.get(task.assigneeId) : undefined}
                view={view}
                onEdit={onEdit}
              />
            ))
          )}
        </div>
      </SortableContext>
    </section>
  );
}

function TaskCard({
  task,
  assignee,
  view,
  onEdit,
}: {
  task: Task;
  assignee?: TaskAssignee;
  view: BoardView;
  onEdit: (task: Task) => void;
}) {
  const { t } = useI18n();
  const copy = t.desk;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
  });
  const dragHandle = (
    <DragHandle
      size="sm"
      label={`${copy.actions.dragTask}: ${task.title}`}
      {...attributes}
      {...listeners}
    />
  );

  return (
    <article
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : undefined,
      }}
      className={cn(
        'rounded-lg border border-border bg-card text-card-foreground shadow-xs',
        view === 'compact' ? 'p-1.5' : 'p-2',
      )}
    >
      {view === 'compact' ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(task)}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md p-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span className="min-w-0 flex-1 truncate text-sm font-medium" title={task.title}>
              {task.title}
            </span>
            <span className="shrink-0">
              <Badge variant="muted">{copy.columns[task.status]}</Badge>
            </span>
          </button>
          {dragHandle}
        </div>
      ) : (
        <div className="flex items-start gap-1">
          <button
            type="button"
            onClick={() => onEdit(task)}
            className="flex min-w-0 flex-1 cursor-pointer flex-col rounded-md p-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span className="block wrap-break-word text-sm font-medium">{task.title}</span>
            {task.description && (
              <span className="mt-1 line-clamp-3 block text-xs text-muted-foreground">
                {task.description}
              </span>
            )}
            <span className="mt-3 flex min-w-0 flex-wrap items-center gap-2">
              <Badge variant={PRIORITY_BADGE[task.priority]}>
                {copy.priorities[task.priority]}
              </Badge>
              {assignee ? (
                <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                  <Avatar
                    name={assignee.username}
                    src={assignee.avatarUrl ?? undefined}
                    size="xs"
                  />
                  <span className="truncate">{assignee.username}</span>
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">{copy.unassigned}</span>
              )}
            </span>
          </button>
          {dragHandle}
        </div>
      )}
    </article>
  );
}
