'use client';

import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { WorkspaceProjectDto } from '@packages/api';
import { CalendarDays, Check, LayoutGrid, List, Plus, SearchX, Tags, Users, X } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';

import {
  getTaskTagLabel,
  moveTask,
  TASK_STATUSES,
  TASK_TAGS,
  type DefaultTaskTag,
  type Task,
  type TaskAssignee,
  type TaskPriority,
  type TaskStatus,
  type TaskTag,
} from '@/entities/task';
import { TaskDialog, TaskTransferDialog, type TaskFormValues } from '@/features/task-form';
import { cn } from '@/lib/utils';
import { useI18n } from '@/shared/i18n';
import {
  Avatar,
  Badge,
  Button,
  DragHandle,
  DropdownMenu,
  EmptyState,
  SearchField,
} from '@/shared/ui';

const UNASSIGNED_FILTER = '__unassigned__';

const PRIORITY_BADGE: Record<TaskPriority, 'muted' | 'accent' | 'destructive'> = {
  low: 'muted',
  medium: 'accent',
  high: 'destructive',
};

const TAG_STYLE: Record<DefaultTaskTag, string> = {
  design: 'bg-primary/10 text-primary',
  frontend: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  backend: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  research: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
};

const TAG_DOT: Record<DefaultTaskTag, string> = {
  design: 'bg-primary',
  frontend: 'bg-sky-500',
  backend: 'bg-amber-500',
  research: 'bg-emerald-500',
};

const STATUS_BADGE: Record<TaskStatus, string> = {
  todo: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
  inProgress: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  review: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  done: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
};

const STATUS_DOT: Record<TaskStatus, string> = {
  todo: 'bg-slate-500',
  inProgress: 'bg-sky-500',
  review: 'bg-amber-500',
  done: 'bg-emerald-500',
};

type DialogState = { kind: 'create'; status: TaskStatus } | { kind: 'edit'; task: Task };
type BoardView = 'compact' | 'full';

function getDefaultTag(tag: string): DefaultTaskTag | undefined {
  return TASK_TAGS.find((item) => item === tag);
}

function getTagStyle(tag: TaskTag): string {
  const defaultTag = getDefaultTag(tag);
  return defaultTag ? TAG_STYLE[defaultTag] : 'bg-secondary text-secondary-foreground';
}

function getTagDotStyle(tag: TaskTag): string {
  const defaultTag = getDefaultTag(tag);
  return defaultTag ? TAG_DOT[defaultTag] : 'bg-muted-foreground/60';
}

function formatTaskDate(value: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(
    new Date(`${value}T00:00:00.000Z`),
  );
}

function getTaskColumn(tasks: Task[], id: string): TaskStatus | null {
  const column = TASK_STATUSES.find((status) => status === id);
  if (column) return column;
  return tasks.find((task) => task.id === id)?.status ?? null;
}

export interface ProjectBoardProps {
  project: WorkspaceProjectDto;
  projects: WorkspaceProjectDto[];
  tasks: Task[];
  assignees: TaskAssignee[];
  onUpdateTasks: (update: (tasks: Task[]) => Task[]) => void;
}

