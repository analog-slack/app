import { expect, it } from 'vitest';

import { moveTask, type Task } from '@/entities/task';

function createTask(id: string, status: Task['status']): Task {
  return {
    id,
    title: id,
    description: '',
    status,
    priority: 'medium',
    assigneeId: null,
    dueDate: null,
    tagIds: [],
    checklist: [],
    attachments: [],
    isBlocked: false,
    blockedReason: null,
  };
}

function ids(tasks: Task[]) {
  return tasks.map((task) => task.id);
}

it('reorders tasks inside one column without changing their statuses', () => {
  const tasks = [
    createTask('a', 'todo'),
    createTask('x', 'inProgress'),
    createTask('b', 'todo'),
    createTask('c', 'todo'),
  ];

  const result = moveTask(tasks, 'a', 'c');

  expect(ids(result)).toEqual(['x', 'b', 'c', 'a']);
  expect(result.filter((task) => task.status === 'todo').map((task) => task.id)).toEqual([
    'b',
    'c',
    'a',
  ]);
});

it('moves a task to another column before the target card', () => {
  const tasks = [
    createTask('a', 'todo'),
    createTask('x', 'inProgress'),
    createTask('y', 'inProgress'),
  ];

  const result = moveTask(tasks, 'a', 'y');

  expect(ids(result)).toEqual(['x', 'a', 'y']);
  expect(result.find((task) => task.id === 'a')?.status).toBe('inProgress');
});

it('moves a task to another column after the target card', () => {
  const tasks = [
    createTask('a', 'todo'),
    createTask('x', 'inProgress'),
    createTask('y', 'inProgress'),
  ];

  const result = moveTask(tasks, 'a', 'y', true);

  expect(ids(result)).toEqual(['x', 'y', 'a']);
});

it('appends a task when it is dropped on an empty column', () => {
  const tasks = [createTask('a', 'todo'), createTask('x', 'inProgress')];

  const result = moveTask(tasks, 'a', 'done');

  expect(ids(result)).toEqual(['x', 'a']);
  expect(result.find((task) => task.id === 'a')?.status).toBe('done');
});

it('appends a task to a custom column', () => {
  const tasks = [createTask('a', 'todo')];

  const result = moveTask(tasks, 'a', 'custom-test', false, ['todo', 'custom-test']);

  expect(result.find((task) => task.id === 'a')?.status).toBe('custom-test');
});

it('ignores unknown targets and dropping onto itself', () => {
  const tasks = [createTask('a', 'todo')];

  expect(moveTask(tasks, 'a', 'a')).toBe(tasks);
  expect(moveTask(tasks, 'a', 'missing')).toBe(tasks);
  expect(moveTask(tasks, 'missing', 'a')).toBe(tasks);
});
