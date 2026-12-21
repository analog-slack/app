import type { BoardDto, TaskDto, TaskTagDto } from '@packages/api';

import { DEFAULT_TASK_STATUS_SERVER_NAMES, isDefaultTaskStatus } from './columns';
import type { BoardView, Task, TaskColumn, TaskTagOption } from './types';

function taskColumnFromStatus(status: {
  id: string;
  key: string | null;
  name: string;
}): TaskColumn {
  const key = status.key && isDefaultTaskStatus(status.key) ? status.key : null;
  return {
    id: status.id,
    key: status.key,
    title: key && status.name === DEFAULT_TASK_STATUS_SERVER_NAMES[key] ? null : status.name,
  };
}

function taskTagFromDto(tag: TaskTagDto): TaskTagOption {
  return { id: tag.id, key: tag.key, name: tag.name };
}

export function taskFromDto(task: TaskDto): Task {
  return {
    id: task.id,
    title: task.title,
    description: task.description ?? '',
    status: task.statusId,
    priority: task.priority,
    assigneeId: task.assigneeId,
    dueDate: task.dueDate,
    tagIds: task.tags.map((tag) => tag.id),
    checklist: task.checklist.map((item) => ({
      id: item.id,
      title: item.title,
      done: item.done,
    })),
    attachments: task.attachments.map((attachment) => ({
      id: attachment.id,
      name: attachment.name,
      size: attachment.size,
      mimeType: attachment.mimeType,
    })),
    isBlocked: task.isBlocked,
    blockedReason: task.blockedReason,
  };
}

export function boardFromDto(board: BoardDto): BoardView {
  const columns = [...board.columns]
    .sort((left, right) => left.position - right.position)
    .map(taskColumnFromStatus);
  const columnOrder = new Map(columns.map((column, index) => [column.id, index]));
  const tasks = [...board.tasks]
    .sort((left, right) => {
      const leftColumn = columnOrder.get(left.statusId) ?? Number.MAX_SAFE_INTEGER;
      const rightColumn = columnOrder.get(right.statusId) ?? Number.MAX_SAFE_INTEGER;
      return (
        leftColumn - rightColumn ||
        left.position - right.position ||
        left.id.localeCompare(right.id)
      );
    })
    .map(taskFromDto);

  return {
    version: board.version,
    columns,
    tasks,
    tags: board.tags.map(taskTagFromDto),
  };
}

export function taskColumnFromTaskStatus(status: {
  id: string;
  key: string | null;
  name: string;
}): TaskColumn {
  return taskColumnFromStatus(status);
}