export function ProjectBoard({
  project,
  projects,
  tasks,
  assignees,
  onUpdateTasks,
}: ProjectBoardProps) {
  const { t, locale } = useI18n();
  const copy = t.desk;
  const idPrefix = useId();
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [transferTask, setTransferTask] = useState<Task | null>(null);
  const [view, setView] = useState<BoardView>('full');
  const [search, setSearch] = useState('');
  const [assigneeFilters, setAssigneeFilters] = useState<string[]>([]);
  const [tagFilters, setTagFilters] = useState<TaskTag[]>([]);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<TaskStatus | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const assigneeById = new Map(assignees.map((assignee) => [assignee.id, assignee]));
  const availableTags = Array.from(
    new Set<string>([...TASK_TAGS, ...tasks.flatMap((task) => task.tagIds)]),
  );
  const searchNeedle = search.trim().toLocaleLowerCase(locale);
  const hasActiveFilters =
    searchNeedle.length > 0 || assigneeFilters.length > 0 || tagFilters.length > 0;
  const visibleTasks = tasks.filter((task) => {
    const matchesTitle =
      searchNeedle.length === 0 || task.title.toLocaleLowerCase(locale).includes(searchNeedle);
    const matchesAssignee =
      assigneeFilters.length === 0 ||
      assigneeFilters.some((filter) =>
        filter === UNASSIGNED_FILTER ? task.assigneeId === null : task.assigneeId === filter,
      );
    const matchesTags =
      tagFilters.length === 0 || tagFilters.some((tag) => task.tagIds.includes(tag));
    return matchesTitle && matchesAssignee && matchesTags;
  });

  const activeTask = activeTaskId ? (tasks.find((task) => task.id === activeTaskId) ?? null) : null;

  const collisionDetection: CollisionDetection = (args) => {
    const collisions = args.pointerCoordinates ? pointerWithin(args) : closestCorners(args);
    const taskCollision = collisions.find(({ id }) => tasks.some((task) => task.id === String(id)));
    if (taskCollision) return [taskCollision];

    const columnCollision = collisions.find(({ id }) =>
      TASK_STATUSES.some((status) => status === String(id)),
    );
    return columnCollision ? [columnCollision] : [];
  };

  function handleDragStart(event: DragStartEvent) {
    setActiveTaskId(String(event.active.id));
    setOverColumn(null);
  }

  function handleDragOver(event: DragOverEvent) {
    setOverColumn(event.over ? getTaskColumn(tasks, String(event.over.id)) : null);
  }

  function handleDragCancel() {
    setActiveTaskId(null);
    setOverColumn(null);
  }

  function toggleAssigneeFilter(value: string) {
    setAssigneeFilters((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    );
  }

  function toggleTagFilter(tag: TaskTag) {
    setTagFilters((current) =>
      current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag],
    );
  }

  function resetFilters() {
    setSearch('');
    setAssigneeFilters([]);
    setTagFilters([]);
  }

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

  function handleTransfer(values: { targetProjectId: string; copy: boolean }) {
    if (!transferTask) return;
    if (!values.copy) {
      onUpdateTasks((current) => current.filter((task) => task.id !== transferTask.id));
    }
    setTransferTask(null);
    setDialog(null);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveTaskId(null);
    setOverColumn(null);

    const { active, over } = event;
    if (!over || active.id === over.id) return;
    if (!getTaskColumn(tasks, String(over.id))) return;

    const activeRect = active.rect.current.translated;
    const afterDrop = Boolean(activeRect && activeRect.top > over.rect.top + over.rect.height / 2);
    onUpdateTasks((current) => moveTask(current, String(active.id), String(over.id), afterDrop));
  }

  const assigneeFilterItems: {
    value: string;
    keepOpen: boolean;
    separator?: boolean;
    label: ReactNode;
  }[] = assignees.map((assignee) => ({
    value: assignee.id,
    keepOpen: true,
    label: (
      <span className="flex flex-1 items-center justify-between gap-3">
        <span className="truncate">{assignee.username}</span>
        {assigneeFilters.includes(assignee.id) && (
          <Check aria-hidden="true" className="size-4 shrink-0" />
        )}
      </span>
    ),
  }));
  assigneeFilterItems.push({
    value: UNASSIGNED_FILTER,
    keepOpen: true,
    separator: true,
    label: (
      <span className="flex flex-1 items-center justify-between gap-3">
        <span className="truncate">{copy.unassigned}</span>
        {assigneeFilters.includes(UNASSIGNED_FILTER) && (
          <Check aria-hidden="true" className="size-4 shrink-0" />
        )}
      </span>
    ),
  });

  const tagFilterItems = availableTags.map((tag) => ({
    value: tag,
    keepOpen: true,
    label: (
      <span className="flex flex-1 items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2">
          <span aria-hidden="true" className={cn('size-2.5 rounded-full', getTagDotStyle(tag))} />
          <span className="truncate">{getTaskTagLabel(tag, copy)}</span>
        </span>
        {tagFilters.includes(tag) && <Check aria-hidden="true" className="size-4 shrink-0" />}
      </span>
    ),
  }));

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragCancel={handleDragCancel}
      onDragEnd={handleDragEnd}
    >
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

        <div
          role="group"
          aria-label={copy.filters.label}
          className="grid gap-3 rounded-xl border border-border bg-card p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
        >
          <div className="w-full sm:max-w-md">
            <SearchField
              label={copy.filters.search}
              placeholder={copy.filters.searchPlaceholder}
              value={search}
              onChange={setSearch}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <DropdownMenu
              align="end"
              onSelect={toggleAssigneeFilter}
              trigger={
                <Button variant="outline" icon={Users}>
                  {assigneeFilters.length > 0
                    ? `${copy.filters.assignees}: ${assigneeFilters.length}`
                    : copy.filters.assignees}
                </Button>
              }
              items={assigneeFilterItems}
            />
            <DropdownMenu
              align="end"
              onSelect={toggleTagFilter}
              trigger={
                <Button variant="outline" icon={Tags}>
                  {tagFilters.length > 0
                    ? `${copy.filters.tags}: ${tagFilters.length}`
                    : copy.filters.tags}
                </Button>
              }
              items={tagFilterItems}
            />
            {hasActiveFilters && (
              <Button variant="ghost" icon={X} onClick={resetFilters}>
                {copy.filters.reset}
              </Button>
            )}
          </div>
        </div>

        {hasActiveFilters && visibleTasks.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title={copy.filters.noResults}
            description={copy.filters.noResultsHint}
          />
        ) : (
          <div className="grid grid-flow-col auto-cols-[minmax(12rem,1fr)] gap-3 overflow-x-auto pb-2">
            {TASK_STATUSES.map((status) => (
              <BoardColumn
                key={status}
                status={status}
                titleId={`${idPrefix}-${status}`}
                tasks={visibleTasks.filter((task) => task.status === status)}
                assigneeById={assigneeById}
                view={view}
                highlighted={overColumn === status}
                onEdit={(task) => setDialog({ kind: 'edit', task })}
              />
            ))}
          </div>
        )}

        {dialog && (
          <TaskDialog
            key={dialog.kind === 'edit' ? dialog.task.id : 'create'}
            open
            task={dialog.kind === 'edit' ? dialog.task : undefined}
            assignees={assignees}
            availableTags={availableTags}
            defaultStatus={dialog.kind === 'create' ? dialog.status : undefined}
            onOpenChange={(open) => {
              if (!open) setDialog(null);
            }}
            onSubmit={saveTask}
            onRequestTransfer={(task) => setTransferTask(task)}
          />
        )}

        {transferTask && (
          <TaskTransferDialog
            open
            projects={projects}
            currentProjectId={project.id}
            onOpenChange={(open) => {
              if (!open) setTransferTask(null);
            }}
            onSubmit={handleTransfer}
          />
        )}
      </div>

      <DragOverlay dropAnimation={null}>
        {activeTask ? (
          <article
            aria-hidden="true"
            className={cn(
              'rounded-lg border border-border bg-card text-card-foreground shadow-lg ring-2 ring-primary/30',
              view === 'compact' ? 'p-1.5' : 'p-2',
            )}
          >
            <TaskCardContent
              task={activeTask}
              assignee={activeTask.assigneeId ? assigneeById.get(activeTask.assigneeId) : undefined}
              view={view}
            />
          </article>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function BoardColumn({
  status,
  titleId,
  tasks,
  assigneeById,
  view,
  highlighted,
  onEdit,
}: {
  status: TaskStatus;
  titleId: string;
  tasks: Task[];
  assigneeById: Map<string, TaskAssignee>;
  view: BoardView;
  highlighted: boolean;
  onEdit: (task: Task) => void;
}) {
  const { t } = useI18n();
  const copy = t.desk;
  const { setNodeRef } = useDroppable({ id: status });

  return (
    <section
      ref={setNodeRef}
      aria-labelledby={titleId}
      className={cn(
        'flex min-h-40 flex-col gap-2 rounded-xl border border-border bg-muted/40 p-2 transition-colors',
        highlighted && 'border-primary',
      )}
    >
      <header className="flex items-center justify-between gap-2 px-1 py-1">
        <h4 id={titleId} className="flex min-w-0 items-center gap-2 text-sm font-semibold">
          <span
            aria-hidden="true"
            className={cn('size-2 shrink-0 rounded-full', STATUS_DOT[status])}
          />
          <span className="truncate">{copy.columns[status]}</span>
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
        transform: isDragging ? undefined : CSS.Translate.toString(transform),
        transition: isDragging ? undefined : transition,
        opacity: isDragging ? 0 : undefined,
      }}
      className={cn(
        'rounded-lg border border-border bg-card text-card-foreground shadow-xs',
        view === 'compact' ? 'p-1.5' : 'p-2',
      )}
    >
      <TaskCardContent
        task={task}
        assignee={assignee}
        view={view}
        onEdit={onEdit}
        dragHandle={dragHandle}
      />
    </article>
  );
}

