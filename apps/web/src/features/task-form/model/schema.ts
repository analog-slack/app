import { z } from 'zod';

import { TASK_PRIORITIES, TASK_STATUSES, TASK_TAGS } from '@/entities/task';
import type { Dictionary } from '@/shared/i18n';

export function createTaskSchema(errors: Dictionary['desk']['validation']) {
  return z.object({
    title: z.string().trim().min(1, errors.titleRequired).max(255, errors.titleMax),
    description: z.string().trim().max(2000, errors.descriptionMax),
    status: z.enum(TASK_STATUSES),
    priority: z.enum(TASK_PRIORITIES),
    assigneeId: z.string().nullable(),
    tagIds: z.array(z.enum(TASK_TAGS)),
  });
}

export type TaskFormValues = z.infer<ReturnType<typeof createTaskSchema>>;
