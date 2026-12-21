'use client';

import type { BoardColumnInputDto } from '@packages/api';
import * as Modal from '@radix-ui/react-dialog';
import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react';
import { type SubmitEvent, useState } from 'react';

import { getTaskColumnSaveTitle, getTaskColumnTitle, type TaskColumn } from '@/entities/task';
import { useI18n } from '@/shared/i18n';
import { createId, useDialogFocusReturn } from '@/shared/lib';
import { Button, IconButton, InlineError, Input, Skeleton } from '@/shared/ui';

export interface BoardColumnsDialogProps {
  open: boolean;
  columns: TaskColumn[];
  taskCountByColumn: Record<string, number>;
  loading?: boolean;
  disabled?: boolean;
  error?: string | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (columns: BoardColumnInputDto[]) => void;
}

interface ColumnDraft {
  /** Локальный ключ для списка; у новой колонки ещё нет серверного id. */
  key: string;
  id?: string;
  title: string;
}

export function BoardColumnsDialog({
  open,
  columns,
  taskCountByColumn,
  loading = false,
  disabled = false,
  error = null,
  onOpenChange,
  onSubmit,
}: BoardColumnsDialogProps) {
  const { t, locale } = useI18n();
  const copy = t.desk;
  const settings = copy.columnsSettings;
  const dialogFocus = useDialogFocusReturn();
  const formDisabled = disabled || loading;
  const [draft, setDraft] = useState<ColumnDraft[]>(() =>
    columns.map((column) => ({
      key: column.id,
      id: column.id,
      title: getTaskColumnTitle(column, copy),
    })),
  );
  const [newColumn, setNewColumn] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const hasColumnsWithTasks = draft.some(
    (column) => column.id && (taskCountByColumn[column.id] ?? 0) > 0,
  );

  function updateTitle(key: string, title: string) {
    setDraft((current) =>
      current.map((column) => (column.key === key ? { ...column, title } : column)),
    );
    setFormError(null);
  }

  function moveColumn(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= draft.length) return;
    setDraft((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setFormError(null);
  }

  function removeColumn(column: ColumnDraft) {
    if (column.id && (taskCountByColumn[column.id] ?? 0) > 0) {
      setFormError(settings.deleteHint);
      return;
    }
    if (draft.length <= 1) return;
    setDraft((current) => current.filter((item) => item.key !== column.key));
    setFormError(null);
  }

  function addColumn() {
    const title = newColumn.trim();
    if (!title) return;
    setDraft((current) => [...current, { key: `custom-${createId()}`, title }]);
    setNewColumn('');
    setFormError(null);
  }

  function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (formDisabled) return;
    const normalized = draft.map((column) => ({ ...column, title: column.title.trim() }));
    if (normalized.some((column) => column.title.length === 0)) {
      setFormError(settings.emptyError);
      return;
    }
    if (normalized.some((column) => column.title.length > 50)) {
      setFormError(settings.titleMax);
      return;
    }
    const titles = normalized.map((column) => column.title.toLocaleLowerCase(locale));
    if (new Set(titles).size !== titles.length) {
      setFormError(settings.duplicateError);
      return;
    }

    onSubmit(
      normalized.map((column) => {
        const original = column.id ? columns.find((item) => item.id === column.id) : undefined;
        const title = original
          ? getTaskColumnSaveTitle(original, column.title, copy)
          : column.title;
        return column.id ? { id: column.id, title } : { title };
      }),
    );
  }

  return (
    <Modal.Root open={open} onOpenChange={onOpenChange}>
      <Modal.Portal>
        <Modal.Overlay className="fixed inset-0 z-40 bg-foreground/40" />
        <Modal.Content
          {...dialogFocus}
          aria-busy={loading || undefined}
          aria-describedby="board-columns-description"
          className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-1/2 overflow-y-auto rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xl sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <Modal.Title className="font-display text-xl font-semibold tracking-tight">
                {settings.title}
              </Modal.Title>
              <Modal.Description
                id="board-columns-description"
                className="mt-2 text-sm text-muted-foreground"
              >
                {settings.description}
              </Modal.Description>
            </div>
            <Modal.Close asChild>
              <IconButton icon={X} label={copy.actions.close} />
            </Modal.Close>
          </div>

          <form noValidate onSubmit={save} className="mt-5 space-y-4">
            <fieldset disabled={formDisabled} className="space-y-4">
              {loading ? (
                <div role="status" aria-label={settings.loading} className="space-y-2">
                  <Skeleton className="h-11" />
                  <Skeleton className="h-11" />
                  <Skeleton className="h-11" />
                </div>
              ) : (
                <>
                  <ul className="space-y-2">
                    {draft.map((column, index) => {
                      const taskCount = column.id ? (taskCountByColumn[column.id] ?? 0) : 0;
                      return (
                        <li key={column.key} className="flex items-center gap-2">
                          <Input
                            aria-label={`${settings.columnName}: ${column.title}`}
                            value={column.title}
                            maxLength={50}
                            onChange={(value) => updateTitle(column.key, value)}
                          />
                          <IconButton
                            icon={ArrowUp}
                            size="sm"
                            label={`${settings.moveUp}: ${column.title}`}
                            disabled={index === 0}
                            onClick={() => moveColumn(index, -1)}
                          />
                          <IconButton
                            icon={ArrowDown}
                            size="sm"
                            label={`${settings.moveDown}: ${column.title}`}
                            disabled={index === draft.length - 1}
                            onClick={() => moveColumn(index, 1)}
                          />
                          <IconButton
                            icon={Trash2}
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            label={`${settings.remove}: ${column.title}`}
                            disabled={taskCount > 0 || draft.length <= 1}
                            onClick={() => removeColumn(column)}
                          />
                        </li>
                      );
                    })}
                  </ul>

                  {hasColumnsWithTasks && (
                    <p className="text-sm text-muted-foreground">{settings.deleteHint}</p>
                  )}

                  {formError && <InlineError>{formError}</InlineError>}
                  {error && <InlineError>{error}</InlineError>}

                  <div
                    className="flex gap-2"
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
                        event.preventDefault();
                        addColumn();
                      }
                    }}
                  >
                    <Input
                      aria-label={settings.newColumn}
                      placeholder={settings.newColumnPlaceholder}
                      value={newColumn}
                      maxLength={50}
                      autoComplete="off"
                      onChange={setNewColumn}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      icon={Plus}
                      className="h-11 shrink-0"
                      disabled={newColumn.trim().length === 0}
                      onClick={addColumn}
                    >
                      {settings.add}
                    </Button>
                  </div>
                </>
              )}

              <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  {copy.actions.cancel}
                </Button>
                <Button type="submit">{copy.actions.save}</Button>
              </div>
            </fieldset>
          </form>
        </Modal.Content>
      </Modal.Portal>
    </Modal.Root>
  );
}
