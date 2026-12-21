'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

import type { TaskChecklistItem } from '@/entities/task';
import { useI18n } from '@/shared/i18n';
import { createId } from '@/shared/lib';
import { Button, Checkbox, IconButton, InlineError, Input, Skeleton } from '@/shared/ui';

export interface TaskChecklistFieldProps {
  value: TaskChecklistItem[];
  onChange: (value: TaskChecklistItem[]) => void;
  loading?: boolean;
  disabled?: boolean;
  error?: string;
}

export function TaskChecklistField({
  value,
  onChange,
  loading = false,
  disabled = false,
  error,
}: TaskChecklistFieldProps) {
  const { t } = useI18n();
  const copy = t.desk;
  const [newItem, setNewItem] = useState('');

  function addItem() {
    const title = newItem.trim();
    if (!title) return;
    onChange([...value, { id: createId(), title, done: false }]);
    setNewItem('');
  }

  function toggleItem(id: string, done: boolean) {
    onChange(value.map((item) => (item.id === id ? { ...item, done } : item)));
  }

  function removeItem(id: string) {
    onChange(value.filter((item) => item.id !== id));
  }

  return (
    <fieldset
      className="grid gap-2"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      <legend className="text-sm font-medium">{copy.checklist.title}</legend>
      {loading ? (
        <div role="status" className="space-y-2">
          <span className="sr-only">{copy.checklist.loading}</span>
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-5 w-1/2" />
        </div>
      ) : (
        <>
          {value.length === 0 ? (
            <p className="text-sm text-muted-foreground">{copy.checklist.empty}</p>
          ) : (
            <ul className="space-y-1.5">
              {value.map((item) => (
                <li key={item.id} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1">
                    <Checkbox
                      label={item.title}
                      checked={item.done}
                      onChange={(done) => toggleItem(item.id, done)}
                    />
                  </span>
                  <IconButton
                    size="sm"
                    icon={Trash2}
                    label={`${copy.checklist.remove}: ${item.title}`}
                    onClick={() => removeItem(item.id)}
                  />
                </li>
              ))}
            </ul>
          )}
          <div
            className="flex gap-2"
            onKeyDown={(event) => {
              if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
                event.preventDefault();
                addItem();
              }
            }}
          >
            <Input
              aria-label={copy.checklist.newItem}
              placeholder={copy.checklist.newItemPlaceholder}
              value={newItem}
              maxLength={255}
              autoComplete="off"
              onChange={setNewItem}
            />
            <Button
              type="button"
              variant="secondary"
              icon={Plus}
              className="h-11 shrink-0"
              disabled={newItem.trim().length === 0}
              onClick={addItem}
            >
              {copy.checklist.add}
            </Button>
          </div>
          {error && <InlineError>{error}</InlineError>}
        </>
      )}
    </fieldset>
  );
}
