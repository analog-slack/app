'use client';

import * as Modal from '@radix-ui/react-dialog';
import type { ReactElement, ReactNode } from 'react';
import { Button } from '../Button/Button';

interface DialogProps {
  trigger: ReactElement;
  title: string;
  description: string;
  children?: ReactNode;
  cancelLabel: string;
  confirmLabel: string;
  variant?: 'default' | 'destructive';
  loading?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onConfirm: () => void;
}

export function Dialog({
  trigger,
  title,
  description,
  children,
  cancelLabel,
  confirmLabel,
  variant,
  loading,
  open,
  onOpenChange,
  onConfirm,
}: DialogProps) {
  return (
    <Modal.Root open={open} onOpenChange={onOpenChange}>
      <Modal.Trigger asChild>{trigger}</Modal.Trigger>
      <Modal.Portal>
        <Modal.Overlay className="fixed inset-0 z-40 bg-foreground/40" />
        <Modal.Content
          className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-1/2 space-y-4 overflow-y-auto rounded-xl border bg-card p-6 text-card-foreground shadow-xl"
          aria-busy={loading}
        >
          <div>
            <Modal.Title className="font-display text-xl font-semibold">{title}</Modal.Title>
            <Modal.Description className="mt-2 text-sm text-muted-foreground">
              {description}
            </Modal.Description>
          </div>
          {children}
          <div className="flex flex-wrap justify-end gap-2">
            <Modal.Close asChild>
              <Button variant="outline">{cancelLabel}</Button>
            </Modal.Close>
            <Modal.Close asChild>
              <Button variant={variant} loading={loading} onClick={() => onConfirm()}>
                {confirmLabel}
              </Button>
            </Modal.Close>
          </div>
        </Modal.Content>
      </Modal.Portal>
    </Modal.Root>
  );
}
