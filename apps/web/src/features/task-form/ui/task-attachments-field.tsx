'use client';

import { Paperclip, Trash2 } from 'lucide-react';
import { type ChangeEvent, useRef } from 'react';

import type { TaskAttachment } from '@/entities/task';
import { type Locale, useI18n } from '@/shared/i18n';
import { formatFileSize } from '@/shared/lib';
import { Attachment, Button, IconButton, InlineError, Skeleton } from '@/shared/ui';

export interface TaskAttachmentsFieldProps {
  value: TaskAttachment[];
  onChange: (value: TaskAttachment[]) => void;
  loading?: boolean;
  disabled?: boolean;
  error?: string;
}

function getFileType(name: string, fallback: string, locale: Locale): string {
  const dotIndex = name.lastIndexOf('.');
  if (dotIndex <= 0 || dotIndex === name.length - 1) return fallback;
  return name.slice(dotIndex + 1).toLocaleUpperCase(locale);
}

export function TaskAttachmentsField({
  value,
  onChange,
  loading = false,
  disabled = false,
  error,
}: TaskAttachmentsFieldProps) {
  const { t, locale } = useI18n();
  const copy = t.desk;
  const inputRef = useRef<HTMLInputElement>(null);

  function addFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    if (files.length === 0) return;
    onChange([
      ...value,
      ...files.map((file) => ({
        id: crypto.randomUUID(),
        name: file.name,
        size: file.size,
        mimeType: file.type || 'application/octet-stream',
      })),
    ]);
    event.currentTarget.value = '';
  }

  function removeFile(id: string) {
    onChange(value.filter((file) => file.id !== id));
  }

  return (
    <fieldset
      className="grid gap-2"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      <legend className="text-sm font-medium">{copy.attachments.title}</legend>
      {loading ? (
        <div role="status" className="space-y-2">
          <span className="sr-only">{copy.attachments.loading}</span>
          <Skeleton className="h-[74px]" />
          <Skeleton className="h-[74px]" />
        </div>
      ) : (
        <>
          {value.length === 0 ? (
            <p className="text-sm text-muted-foreground">{copy.attachments.empty}</p>
          ) : (
            <ul className="space-y-2">
              {value.map((file) => (
                <li key={file.id}>
                  <Attachment
                    name={file.name}
                    details={`${getFileType(file.name, copy.attachments.file, locale)} · ${formatFileSize(file.size, locale)}`}
                    action={
                      <IconButton
                        size="sm"
                        icon={Trash2}
                        label={`${copy.attachments.remove}: ${file.name}`}
                        onClick={() => removeFile(file.id)}
                      />
                    }
                  />
                </li>
              ))}
            </ul>
          )}
          <div>
            <Button
              type="button"
              variant="outline"
              icon={Paperclip}
              onClick={() => inputRef.current?.click()}
            >
              {copy.attachments.add}
            </Button>
            <input ref={inputRef} type="file" multiple className="hidden" onChange={addFiles} />
          </div>
          {error && <InlineError>{error}</InlineError>}
        </>
      )}
    </fieldset>
  );
}
