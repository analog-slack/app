'use client';

import { Check, ChevronDown, Tags } from 'lucide-react';
import { useState } from 'react';

import { getTaskTagLabel } from '@/entities/task';
import { cn } from '@/lib/utils';
import { useI18n } from '@/shared/i18n';
import { Button, DropdownMenu, Input } from '@/shared/ui';

export function TaskTagsField({
  value,
  onChange,
  availableTags,
}: {
  value: string[];
  onChange: (value: string[]) => void;
  availableTags: string[];
}) {
  const { t, locale } = useI18n();
  const copy = t.desk;
  const [customTags, setCustomTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');
  const options = Array.from(new Set([...availableTags, ...customTags]));
  const selectedLabels = value.map((tag) => getTaskTagLabel(tag, copy));

  function toggleTag(tag: string) {
    onChange(value.includes(tag) ? value.filter((item) => item !== tag) : [...value, tag]);
  }

  function addCustomTag() {
    const label = newTag.trim();
    if (!label) return;

    const existing = options.find((tag) => {
      const optionLabel = getTaskTagLabel(tag, copy);
      return (
        tag.toLocaleLowerCase(locale) === label.toLocaleLowerCase(locale) ||
        optionLabel.toLocaleLowerCase(locale) === label.toLocaleLowerCase(locale)
      );
    });

    if (existing) {
      if (!value.includes(existing)) onChange([...value, existing]);
      setNewTag('');
      return;
    }

    setCustomTags((current) => [...current, label]);
    onChange([...value, label]);
    setNewTag('');
  }

  const items = options.map((tag) => ({
    value: tag,
    keepOpen: true,
    label: (
      <span className="flex flex-1 items-center justify-between gap-3">
        <span className="truncate">{getTaskTagLabel(tag, copy)}</span>
        {value.includes(tag) && <Check aria-hidden="true" className="size-4 shrink-0" />}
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
      <div
        className="flex gap-2"
        onKeyDown={(event) => {
          if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
            event.preventDefault();
            addCustomTag();
          }
        }}
      >
        <Input
          aria-label={copy.fields.newTag}
          placeholder={copy.fields.newTagPlaceholder}
          value={newTag}
          maxLength={50}
          autoComplete="off"
          onChange={setNewTag}
        />
        <Button
          type="button"
          variant="secondary"
          className="h-11 shrink-0"
          disabled={newTag.trim().length === 0}
          onClick={addCustomTag}
        >
          {copy.actions.addTag}
        </Button>
      </div>
    </fieldset>
  );
}
