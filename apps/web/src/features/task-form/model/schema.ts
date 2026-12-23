import { z } from 'zod';

import { TASK_PRIORITIES } from '@/entities/task';
import type { Dictionary } from '@/shared/i18n';

export function createTaskSchema(errors: Dictionary['desk']['validation']) {
  return z
    .object({
      title: z.string().trim().min(1, errors.titleRequired).max(255, errors.titleMax),
      description: z.string().trim().max(2000, errors.descriptionMax),
      status: z.string().trim().min(1, errors.statusRequired).max(100),
      priority: z.enum(TASK_PRIORITIES),
      assigneeId: z.string().nullable(),
      dueDate: z
        .union([z.literal(''), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, errors.dueDateInvalid)])
        .nullable(),
      tagIds: z.array(z.string().trim().min(1).max(50)),
      checklist: z
        .array(
          z.object({
            id: z.string().min(1),
            title: z
              .string()
              .trim()
              .min(1, errors.checklistItemRequired)
              .max(255, errors.checklistItemMax),
            done: z.boolean(),
          }),
        )
        .max(50, errors.checklistMax),
      attachments: z.array(
        z.object({
          id: z.string().min(1),
          name: z.string().min(1).max(255),
          size: z.number().int().nonnegative(),
          mimeType: z.string().min(1).max(255),
          file: z
            .custom<File>((value) => typeof File !== 'undefined' && value instanceof File)
            .optional(),
        }),
      ),
      isBlocked: z.boolean(),
      blockedReason: z.string().trim().max(500, errors.blockedReasonMax).nullable(),
    })
    .superRefine((values, ctx) => {
      if (values.isBlocked && !values.blockedReason?.trim()) {
        ctx.addIssue({
          code: 'custom',
          path: ['blockedReason'],
          message: errors.blockedReasonRequired,
        });
      }
    });
}

export type TaskFormValues = z.infer<ReturnType<typeof createTaskSchema>>;
