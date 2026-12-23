'use client';

import { useProjectsListOwnedProjects } from '@packages/api';
import * as Modal from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useState } from 'react';

import { useI18n } from '@/shared/i18n';
import { useDialogFocusReturn } from '@/shared/lib';
import { Button, Checkbox, IconButton, Select } from '@/shared/ui';

export interface TaskTransferValues {
  targetProjectId: string;
  targetWorkspaceId: string;
  copy: boolean;
}

export interface TaskTransferDialogProps {
  open: boolean;
  currentProjectId: string;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: TaskTransferValues) => Promise<void>;
}

export function TaskTransferDialog({
  open,
  currentProjectId,
  onOpenChange,
  onSubmit,
}: TaskTransferDialogProps) {
  const { t } = useI18n();
  const copy = t.desk;
  const dialogFocus = useDialogFocusReturn();
  const ownedProjects = useProjectsListOwnedProjects({
    query: { enabled: open, retry: false },
  });
  const [targetProjectId, setTargetProjectId] = useState('');
  const [copyTask, setCopyTask] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const targets = (ownedProjects.data ?? []).filter((project) => project.id !== currentProjectId);
  const target = targets.find((project) => project.id === targetProjectId);

  async function submit() {
    if (!target || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        targetProjectId: target.id,
        targetWorkspaceId: target.workspaceId,
        copy: copyTask,
      });
      onOpenChange(false);
    } catch {
      setError(copy.transfer.failed);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!submitting) onOpenChange(nextOpen);
      }}
    >
      <Modal.Portal>
        <Modal.Overlay className="fixed inset-0 z-[60] bg-foreground/40" />
        <Modal.Content
          {...dialogFocus}
          aria-busy={submitting}
          className="fixed top-1/2 left-1/2 z-[70] max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-1/2 overflow-y-auto rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xl sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <Modal.Title className="font-display text-xl font-semibold tracking-tight">
                {copy.transfer.title}
              </Modal.Title>
              <Modal.Description className="mt-2 text-sm text-muted-foreground">
                {copy.transfer.description}
              </Modal.Description>
            </div>
            <Modal.Close asChild>
              <IconButton icon={X} label={copy.actions.close} disabled={submitting} />
            </Modal.Close>
          </div>

          <div className="mt-5 space-y-4">
            {ownedProjects.isPending ? (
              <p role="status" className="text-sm text-muted-foreground">
                {copy.transfer.loading}
              </p>
            ) : ownedProjects.isError ? (
              <p role="alert" className="text-sm text-destructive">
                {copy.transfer.error}
              </p>
            ) : targets.length > 0 ? (
              <Select
                label={copy.transfer.project}
                value={targetProjectId}
                disabled={submitting}
                onChange={(value) => {
                  setTargetProjectId(value);
                  setError(null);
                }}
              >
                <option value="">{copy.transfer.selectProject}</option>
                {targets.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name} — {project.workspaceName}
                  </option>
                ))}
              </Select>
            ) : (
              <p role="status" className="text-sm text-muted-foreground">
                {copy.transfer.noProjects}
              </p>
            )}

            <div className="grid gap-1">
              <Checkbox
                label={copy.transfer.copy}
                checked={copyTask}
                disabled={!target || submitting}
                onChange={setCopyTask}
              />
              {copyTask && (
                <p className="text-xs text-muted-foreground">{copy.transfer.attachmentsNote}</p>
              )}
            </div>

            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => onOpenChange(false)}
              >
                {copy.actions.cancel}
              </Button>
              <Button
                type="button"
                loading={submitting}
                disabled={!target || submitting}
                onClick={() => void submit()}
              >
                {copyTask ? copy.actions.copyTask : copy.actions.moveTask}
              </Button>
            </div>
          </div>
        </Modal.Content>
      </Modal.Portal>
    </Modal.Root>
  );
}