function TaskCardContent({
  task,
  assignee,
  view,
  onEdit,
  dragHandle,
}: {
  task: Task;
  assignee?: TaskAssignee;
  view: BoardView;
  onEdit?: (task: Task) => void;
  dragHandle?: ReactNode;
}) {
  const { t, locale } = useI18n();
  const copy = t.desk;

  if (view === 'compact') {
    const content = (
      <>
        <span className="min-w-0 flex-1 truncate text-sm font-medium" title={task.title}>
          {task.title}
        </span>
        <span className="shrink-0">
          <StatusBadge status={task.status} />
        </span>
      </>
    );

    return (
      <div className="flex items-center gap-1">
        {onEdit ? (
          <button
            type="button"
            onClick={() => onEdit(task)}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md p-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {content}
          </button>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-2 p-1">{content}</div>
        )}
        {dragHandle}
      </div>
    );
  }

  const content = (
    <>
      <span className="block wrap-break-word text-sm font-medium">{task.title}</span>
      {task.description && (
        <span className="mt-1 line-clamp-3 block text-xs text-muted-foreground">
          {task.description}
        </span>
      )}
      <span className="mt-2 flex flex-wrap items-center gap-1">
        <StatusBadge status={task.status} />
        {task.tagIds.map((tag) => (
          <span
            key={tag}
            className={cn(
              'inline-flex h-5 items-center rounded-md px-1.5 text-[11px] font-medium',
              getTagStyle(tag),
            )}
          >
            {getTaskTagLabel(tag, copy)}
          </span>
        ))}
      </span>
      <span className="mt-3 flex min-w-0 flex-wrap items-center gap-2">
        <Badge variant={PRIORITY_BADGE[task.priority]}>{copy.priorities[task.priority]}</Badge>
        {task.dueDate && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <CalendarDays aria-hidden="true" className="size-3.5" />
            <time dateTime={task.dueDate}>{formatTaskDate(task.dueDate, locale)}</time>
          </span>
        )}
        {assignee ? (
          <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
            <Avatar name={assignee.username} src={assignee.avatarUrl ?? undefined} size="xs" />
            <span className="truncate">{assignee.username}</span>
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">{copy.unassigned}</span>
        )}
      </span>
    </>
  );

  return (
    <div className="flex items-start gap-1">
      {onEdit ? (
        <button
          type="button"
          onClick={() => onEdit(task)}
          className="flex min-w-0 flex-1 cursor-pointer flex-col rounded-md p-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {content}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 flex-col p-1">{content}</div>
      )}
      {dragHandle}
    </div>
  );
}

function StatusBadge({ status }: { status: TaskStatus }) {
  const { t } = useI18n();
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-md px-2 text-xs font-medium',
        STATUS_BADGE[status],
      )}
    >
      {t.desk.columns[status]}
    </span>
  );
}
