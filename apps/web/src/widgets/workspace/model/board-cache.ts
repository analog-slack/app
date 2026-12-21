import type { BoardDto } from '@packages/api';

export interface BoardMove {
  taskId: string;
  statusId: string;
  position: number;
}

function byPosition(left: BoardDto['tasks'][number], right: BoardDto['tasks'][number]) {
  return left.position - right.position || left.id.localeCompare(right.id);
}

/** Повторяет серверный перенос задачи, чтобы доска не «прыгала» до ответа API. */
export function applyBoardMove(board: BoardDto, move: BoardMove): BoardDto {
  const movingTask = board.tasks.find((task) => task.id === move.taskId);
  if (!movingTask) return board;
  if (!board.columns.some((column) => column.id === move.statusId)) return board;

  const targetTasks = board.tasks
    .filter((task) => task.statusId === move.statusId && task.id !== move.taskId)
    .sort(byPosition);
  if (move.position < 0 || move.position > targetTasks.length) return board;

  const orderedTarget = [...targetTasks];
  orderedTarget.splice(move.position, 0, { ...movingTask, statusId: move.statusId });

  const nextPositions = new Map<string, { statusId: string; position: number }>();
  orderedTarget.forEach((task, index) => {
    nextPositions.set(task.id, { statusId: move.statusId, position: index });
  });

  if (movingTask.statusId !== move.statusId) {
    const sourceTasks = board.tasks
      .filter((task) => task.statusId === movingTask.statusId && task.id !== move.taskId)
      .sort(byPosition);
    sourceTasks.forEach((task, index) => {
      nextPositions.set(task.id, { statusId: movingTask.statusId, position: index });
    });
  }

  const tasks = board.tasks.map((task) => {
    const next = nextPositions.get(task.id);
    return next ? { ...task, ...next } : task;
  });
  const counts = new Map<string, number>();
  for (const task of tasks) {
    counts.set(task.statusId, (counts.get(task.statusId) ?? 0) + 1);
  }
  const columns = board.columns.map((column) => ({
    ...column,
    taskCount: counts.get(column.id) ?? 0,
  }));

  return { ...board, columns, tasks };
}
