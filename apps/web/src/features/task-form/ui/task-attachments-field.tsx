'use client';

import { Download, Paperclip, Trash2 } from 'lucide-react';
import { type ChangeEvent, type DragEvent, useRef, useState } from 'react';

import type { TaskAttachment } from '@/entities/task';
import { cn } from '@/lib/utils';
import { type Locale, useI18n } from '@/shared/i18n';
import { createId, formatFileSize } from '@/shared/lib';
import { Attachment, Button, IconButton, InlineError, Skeleton } from '@/shared/ui';

export interface TaskAttachmentsFieldProps {
  value: TaskAttachment[];
  onChange: (value: TaskAttachment[]) => void;
  loading?: boolean;
  disabled?: boolean;
  error?: string;
  getDownloadUrl?: (attachment: TaskAttachment) => string;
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
  getDownloadUrl,
}: TaskAttachmentsFieldProps) {
  const { t, locale } = useI18n();
  const copy = t.desk;
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const canDrop = !disabled && !loading;
  const dropActive = isDragging && canDrop;

  function appendFiles(files: File[]) {
    if (files.length === 0) return;
    onChange([
      ...value,
      ...files.map((file) => ({
        id: createId(),
        name: file.name,
        size: file.size,
        mimeType: file.type || 'application/octet-stream',
        file,
      })),
    ]);
  }

  function addFiles(event: ChangeEvent<HTMLInputElement>) {
    appendFiles(Array.from(event.currentTarget.files ?? []));
    event.currentTarget.value = '';
  }

  function hasFileDrag(event: DragEvent<HTMLFieldSetElement>) {
    return Array.from(event.dataTransfer.types).includes('Files');
  }

  function handleDragEnter(event: DragEvent<HTMLFieldSetElement>) {
    if (!hasFileDrag(event) || !canDrop) return;
    event.preventDefault();
    dragDepthRef.current += 1;
    setIsDragging(true);
  }

  function handleDragOver(event: DragEvent<HTMLFieldSetElement>) {
    if (!hasFileDrag(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = canDrop ? 'copy' : 'none';
  }

  function handleDragLeave(event: DragEvent<HTMLFieldSetElement>) {
    if (!hasFileDrag(event)) return;
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLFieldSetElement>) {
    event.preventDefault();
    dragDepthRef.current = 0;
    setIsDragging(false);
    if (!canDrop || !hasFileDrag(event)) return;
    appendFiles(Array.from(event.dataTransfer.files));
  }

  function removeFile(id: string) {
    onChange(value.filter((file) => file.id !== id));
  }

  return (
    <fieldset
      className={cn(
        'grid min-w-0 gap-2 rounded-xl border border-dashed border-border p-3 transition-colors',
        dropActive && 'border-primary bg-primary/5',
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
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
                      <span className="flex items-center gap-1">
                        {file.file === undefined && getDownloadUrl && (
                          <a
                            href={getDownloadUrl(file)}
                            download
                            aria-label={`${copy.attachments.download}: ${file.name}`}
                            className="inline-flex aspect-square h-8 items-center justify-center rounded-md px-0 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                          >
                            <Download aria-hidden="true" className="size-4" />
                          </a>
                        )}
                        <IconButton
                          size="sm"
                          icon={Trash2}
                          label={`${copy.attachments.remove}: ${file.name}`}
                          onClick={() => removeFile(file.id)}
                        />
                      </span>
                    }
                  />
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Button
              type="button"
              variant="outline"
              icon={Paperclip}
              onClick={() => inputRef.current?.click()}
            >
              {copy.attachments.add}
            </Button>
            <p aria-live="polite" className="text-xs text-muted-foreground">
              {dropActive ? copy.attachments.dropActive : copy.attachments.dropHint}
            </p>
            <input ref={inputRef} type="file" multiple className="hidden" onChange={addFiles} />
          </div>
          {error && <InlineError>{error}</InlineError>}
        </>
      )}
    </fieldset>
  );
}
