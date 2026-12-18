'use client';

import type { WorkspaceProjectDto } from '@packages/api';
import * as Modal from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useState } from 'react';

import { useI18n } from '@/shared/i18n';
import { useDialogFocusReturn } from '@/shared/lib';
import { Button, Checkbox, IconButton, Select } from '@/shared/ui';

export interface TaskTransferDialogProps {
  open: boolean;
  projects: WorkspaceProjectDto[];
  currentProjectId: string;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: { targetProjectId: string; copy: boolean }) => void;
}

export function TaskTransferDialog({
  open,
  projects,
  currentProjectId,
  onOpenChange,
  onSubmit,
}: TaskTransferDialogProps) {
  const { t } = useI18n();
  const copy = t.desk;
  const dialogFocus = useDialogFocusReturn();
  const [targetProjectId, setTargetProjectId] = useState('');
  const [copyTask, setCopyTask] = useState(false);
  const targetProjects = projects.filter((project) => project.id !== currentProjectId);
  const hasTargets = targetProjects.length > 0;

  function submit() {
    if (!targetProjectId) return;
    onSubmit({ targetProjectId, copy: copyTask });
    onOpenChange(false);
  }

  return (
    <Modal.Root open={open} onOpenChange={onOpenChange}>
      <Modal.Portal>
        <Modal.Overlay className="fixed inset-0 z-[60] bg-foreground/40" />
        <Modal.Content
          {...dialogFocus}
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
              <IconButton icon={X} label={copy.actions.close} />
            </Modal.Close>
          </div>

          <div className="mt-5 space-y-4">
            {hasTargets ? (
              <Select
                label={copy.transfer.project}
                value={targetProjectId}
                onChange={setTargetProjectId}
              >
                <option value="">{copy.transfer.selectProject}</option>
                {targetProjects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </Select>
            ) : (
              <p role="status" className="text-sm text-muted-foreground">
                {copy.transfer.noProjects}
              </p>
            )}

            <Checkbox
              label={copy.transfer.copy}
              checked={copyTask}
              disabled={!hasTargets}
              onChange={setCopyTask}
            />

            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                {copy.actions.cancel}
              </Button>
              <Button type="button" disabled={!targetProjectId} onClick={submit}>
                {copyTask ? copy.actions.copyTask : copy.actions.moveTask}
              </Button>
            </div>
          </div>
        </Modal.Content>
      </Modal.Portal>
    </Modal.Root>
  );
}
