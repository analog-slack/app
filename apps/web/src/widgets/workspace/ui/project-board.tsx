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
import type {
  BoardColumnInputDto,
  TasksBoardOrder,
  TasksBoardSort,
  WorkspaceProjectDto,
} from '@packages/api';
import {
  CalendarDays,
  Check,
  CircleAlert,
  Flag,
  LayoutGrid,
  List,
  ListChecks,
  Paperclip,
  Plus,
  SearchX,
  Settings,
  Settings2,
  Tags,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useId, useState, type ReactNode } from 'react';

import {
  DUE_DATE_FILTERS,
  getTaskColumnDefaultStatus,
  getTaskColumnTitle,
  getTaskTagLabel,
  getTodayDate,
  matchesDueDateFilters,
  moveTask,
  TASK_PRIORITIES,
  TASK_TAGS,
  type DefaultTaskStatus,
  type DefaultTaskTag,
  type DueDateFilter,
  type Task,
  type TaskAssignee,
  type TaskColumn,
  type TaskPriority,
  type TaskStatus,
  type TaskTag,
  type TaskTagOption,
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
  InlineError,
  SearchField,
  Select,
} from '@/shared/ui';

import { BoardColumnsDialog } from './board-columns-dialog';

const UNASSIGNED_FILTER = '__unassigned__';
const BOARD_SORT_FIELDS: TasksBoardSort[] = [
  'position',
  'title',
  'priority',
  'dueDate',
  'createdAt',
  'updatedAt',
];
const BOARD_PAGE_SIZES = [10, 25, 50, 100];

export interface BoardFilters {
  search: string;
  assigneeFilters: string[];
  priorityFilters: TaskPriority[];
  dueDateFilters: DueDateFilter[];
  tagFilters: TaskTag[];
}

export const EMPTY_BOARD_FILTERS: BoardFilters = {
  search: '',
  assigneeFilters: [],
  priorityFilters: [],
  dueDateFilters: [],
  tagFilters: [],
};

