import { arrayMove } from '@dnd-kit/sortable';

import { TASK_STATUSES, type Task } from './types';

/**
 * Moves a task after a drag-and-drop.
 * `overId` is either a task id (insert relative to that task) or a column id
 * (append to that column). `after` is only used when dropping onto a task from
 * another column.
 */
export function moveTask(
  tasks: Task[],
  activeId: string,
  overId: string,
  after = false,
  columnIds: readonly string[] = TASK_STATUSES,
): Task[] {
  if (activeId === overId) return tasks;

  const activeTask = tasks.find((task) => task.id === activeId);
  if (!activeTask) return tasks;

  const overTask = tasks.find((task) => task.id === overId);
  if (overTask) {
    if (activeTask.status === overTask.status) {
      const activeIndex = tasks.findIndex((task) => task.id === activeId);
      const overIndex = tasks.findIndex((task) => task.id === overId);
      return arrayMove(tasks, activeIndex, overIndex);
    }

    const withoutActive = tasks.filter((task) => task.id !== activeId);
    const overIndex = withoutActive.findIndex((task) => task.id === overId);
    const insertAt = overIndex + (after ? 1 : 0);
    const next = [...withoutActive];
    next.splice(insertAt, 0, { ...activeTask, status: overTask.status });
    return next;
  }

  const targetStatus = columnIds.find((status) => status === overId);
  if (!targetStatus) return tasks;

  const withoutActive = tasks.filter((task) => task.id !== activeId);
  return [...withoutActive, { ...activeTask, status: targetStatus }];
}
