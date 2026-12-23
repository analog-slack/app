'use client';

import { Check, ChevronDown, Tags } from 'lucide-react';
import { useState } from 'react';

import { getTaskTagLabel, type TaskTagOption } from '@/entities/task';
import { cn } from '@/lib/utils';
import { useI18n } from '@/shared/i18n';
import { Button, DropdownMenu, InlineError, Input } from '@/shared/ui';

export function TaskTagsField({
  value,
  onChange,
  availableTags,
  onCreateTag,
  allowCreate = true,
}: {
  value: string[];
  onChange: (value: string[]) => void;
  availableTags: TaskTagOption[];
  onCreateTag: (name: string) => Promise<TaskTagOption>;
  allowCreate?: boolean;
}) {
  const { t, locale } = useI18n();
  const copy = t.desk;
  const [createdTags, setCreatedTags] = useState<TaskTagOption[]>([]);
  const [newTag, setNewTag] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const options = Array.from(
    new Map([...availableTags, ...createdTags].map((tag) => [tag.id, tag])).values(),
  );
  const selectedLabels = value.map((tag) => getTaskTagLabel(tag, copy, options));

  function toggleTag(tag: string) {
    onChange(value.includes(tag) ? value.filter((item) => item !== tag) : [...value, tag]);
  }

  async function addCustomTag() {
    const label = newTag.trim();
    if (!label || adding) return;

    const needle = label.toLocaleLowerCase(locale);
    const existing = options.find((tag) => {
      const optionLabel = getTaskTagLabel(tag.id, copy, options);
      return (
        tag.name.toLocaleLowerCase(locale) === needle ||
        optionLabel.toLocaleLowerCase(locale) === needle
      );
    });

    if (existing) {
      if (!value.includes(existing.id)) onChange([...value, existing.id]);
      setNewTag('');
      setError(null);
      return;
    }

    setAdding(true);
    setError(null);
    try {
      const created = await onCreateTag(label);
      setCreatedTags((current) => [...current.filter((tag) => tag.id !== created.id), created]);
      if (!value.includes(created.id)) onChange([...value, created.id]);
      setNewTag('');
    } catch {
      setError(copy.errors.tag);
    } finally {
      setAdding(false);
    }
  }

  const items = options.map((tag) => ({
    value: tag.id,
    keepOpen: true,
    label: (
      <span className="flex flex-1 items-center justify-between gap-3">
        <span className="truncate">{getTaskTagLabel(tag.id, copy, options)}</span>
        {value.includes(tag.id) && <Check aria-hidden="true" className="size-4 shrink-0" />}
      </span>
    ),
  }));

  return (
    <fieldset className="grid gap-1.5">
      <legend className="text-sm font-medium">{copy.fields.tags}</legend>
      <DropdownMenu
        align="start"
        onSelect={toggleTag}
        items={items}
        trigger={
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full justify-between border-input bg-card font-normal"
          >
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <Tags aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <span className={cn('truncate', value.length === 0 && 'text-muted-foreground')}>
                {selectedLabels.length > 0
                  ? selectedLabels.join(', ')
                  : copy.fields.tagsPlaceholder}
              </span>
            </span>
            <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          </Button>
        }
      />
      {allowCreate && (
        <div
          className="flex gap-2"
          onKeyDown={(event) => {
            if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
              event.preventDefault();
              void addCustomTag();
            }
          }}
        >
          <Input
            aria-label={copy.fields.newTag}
            placeholder={copy.fields.newTagPlaceholder}
            value={newTag}
            maxLength={50}
            autoComplete="off"
            disabled={adding}
            onChange={(next) => {
              setNewTag(next);
              setError(null);
            }}
          />
          <Button
            type="button"
            variant="secondary"
            className="h-11 shrink-0"
            loading={adding}
            disabled={newTag.trim().length === 0}
            onClick={() => void addCustomTag()}
          >
            {copy.actions.addTag}
          </Button>
        </div>
      )}
      {error && <InlineError>{error}</InlineError>}
    </fieldset>
  );
}
