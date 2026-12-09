'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle } from 'lucide-react';
import { type SubmitEvent, useEffect, useId, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { getApiErrorStatus } from '@/shared/api';
import { ROUTES } from '@/shared/config';
import { useI18n } from '@/shared/i18n';
import { TextField } from '@/shared/ui';

import {
  createActionSchema,
  getActionDescription,
  isDestructive,
  type ActionResult,
  type ActionValues,
  type WorkspaceAction,
} from '../model/actions';

export function WorkspaceDialog({
  action,
  onSubmit,
  onClose,
  onSaved,
}: {
  action: WorkspaceAction;
  onSubmit: (values: ActionValues) => Promise<ActionResult>;
  onClose: () => void;
  onSaved: (action: WorkspaceAction) => void | Promise<void>;
}) {
  const { t } = useI18n();
  const copy = t.workspaces;
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement>(null);
  const workspaceForm = action.kind === 'createWorkspace' || action.kind === 'editWorkspace';
  const destructive = isDestructive(action);
  const description = getActionDescription(action, copy);
  const [link, setLink] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const linkInput = useRef<HTMLInputElement>(null);
  const editing = action.kind === 'editWorkspace' ? action.workspace : undefined;
  const {
    control,
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<ActionValues>({
    resolver: zodResolver(createActionSchema(action, copy)),
    defaultValues: {
      name: editing?.name ?? '',
      slug: editing?.slug ?? '',
      description: '',
      expiration: 'unlimited',
      expiresInDays: '',
      role: action.kind === 'changeRole' && action.member.role === 'admin' ? 'admin' : 'member',
    },
  });
  const expiration = useWatch({ control, name: 'expiration' });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const trigger = document.activeElement;
    triggerRef.current = trigger instanceof HTMLElement ? trigger : null;
    dialog.showModal();
    if (destructive) {
      cancelRef.current?.focus();
    } else {
      dialog.querySelector<HTMLElement>('input, select')?.focus();
    }
    return () => {
      if (dialog.open) {
        dialog.close();
        if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
      }
    };
  }, [destructive]);

  useEffect(() => {
    if (link) {
      linkInput.current?.focus();
      linkInput.current?.select();
    }
  }, [link]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setCopyStatus(copy.invite.copied);
    } catch {
      linkInput.current?.focus();
      linkInput.current?.select();
      setCopyStatus(copy.invite.copyManually);
    }
  }

  function closeDialog() {
    dialogRef.current?.close();
    if (triggerRef.current?.isConnected) triggerRef.current.focus();
    onClose();
  }

  function save(event: SubmitEvent<HTMLFormElement>) {
    void handleSubmit(async (values) => {
      clearErrors('root');
      try {
        const result = await onSubmit(values);
        if (result && 'token' in result) {
          setLink(new URL(`${ROUTES.WORKSPACE_JOIN}#${result.token}`, window.location.origin).href);
        } else {
          closeDialog();
        }
        await onSaved(action);
      } catch (error) {
        const status = getApiErrorStatus(error);
        if (status === 409 && workspaceForm) {
          setError('slug', { message: copy.errors.slugTaken }, { shouldFocus: true });
          return;
        }
        let message = copy.errors.save;
        if (status === 403) message = copy.errors.forbidden;
        if (status === 404) message = copy.errors.resourceNotFound;
        if (status === 409 && action.kind === 'deleteWorkspace')
          message = copy.errors.workspaceHasDependencies;
        if (status === 409 && action.kind === 'removeProject')
          message = copy.errors.projectHasDependencies;
        setError('root', { message });
      }
    })(event);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xl backdrop:bg-foreground/40 sm:p-6"
      onCancel={(event) => {
        event.preventDefault();
        if (!isSubmitting) closeDialog();
      }}
    >
      <h2 id={titleId} className="font-display text-xl font-semibold tracking-tight">
        {link ? copy.invite.created : copy.actions[action.kind]}
      </h2>
      {description && (
        <p id={descriptionId} className="mt-2 wrap-break-word text-sm text-muted-foreground">
          {description}
        </p>
      )}
      {link ? (
        <div className="mt-5 space-y-4">
          <TextField ref={linkInput} label={copy.invite.link} readOnly value={link} />
          <p className="text-sm text-muted-foreground">{copy.invite.share}</p>
          <p role="status" className="text-sm">
            {copyStatus}
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={closeDialog}>
              {copy.close}
            </Button>
            <Button type="button" onClick={() => void copyLink()}>
              {copy.invite.copy}
            </Button>
          </div>
        </div>
      ) : (
        <form aria-busy={isSubmitting} noValidate onSubmit={save} className="mt-5 space-y-4">
          {(workspaceForm || action.kind === 'addProject') && (
            <TextField
              label={copy.fields.name}
              error={errors.name?.message}
              required
              {...register('name')}
            />
          )}
          {workspaceForm && (
            <TextField
              label={copy.fields.slug}
              error={errors.slug?.message}
              maxLength={150}
              autoCapitalize="none"
              spellCheck={false}
              required
              {...register('slug')}
            />
          )}
          {action.kind === 'addProject' && (
            <label className="block space-y-1.5 text-sm font-medium">
              <span>{copy.fields.description}</span>
              <textarea
                rows={3}
                className="block w-full rounded-md border border-input bg-card px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                {...register('description')}
              />
            </label>
          )}
          {action.kind === 'createInvitation' && (
            <>
              <label className="block space-y-1.5 text-sm font-medium">
                <span>{copy.fields.expiration}</span>
                <select
                  className="block h-11 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                  {...register('expiration')}
                >
                  <option value="unlimited">{copy.invite.unlimited}</option>
                  <option value="7">{copy.invite.sevenDays}</option>
                  <option value="30">{copy.invite.thirtyDays}</option>
                  <option value="custom">{copy.invite.customExpiration}</option>
                </select>
              </label>
              {expiration === 'custom' && (
                <TextField
                  label={copy.fields.expirationDays}
                  error={errors.expiresInDays?.message}
                  type="number"
                  min={1}
                  max={365}
                  step={1}
                  required
                  {...register('expiresInDays')}
                />
              )}
            </>
          )}
          {action.kind === 'changeRole' && (
            <label className="block space-y-1.5 text-sm font-medium">
              <span>{copy.fields.role}</span>
              <select
                className="block h-11 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                {...register('role')}
              >
                <option value="admin">{copy.roles.admin}</option>
                <option value="member">{copy.roles.member}</option>
              </select>
            </label>
          )}
          {errors.root?.message && (
            <p role="alert" className="text-sm text-destructive">
              {errors.root.message}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              ref={cancelRef}
              type="button"
              variant="outline"
              onClick={closeDialog}
              disabled={isSubmitting}
            >
              {copy.cancel}
            </Button>
            <Button
              type="submit"
              variant={destructive ? 'destructive' : 'default'}
              disabled={isSubmitting}
            >
              {isSubmitting && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
              {action.kind === 'transferOwnership' ||
              action.kind === 'createInvitation' ||
              action.kind === 'revokeInvitation'
                ? copy.actions[action.kind]
                : destructive
                  ? copy.delete
                  : copy.save}
            </Button>
          </div>
        </form>
      )}
    </dialog>
  );
}
