'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import * as Modal from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { type SubmitEvent, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';

import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  TASK_TAGS,
  type Task,
  type TaskAssignee,
  type TaskStatus,
} from '@/entities/task';
import { useI18n } from '@/shared/i18n';
import { Button, Checkbox, IconButton, Select, Textarea, TextField } from '@/shared/ui';

import { createTaskSchema, type TaskFormValues } from '../model/schema';

export interface TaskDialogProps {
  open: boolean;
  task?: Task;
  assignees: TaskAssignee[];
  defaultStatus?: TaskStatus;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: TaskFormValues) => void | Promise<void>;
}

export function TaskDialog({
  open,
  task,
  assignees,
  defaultStatus = 'todo',
  onOpenChange,
  onSubmit,
}: TaskDialogProps) {
  const { t } = useI18n();
  const copy = t.desk;
  const schema = useMemo(() => createTaskSchema(copy.validation), [copy.validation]);
  const {
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: task?.title ?? '',
      description: task?.description ?? '',
      status: task?.status ?? defaultStatus,
      priority: task?.priority ?? 'medium',
      assigneeId: task?.assigneeId ?? null,
      tagIds: task?.tagIds ?? [],
    },
  });

  function save(event: SubmitEvent<HTMLFormElement>) {
    void handleSubmit(async (values) => {
      clearErrors('root');
      try {
        await onSubmit(values);
        onOpenChange(false);
      } catch {
        setError('root', { message: copy.errors.save });
      }
    })(event);
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!isSubmitting) onOpenChange(nextOpen);
  }

  return (
    <Modal.Root open={open} onOpenChange={handleOpenChange}>
      <Modal.Portal>
        <Modal.Overlay className="fixed inset-0 z-40 bg-foreground/40" />
        <Modal.Content
          aria-busy={isSubmitting}
          className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-1/2 overflow-y-auto rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xl sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <Modal.Title className="font-display text-xl font-semibold tracking-tight">
                {task ? copy.form.editTitle : copy.form.createTitle}
              </Modal.Title>
              <Modal.Description className="mt-2 text-sm text-muted-foreground">
                {copy.form.description}
              </Modal.Description>
            </div>
            <Modal.Close asChild>
              <IconButton icon={X} label={copy.actions.close} disabled={isSubmitting} />
            </Modal.Close>
          </div>

          <form noValidate onSubmit={save} className="mt-5 space-y-4">
            <Controller
              control={control}
              name="title"
              render={({ field }) => (
                <TextField
                  label={copy.fields.title}
                  error={errors.title?.message}
                  maxLength={255}
                  required
                  {...field}
                />
              )}
            />
            <Controller
              control={control}
              name="description"
              render={({ field }) => (
                <Textarea
                  label={copy.fields.description}
                  error={errors.description?.message}
                  maxLength={2000}
                  rows={4}
                  {...field}
                />
              )}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select label={copy.fields.status} {...field}>
                    {TASK_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {copy.columns[status]}
                      </option>
                    ))}
                  </Select>
                )}
              />
              <Controller
                control={control}
                name="priority"
                render={({ field }) => (
                  <Select label={copy.fields.priority} {...field}>
                    {TASK_PRIORITIES.map((priority) => (
                      <option key={priority} value={priority}>
                        {copy.priorities[priority]}
                      </option>
                    ))}
                  </Select>
                )}
              />
            </div>
            <Controller
              control={control}
              name="assigneeId"
              render={({ field }) => (
                <Select
                  label={copy.fields.assignee}
                  value={field.value ?? ''}
                  onBlur={field.onBlur}
                  onChange={(value) => field.onChange(value === '' ? null : value)}
                >
                  <option value="">{copy.unassigned}</option>
                  {assignees.map((assignee) => (
                    <option key={assignee.id} value={assignee.id}>
                      {assignee.username}
                    </option>
                  ))}
                </Select>
              )}
            />
            <Controller
              control={control}
              name="tagIds"
              render={({ field }) => (
                <fieldset className="grid gap-1.5">
                  <legend className="text-sm font-medium">{copy.fields.tags}</legend>
                  <div className="flex flex-wrap gap-x-4 gap-y-2">
                    {TASK_TAGS.map((tag) => (
                      <Checkbox
                        key={tag}
                        label={copy.tags[tag]}
                        checked={field.value.includes(tag)}
                        onChange={(checked) =>
                          field.onChange(
                            checked
                              ? [...field.value, tag]
                              : field.value.filter((item) => item !== tag),
                          )
                        }
                      />
                    ))}
                  </div>
                </fieldset>
              )}
            />

            {errors.root?.message && (
              <p role="alert" className="text-sm text-destructive">
                {errors.root.message}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                {copy.actions.cancel}
              </Button>
              <Button type="submit" loading={isSubmitting}>
                {copy.actions.save}
              </Button>
            </div>
          </form>
        </Modal.Content>
      </Modal.Portal>
    </Modal.Root>
  );
}
