import type { BoardDto, TaskDto } from '@packages/api';
import { expect, it } from 'vitest';

import { applyBoardMove } from './board-cache';

const creator = { id: 'member-ada', username: 'Ada Lovelace', avatarUrl: null };

function makeTask(id: string, statusId: string, position: number): TaskDto {
  return {
    id,
    projectId: 'project-web',
    statusId,
    title: id,
    description: null,
    priority: 'medium',
    dueDate: null,
    position,
    isBlocked: false,
    blockedReason: null,
    createdBy: creator.id,
    assigneeId: null,
    assignee: null,
    creator,
    tags: [],
    checklist: [],
    attachments: [],
    createdAt: null,
    updatedAt: null,
  };
}

function makeBoard(tasks: TaskDto[]): BoardDto {
  const counts = new Map<string, number>();
  for (const task of tasks) counts.set(task.statusId, (counts.get(task.statusId) ?? 0) + 1);
  const statuses = [
    { id: 'status-todo', key: 'todo', name: 'Нужно сделать' },
    { id: 'status-progress', key: 'inProgress', name: 'В работе' },
  ];
  return {
    version: 1,
    columns: statuses.map((status, position) => ({
      ...status,
      position,
      isDefault: true,
      taskCount: counts.get(status.id) ?? 0,
    })),
    tags: [],
    tasks,
    total: tasks.length,
    page: 1,
    pageSize: 50,
    totalPages: 1,
  };
}

it('moves a task inline while preserving the rest of the column', () => {
  const board = makeBoard([
    makeTask('a', 'status-todo', 0),
    makeTask('b', 'status-todo', 1),
    makeTask('c', 'status-todo', 2),
  ]);

  const result = applyBoardMove(board, {
    taskId: 'c',
    statusId: 'status-todo',
    position: 0,
  });

  expect(
    result.tasks
      .filter((task) => task.statusId === 'status-todo')
      .sort((left, right) => left.position - right.position)
      .map((task) => [task.id, task.position]),
  ).toEqual([
    ['c', 0],
    ['a', 1],
    ['b', 2],
  ]);
});

it('moves a task between columns and updates column counters', () => {
  const board = makeBoard([
    makeTask('a', 'status-todo', 0),
    makeTask('b', 'status-todo', 1),
    makeTask('x', 'status-progress', 0),
    makeTask('y', 'status-progress', 1),
  ]);

  const result = applyBoardMove(board, {
    taskId: 'a',
    statusId: 'status-progress',
    position: 1,
  });

  expect(
    result.tasks
      .filter((task) => task.statusId === 'status-progress')
      .sort((left, right) => left.position - right.position)
      .map((task) => task.id),
  ).toEqual(['x', 'a', 'y']);
  expect(
    result.tasks
      .filter((task) => task.statusId === 'status-todo')
      .sort((left, right) => left.position - right.position)
      .map((task) => [task.id, task.position]),
  ).toEqual([['b', 0]]);
  expect(result.columns.map((column) => column.taskCount)).toEqual([1, 3]);
});