export interface BoardQueryControls {
  sort: TasksBoardSort;
  order: TasksBoardOrder;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onSortChange: (sort: TasksBoardSort) => void;
  onOrderChange: (order: TasksBoardOrder) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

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

const STATUS_BADGE: Record<DefaultTaskStatus, string> = {
  todo: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
  inProgress: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  review: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  done: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
};

const STATUS_DOT: Record<DefaultTaskStatus, string> = {
  todo: 'bg-slate-500',
  inProgress: 'bg-sky-500',
  review: 'bg-amber-500',
  done: 'bg-emerald-500',
};

function getStatusBadgeStyle(column: TaskColumn): string {
  const status = getTaskColumnDefaultStatus(column);
  return status ? STATUS_BADGE[status] : 'bg-secondary text-secondary-foreground';
}

function getStatusDotStyle(column: TaskColumn): string {
  const status = getTaskColumnDefaultStatus(column);
  return status ? STATUS_DOT[status] : 'bg-muted-foreground/60';
}

type DialogState = { kind: 'create'; status: TaskStatus } | { kind: 'edit'; task: Task };
type BoardView = 'compact' | 'full';

function getDefaultTag(tag: string, tags: readonly TaskTagOption[]): DefaultTaskTag | undefined {
  const key = tags.find((item) => item.id === tag)?.key;
  return key ? TASK_TAGS.find((item) => item === key) : undefined;
}

function getTagStyle(tag: TaskTag, tags: readonly TaskTagOption[]): string {
  const defaultTag = getDefaultTag(tag, tags);
  return defaultTag ? TAG_STYLE[defaultTag] : 'bg-secondary text-secondary-foreground';
}

function getTagDotStyle(tag: TaskTag, tags: readonly TaskTagOption[]): string {
  const defaultTag = getDefaultTag(tag, tags);
  return defaultTag ? TAG_DOT[defaultTag] : 'bg-muted-foreground/60';
}

function formatTaskDate(value: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(
    new Date(`${value}T00:00:00.000Z`),
  );
}

function getTaskColumn(tasks: Task[], id: string, columns: TaskColumn[]): TaskStatus | null {
  const column = columns.find((item) => item.id === id);
  if (column) return column.id;
  return tasks.find((task) => task.id === id)?.status ?? null;
}

export interface ProjectBoardProps {
  project: WorkspaceProjectDto;
  tasks: Task[];
  columns: TaskColumn[];
  tags: TaskTagOption[];
  assignees: TaskAssignee[];
  boardVersion: number;
  initialTaskId?: string | null;
  onSaveTask: (values: TaskFormValues, task?: Task) => Promise<void>;
  onMoveTask: (move: {
    taskId: string;
    statusId: string;
    position: number;
    expectedVersion: number;
  }) => Promise<void>;
  onSaveColumns: (columns: BoardColumnInputDto[]) => Promise<void>;
  onCreateTag: (name: string) => Promise<TaskTagOption>;
  getAttachmentUrl?: (taskId: string, attachmentId: string) => string;
  onManageProject?: () => void;
  serverFiltered?: boolean;
  onFiltersChange?: (filters: BoardFilters) => void;
  queryControls?: BoardQueryControls;
  onTransferTask?: (
    taskId: string,
    targetProjectId: string,
    targetWorkspaceId: string,
    copy: boolean,
  ) => Promise<void>;
}

export function ProjectBoard({
  project,
  tasks,
  columns,
  tags,
  assignees,
  boardVersion,
  initialTaskId,
  onSaveTask,
  onMoveTask,
  onSaveColumns,
  onCreateTag,
  getAttachmentUrl,
  onManageProject,
  serverFiltered = false,
  onFiltersChange,
  queryControls,
  onTransferTask,
}: ProjectBoardProps) {
  const { t, locale } = useI18n();
  const copy = t.desk;
  const idPrefix = useId();
  const [dialog, setDialog] = useState<DialogState | null>(() => {
    if (!initialTaskId) return null;
    const task = tasks.find((item) => item.id === initialTaskId);
    return task ? { kind: 'edit', task } : null;
  });
  const [columnsDialogOpen, setColumnsDialogOpen] = useState(false);
  const [columnsSaving, setColumnsSaving] = useState(false);
  const [columnsError, setColumnsError] = useState<string | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);
  const [view, setView] = useState<BoardView>('full');
  const [search, setSearch] = useState('');
  const [assigneeFilters, setAssigneeFilters] = useState<string[]>([]);
  const [priorityFilters, setPriorityFilters] = useState<TaskPriority[]>([]);
  const [dueDateFilters, setDueDateFilters] = useState<DueDateFilter[]>([]);
  const [tagFilters, setTagFilters] = useState<TaskTag[]>([]);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<TaskStatus | null>(null);
  const [transferTask, setTransferTask] = useState<Task | null>(null);
  const readOnly = Boolean(project.archivedAt);
  const canManageBoard = project.role !== 'member';
  useEffect(() => {
    onFiltersChange?.({ search, assigneeFilters, priorityFilters, dueDateFilters, tagFilters });
  }, [onFiltersChange, search, assigneeFilters, priorityFilters, dueDateFilters, tagFilters]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const assigneeById = new Map(assignees.map((assignee) => [assignee.id, assignee]));
  const searchNeedle = search.trim().toLocaleLowerCase(locale);
  const today = getTodayDate();
  const hasActiveFilters =
    searchNeedle.length > 0 ||
    assigneeFilters.length > 0 ||
    priorityFilters.length > 0 ||
    dueDateFilters.length > 0 ||
    tagFilters.length > 0;
  const queryNarrowsTasks =
    serverFiltered &&
    (hasActiveFilters ||
      Boolean(
        queryControls &&
        (queryControls.sort !== 'position' ||
          queryControls.order !== 'asc' ||
          queryControls.page > 1 ||
          queryControls.total > tasks.length),
      ));
  const dragDisabled = readOnly || queryNarrowsTasks;
  const visibleTasks = serverFiltered
    ? tasks
    : tasks.filter((task) => {
        const matchesTitle =
          searchNeedle.length === 0 || task.title.toLocaleLowerCase(locale).includes(searchNeedle);
        const matchesAssignee =
          assigneeFilters.length === 0 ||
          assigneeFilters.some((filter) =>
            filter === UNASSIGNED_FILTER ? task.assigneeId === null : task.assigneeId === filter,
          );
        const matchesPriority =
          priorityFilters.length === 0 || priorityFilters.includes(task.priority);
        const matchesDueDate = matchesDueDateFilters(task.dueDate, dueDateFilters, today);
        const matchesTags =
          tagFilters.length === 0 || tagFilters.some((tag) => task.tagIds.includes(tag));
        return matchesTitle && matchesAssignee && matchesPriority && matchesDueDate && matchesTags;
      });

  const activeTask = activeTaskId ? (tasks.find((task) => task.id === activeTaskId) ?? null) : null;
  const activeColumn = activeTask
    ? (columns.find((column) => column.id === activeTask.status) ?? {
        id: activeTask.status,
        title: null,
      })
    : null;

  const collisionDetection: CollisionDetection = (args) => {
    const collisions = args.pointerCoordinates ? pointerWithin(args) : closestCorners(args);
    const taskCollision = collisions.find(({ id }) => tasks.some((task) => task.id === String(id)));
    if (taskCollision) return [taskCollision];

    const columnCollision = collisions.find(({ id }) =>
      columns.some((column) => column.id === String(id)),
    );
    return columnCollision ? [columnCollision] : [];
  };

  function handleDragStart(event: DragStartEvent) {
    if (dragDisabled) return;
    setActiveTaskId(String(event.active.id));
    setOverColumn(null);
  }

  function handleDragOver(event: DragOverEvent) {
    setOverColumn(event.over ? getTaskColumn(tasks, String(event.over.id), columns) : null);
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

  function togglePriorityFilter(priority: TaskPriority) {
    setPriorityFilters((current) =>
      current.includes(priority)
        ? current.filter((item) => item !== priority)
        : [...current, priority],
    );
  }

  function toggleDueDateFilter(filter: DueDateFilter) {
    setDueDateFilters((current) =>
      current.includes(filter) ? current.filter((item) => item !== filter) : [...current, filter],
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
    setPriorityFilters([]);
    setDueDateFilters([]);
    setTagFilters([]);
  }

  async function saveTask(values: TaskFormValues) {
    await onSaveTask(values, dialog?.kind === 'edit' ? dialog.task : undefined);
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveTaskId(null);
    setOverColumn(null);
    if (dragDisabled) return;

    const { active, over } = event;
    if (!over || active.id === over.id) return;
    if (!getTaskColumn(tasks, String(over.id), columns)) return;

    const activeRect = active.rect.current.translated;
    const afterDrop = Boolean(activeRect && activeRect.top > over.rect.top + over.rect.height / 2);
    const nextTasks = moveTask(
      tasks,
      String(active.id),
      String(over.id),
      afterDrop,
      columns.map((column) => column.id),
    );
    const taskId = String(active.id);
    const movedTask = nextTasks.find((task) => task.id === taskId);
    if (!movedTask) return;
    const position = nextTasks
      .filter((task) => task.status === movedTask.status)
      .findIndex((task) => task.id === movedTask.id);
    try {
      await onMoveTask({
        taskId,
        statusId: movedTask.status,
        position,
        expectedVersion: boardVersion,
      });
      setMoveError(null);
    } catch {
      setMoveError(copy.errors.move);
    }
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

  const tagFilterItems = tags.map((tag) => ({
    value: tag.id,
    keepOpen: true,
    label: (
      <span className="flex flex-1 items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className={cn('size-2.5 rounded-full', getTagDotStyle(tag.id, tags))}
          />
          <span className="truncate">{getTaskTagLabel(tag.id, copy, tags)}</span>
        </span>
        {tagFilters.includes(tag.id) && <Check aria-hidden="true" className="size-4 shrink-0" />}
      </span>
    ),
  }));

  const priorityFilterItems = TASK_PRIORITIES.map((priority) => ({
    value: priority,
    keepOpen: true,
    label: (
      <span className="flex flex-1 items-center justify-between gap-3">
        <span className="truncate">{copy.priorities[priority]}</span>
        {priorityFilters.includes(priority) && (
          <Check aria-hidden="true" className="size-4 shrink-0" />
        )}
      </span>
    ),
  }));

  const dueDateFilterItems = DUE_DATE_FILTERS.map((filter) => ({
    value: filter,
    keepOpen: true,
    label: (
      <span className="flex flex-1 items-center justify-between gap-3">
        <span className="truncate">{copy.filters.dueDateOptions[filter]}</span>
        {dueDateFilters.includes(filter) && (
          <Check aria-hidden="true" className="size-4 shrink-0" />
        )}
      </span>
    ),
  }));

  const taskCountByColumn = Object.fromEntries(
    columns.map((column) => [column.id, tasks.filter((task) => task.status === column.id).length]),
  );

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
            {onManageProject && (
              <Button variant="outline" icon={Settings} onClick={onManageProject}>
                {copy.project.manage}
              </Button>
            )}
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
            {canManageBoard && !readOnly && (
              <Button
                variant="outline"
                icon={Settings2}
                onClick={() => {
                  setColumnsError(null);
                  setColumnsDialogOpen(true);
                }}
              >
                {copy.columnsSettings.action}
              </Button>
            )}
            {!readOnly && (
              <Button
                icon={Plus}
                onClick={() => setDialog({ kind: 'create', status: columns[0]?.id ?? 'todo' })}
              >
                {copy.actions.createTask}
              </Button>
            )}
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
              onSelect={(value) => {
                const priority = TASK_PRIORITIES.find((item) => item === value);
                if (priority) togglePriorityFilter(priority);
              }}
              trigger={
                <Button variant="outline" icon={Flag}>
                  {priorityFilters.length > 0
                    ? `${copy.filters.priority}: ${priorityFilters.length}`
                    : copy.filters.priority}
                </Button>
              }
              items={priorityFilterItems}
            />
            <DropdownMenu
              align="end"
              onSelect={(value) => {
                const filter = DUE_DATE_FILTERS.find((item) => item === value);
                if (filter) toggleDueDateFilter(filter);
              }}
              trigger={
                <Button variant="outline" icon={CalendarDays}>
                  {dueDateFilters.length > 0
                    ? `${copy.filters.dueDate}: ${dueDateFilters.length}`
                    : copy.filters.dueDate}
                </Button>
              }
              items={dueDateFilterItems}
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

        {queryControls && (
          <div
            role="group"
            aria-label={copy.pagination.label}
            className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-border bg-card p-3"
          >
            <div className="flex flex-wrap items-end gap-3">
              <Select
                label={copy.sorting.label}
                value={queryControls.sort}
                onChange={(value) => {
                  const next = BOARD_SORT_FIELDS.find((field) => field === value);
                  if (next) queryControls.onSortChange(next);
                }}
              >
                {BOARD_SORT_FIELDS.map((field) => (
                  <option key={field} value={field}>
                    {copy.sorting.fields[field]}
                  </option>
                ))}
              </Select>
              <Select
                label={copy.sorting.order}
                value={queryControls.order}
                onChange={(value) => {
                  if (value === 'asc' || value === 'desc') queryControls.onOrderChange(value);
                }}
              >
                <option value="asc">{copy.sorting.asc}</option>
                <option value="desc">{copy.sorting.desc}</option>
              </Select>
              <Select
                label={copy.pagination.pageSize}
                value={String(queryControls.pageSize)}
                onChange={(value) => {
                  const next = Number(value);
                  if (BOARD_PAGE_SIZES.includes(next)) queryControls.onPageSizeChange(next);
                }}
              >
                {BOARD_PAGE_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {copy.pagination.page(queryControls.page, queryControls.totalPages)} ·{' '}
                {copy.pagination.total(queryControls.total)}
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={queryControls.page <= 1}
                onClick={() => queryControls.onPageChange(queryControls.page - 1)}
              >
                {copy.pagination.previous}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={queryControls.page >= queryControls.totalPages}
                onClick={() => queryControls.onPageChange(queryControls.page + 1)}
              >
                {copy.pagination.next}
              </Button>
            </div>
          </div>
        )}

        {queryNarrowsTasks && !readOnly && (
          <p className="text-sm text-muted-foreground">{copy.pagination.dragDisabled}</p>
        )}

        {moveError && <InlineError>{moveError}</InlineError>}

        {hasActiveFilters && visibleTasks.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title={copy.filters.noResults}
            description={copy.filters.noResultsHint}
          />
        ) : (
          <div className="grid grid-flow-col auto-cols-[minmax(12rem,1fr)] gap-3 overflow-x-auto pb-2">
            {columns.map((column) => (
              <BoardColumn
                key={column.id}
                column={column}
                titleId={`${idPrefix}-${column.id}`}
                tasks={visibleTasks.filter((task) => task.status === column.id)}
                tags={tags}
                assigneeById={assigneeById}
                view={view}
                highlighted={overColumn === column.id}
                readOnly={dragDisabled}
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
            availableTags={tags}
            columns={columns}
            defaultStatus={dialog.kind === 'create' ? dialog.status : undefined}
            onOpenChange={(open) => {
              if (!open) setDialog(null);
            }}
            onSubmit={saveTask}
            onCreateTag={onCreateTag}
            allowCreateTag={canManageBoard && !readOnly}
            readOnly={readOnly}
            getAttachmentUrl={getAttachmentUrl}
            onRequestTransfer={onTransferTask ? (task) => setTransferTask(task) : undefined}
          />
        )}

        {transferTask && onTransferTask && (
          <TaskTransferDialog
            open
            currentProjectId={project.id}
            onOpenChange={(open) => {
              if (!open) setTransferTask(null);
            }}
            onSubmit={async (values) => {
              await onTransferTask(
                transferTask.id,
                values.targetProjectId,
                values.targetWorkspaceId,
                values.copy,
              );
              setTransferTask(null);
              setDialog(null);
            }}
          />
        )}

        {columnsDialogOpen && (
          <BoardColumnsDialog
            open
            disabled={columnsSaving}
            error={columnsError}
            columns={columns}
            taskCountByColumn={taskCountByColumn}
            onOpenChange={(open) => {
              if (!open && !columnsSaving) {
                setColumnsDialogOpen(false);
                setColumnsError(null);
              }
            }}
            onSubmit={(nextColumns) => {
              setColumnsError(null);
              setColumnsSaving(true);
              void onSaveColumns(nextColumns)
                .then(() => setColumnsDialogOpen(false))
                .catch(() => setColumnsError(copy.errors.saveColumns))
                .finally(() => setColumnsSaving(false));
            }}
          />
        )}
      </div>

      <DragOverlay dropAnimation={null}>
        {activeTask && activeColumn ? (
          <article
            aria-hidden="true"
            className={cn(
              'rounded-lg border border-border bg-card text-card-foreground shadow-lg ring-2 ring-primary/30',
              view === 'compact' ? 'p-1.5' : 'p-2',
            )}
          >
            <TaskCardContent
              task={activeTask}
              column={activeColumn}
              tags={tags}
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
  column,
  titleId,
  tasks,
  tags,
  assigneeById,
  view,
  highlighted,
  readOnly,
  onEdit,
}: {
  column: TaskColumn;
  titleId: string;
  tasks: Task[];
  tags: TaskTagOption[];
  assigneeById: Map<string, TaskAssignee>;
  view: BoardView;
  highlighted: boolean;
  readOnly: boolean;
  onEdit: (task: Task) => void;
}) {
  const { t } = useI18n();
  const copy = t.desk;
  const { setNodeRef } = useDroppable({ id: column.id, disabled: readOnly });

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
            className={cn('size-2 shrink-0 rounded-full', getStatusDotStyle(column))}
          />
          <span className="truncate">{getTaskColumnTitle(column, copy)}</span>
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
                column={column}
                tags={tags}
                assignee={task.assigneeId ? assigneeById.get(task.assigneeId) : undefined}
                view={view}
                onEdit={onEdit}
                readOnly={readOnly}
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
  column,
  tags,
  assignee,
  view,
  onEdit,
  readOnly,
}: {
  task: Task;
  column: TaskColumn;
  tags: TaskTagOption[];
  assignee?: TaskAssignee;
  view: BoardView;
  onEdit: (task: Task) => void;
  readOnly: boolean;
}) {
  const { t } = useI18n();
  const copy = t.desk;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    disabled: readOnly,
  });
  const dragHandle = readOnly ? undefined : (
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
        column={column}
        tags={tags}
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
  column,
  tags,
  assignee,
  view,
  onEdit,
  dragHandle,
}: {
  task: Task;
  column: TaskColumn;
  tags: TaskTagOption[];
  assignee?: TaskAssignee;
  view: BoardView;
  onEdit?: (task: Task) => void;
  dragHandle?: ReactNode;
}) {
  const { t, locale } = useI18n();
  const copy = t.desk;
  const checklistDone = task.checklist.filter((item) => item.done).length;
  const checklistTotal = task.checklist.length;

  if (view === 'compact') {
    const content = (
      <>
        <span className="min-w-0 flex-1 truncate text-sm font-medium" title={task.title}>
          {task.title}
        </span>
        {task.isBlocked && (
          <CircleAlert
            aria-label={copy.fields.blocked}
            className="size-3.5 shrink-0 text-destructive"
          />
        )}
        <span className="shrink-0">
          <StatusBadge column={column} />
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
      {task.isBlocked && (
        <span className="mt-2 flex items-start gap-1.5 text-xs text-destructive">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          <span className="wrap-break-word">{task.blockedReason ?? copy.fields.blocked}</span>
        </span>
      )}
      <span className="mt-2 flex flex-wrap items-center gap-1">
        <StatusBadge column={column} />
        {task.isBlocked && <Badge variant="destructive">{copy.fields.blocked}</Badge>}
        {task.tagIds.map((tag) => (
          <span
            key={tag}
            className={cn(
              'inline-flex h-5 items-center rounded-md px-1.5 text-[11px] font-medium',
              getTagStyle(tag, tags),
            )}
          >
            {getTaskTagLabel(tag, copy, tags)}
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
        {checklistTotal > 0 && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <ListChecks aria-hidden="true" className="size-3.5" />
            {copy.checklist.progress(checklistDone, checklistTotal)}
          </span>
        )}
        {task.attachments.length > 0 && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Paperclip aria-hidden="true" className="size-3.5" />
            {copy.attachments.count(task.attachments.length)}
          </span>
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

function StatusBadge({ column }: { column: TaskColumn }) {
  const { t } = useI18n();
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-md px-2 text-xs font-medium',
        getStatusBadgeStyle(column),
      )}
    >
      {getTaskColumnTitle(column, t.desk)}
    </span>
  );
}
