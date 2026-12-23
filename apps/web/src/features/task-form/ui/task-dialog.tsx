'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import * as Modal from '@radix-ui/react-dialog';
import { ArrowRightLeft, X } from 'lucide-react';
import { type SubmitEvent, useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';

import {
  getTaskColumnTitle,
  TASK_PRIORITIES,
  type Task,
  type TaskAssignee,
  type TaskColumn,
  type TaskStatus,
  type TaskTagOption,
} from '@/entities/task';
import { useI18n } from '@/shared/i18n';
import { useDialogFocusReturn } from '@/shared/lib';
import { Button, Checkbox, DateField, IconButton, Select, Textarea, TextField } from '@/shared/ui';

import { createTaskSchema, type TaskFormValues } from '../model/schema';
import { TaskAttachmentsField } from './task-attachments-field';
import { TaskChecklistField } from './task-checklist-field';
import { TaskTagsField } from './task-tags-field';

export interface TaskDialogProps {
  open: boolean;
  task?: Task;
  assignees: TaskAssignee[];
  availableTags: TaskTagOption[];
  columns: TaskColumn[];
  defaultStatus?: TaskStatus;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: TaskFormValues) => void | Promise<void>;
  onCreateTag: (name: string) => Promise<TaskTagOption>;
  getAttachmentUrl?: (taskId: string, attachmentId: string) => string;
  allowCreateTag?: boolean;
  readOnly?: boolean;
  onRequestTransfer?: (task: Task) => void;
}

export function TaskDialog({
  open,
  task,
  assignees,
  availableTags,
  columns,
  defaultStatus = columns[0]?.id ?? 'todo',
  onOpenChange,
  onSubmit,
  onCreateTag,
  getAttachmentUrl,
  allowCreateTag = true,
  readOnly = false,
  onRequestTransfer,
}: TaskDialogProps) {
  const { t } = useI18n();
  const copy = t.desk;
  const dialogFocus = useDialogFocusReturn();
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
      dueDate: task?.dueDate ?? '',
      tagIds: task?.tagIds ?? [],
      checklist: task?.checklist ?? [],
      attachments: task?.attachments ?? [],
      isBlocked: task?.isBlocked ?? false,
      blockedReason: task?.blockedReason ?? '',
    },
  });
  const isBlocked = useWatch({ control, name: 'isBlocked' });

  function save(event: SubmitEvent<HTMLFormElement>) {
    void handleSubmit(async (values) => {
      clearErrors('root');
      try {
        await onSubmit({
          ...values,
          dueDate: values.dueDate || null,
          blockedReason: values.isBlocked ? values.blockedReason?.trim() || null : null,
        });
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
          {...dialogFocus}
          aria-busy={isSubmitting}
          className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl -translate-1/2 overflow-y-auto rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xl sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <Modal.Title className="font-display text-xl font-semibold tracking-tight">
                {task ? copy.form.editTitle : copy.form.createTitle}
              </Modal.Title>
              <Modal.Description className="mt-2 text-sm text-muted-foreground">
                {readOnly ? copy.project.readOnly : copy.form.description}
              </Modal.Description>
            </div>
            <Modal.Close asChild>
              <IconButton icon={X} label={copy.actions.close} disabled={isSubmitting} />
            </Modal.Close>
          </div>

          <form noValidate onSubmit={save} className="mt-5 space-y-4">
            <fieldset disabled={readOnly} className="space-y-4">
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
                    <Select label={copy.fields.status} error={errors.status?.message} {...field}>
                      {columns.map((column) => (
                        <option key={column.id} value={column.id}>
                          {getTaskColumnTitle(column, copy)}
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
                name="dueDate"
                render={({ field }) => (
                  <DateField
                    label={copy.fields.dueDate}
                    error={errors.dueDate?.message}
                    value={field.value ?? ''}
                    onBlur={field.onBlur}
                    onChange={field.onChange}
                  />
                )}
              />
              <Controller
                control={control}
                name="tagIds"
                render={({ field }) => (
                  <TaskTagsField
                    availableTags={availableTags}
                    value={field.value}
                    onChange={field.onChange}
                    onCreateTag={onCreateTag}
                    allowCreate={allowCreateTag}
                  />
                )}
              />
              <Controller
                control={control}
                name="checklist"
                render={({ field }) => (
                  <TaskChecklistField value={field.value} onChange={field.onChange} />
                )}
              />
              <Controller
                control={control}
                name="attachments"
                render={({ field }) => (
                  <TaskAttachmentsField
                    value={field.value}
                    onChange={field.onChange}
                    getDownloadUrl={
                      task && getAttachmentUrl
                        ? (attachment) => getAttachmentUrl(task.id, attachment.id)
                        : undefined
                    }
                  />
                )}
              />
              <div className="grid gap-2">
                <Controller
                  control={control}
                  name="isBlocked"
                  render={({ field }) => (
                    <Checkbox
                      label={copy.fields.blockTask}
                      checked={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
                {isBlocked && (
                  <Controller
                    control={control}
                    name="blockedReason"
                    render={({ field }) => (
                      <Textarea
                        label={copy.fields.blockedReason}
                        error={errors.blockedReason?.message}
                        placeholder={copy.fields.blockedReasonPlaceholder}
                        maxLength={500}
                        rows={2}
                        value={field.value ?? ''}
                        onBlur={field.onBlur}
                        onChange={field.onChange}
                      />
                    )}
                  />
                )}
              </div>
            </fieldset>

            {errors.root?.message && (
              <p role="alert" className="text-sm text-destructive">
                {errors.root.message}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-2">
              {task && onRequestTransfer && !readOnly && (
                <Button
                  type="button"
                  variant="outline"
                  icon={ArrowRightLeft}
                  onClick={() => onRequestTransfer(task)}
                  disabled={isSubmitting}
                >
                  {copy.actions.transferTask}
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                {readOnly ? copy.actions.close : copy.actions.cancel}
              </Button>
              {!readOnly && (
                <Button type="submit" loading={isSubmitting}>
                  {copy.actions.save}
                </Button>
              )}
            </div>
          </form>
        </Modal.Content>
      </Modal.Portal>
    </Modal.Root>
  );
}
