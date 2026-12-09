'use client';

import {
  getWorkspacesGetQueryKey,
  getWorkspacesListMembersQueryKey,
  getWorkspacesListQueryKey,
  useWorkspacesAcceptInvitation,
  useWorkspacesPreviewInvitation,
} from '@packages/api';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useSyncExternalStore } from 'react';

import { Button } from '@/components/ui/button';
import { invitationToken } from '@/entities/workspace';
import { useSessionProfile } from '@/features/auth';
import { getApiErrorStatus } from '@/shared/api';
import { ROUTES, withReturnTo } from '@/shared/config';
import { useI18n } from '@/shared/i18n';

import { WorkspaceQueryState } from './workspace-query-state';

const handoffKey = 'workspace-invite-handoff';

function subscribeToHash(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

function readToken() {
  if (window.location.hash) return window.location.hash.slice(1);
  try {
    return sessionStorage.getItem(handoffKey) ?? '';
  } catch {
    return '';
  }
}

function readServerToken() {
  return undefined;
}

export function WorkspaceInvitationPage() {
  const { t } = useI18n();
  const session = useSessionProfile();
  const candidate = useSyncExternalStore(subscribeToHash, readToken, readServerToken);
  const token = invitationToken.safeParse(candidate);

  useEffect(() => {
    if (!token.data) return;
    if (!window.location.hash) {
      window.history.replaceState(
        window.history.state,
        '',
        `${ROUTES.WORKSPACE_JOIN}#${token.data}`,
      );
    }
    try {
      sessionStorage.removeItem(handoffKey);
    } catch {
      // The invitation already lives in the current URL fragment.
    }
  }, [token.data]);

  return (
    <section className="space-y-5" aria-labelledby="workspace-invitation-title">
      <h1
        id="workspace-invitation-title"
        className="font-display text-3xl font-semibold tracking-tight"
      >
        {t.workspaces.invite.joinTitle}
      </h1>
      {candidate === undefined || session.isPending ? (
        <WorkspaceQueryState error={false} onRetry={() => {}} />
      ) : !token.success ? (
        <p role="alert" className="text-destructive">
          {t.workspaces.invite.invalid}
        </p>
      ) : session.isError && getApiErrorStatus(session.error) !== 401 ? (
        <WorkspaceQueryState error onRetry={() => void session.refetch()} />
      ) : (
        <InvitationPreview
          key={`${session.data?.id ?? 'guest'}:${token.data}`}
          token={token.data}
          signedIn={Boolean(session.data)}
        />
      )}
    </section>
  );
}

function InvitationPreview({ token, signedIn }: { token: string; signedIn: boolean }) {
  const { t } = useI18n();
  const copy = t.workspaces;
  const router = useRouter();
  const client = useQueryClient();
  const {
    mutate: preview,
    data,
    error,
    isError,
    isPending,
  } = useWorkspacesPreviewInvitation({
    mutation: { gcTime: 0 },
  });
  const {
    mutate: accept,
    isPending: accepting,
    isSuccess: accepted,
    error: acceptError,
  } = useWorkspacesAcceptInvitation({ mutation: { gcTime: 0 } });

  const existingWorkspaceId = data?.status === 'alreadyMember' ? data.workspaceId : undefined;

  useEffect(() => {
    preview({ data: { token } });
  }, [preview, token]);

  useEffect(() => {
    if (existingWorkspaceId) router.replace(ROUTES.WORKSPACE(existingWorkspaceId));
  }, [existingWorkspaceId, router]);

  function preserveInvitation() {
    try {
      // The login redirect only contains the route. Keep the invitation in this tab.
      sessionStorage.setItem(handoffKey, token);
    } catch {
      // The recipient can reopen the original link after signing in.
    }
  }

  function join() {
    accept(
      { data: { token } },
      {
        onSuccess: async (workspace) => {
          await Promise.all([
            client.invalidateQueries({ queryKey: getWorkspacesListQueryKey() }),
            client.invalidateQueries({ queryKey: getWorkspacesGetQueryKey(workspace.id) }),
            client.invalidateQueries({ queryKey: getWorkspacesListMembersQueryKey(workspace.id) }),
          ]);
          router.replace(ROUTES.WORKSPACE(workspace.id));
        },
      },
    );
  }

  if (getApiErrorStatus(error) === 404) {
    return (
      <p role="alert" className="text-destructive">
        {copy.invite.invalid}
      </p>
    );
  }
  if (isPending || isError || !data) {
    return <WorkspaceQueryState error={isError} onRetry={() => preview({ data: { token } })} />;
  }
  if (data.status === 'alreadyMember') {
    return (
      <WorkspaceQueryState
        error={!existingWorkspaceId}
        onRetry={() => preview({ data: { token } })}
      />
    );
  }
  if (data.status === 'expired' || data.status === 'revoked') {
    return (
      <p role="alert" className="text-destructive">
        {data.status === 'expired' ? copy.invite.expiredLink : copy.invite.revoked}
      </p>
    );
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-5">
      {data.workspaceName && (
        <p className="wrap-break-word text-lg font-semibold">{data.workspaceName}</p>
      )}
      {signedIn ? (
        <>
          <Button disabled={accepting || accepted} onClick={join}>
            {copy.invite.join}
          </Button>
          {acceptError && (
            <p role="alert" className="text-sm text-destructive">
              {[404, 410].includes(getApiErrorStatus(acceptError) ?? 0)
                ? copy.invite.unavailable
                : copy.errors.save}
            </p>
          )}
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link
              href={withReturnTo(ROUTES.LOGIN, ROUTES.WORKSPACE_JOIN)}
              onClick={preserveInvitation}
            >
              {copy.invite.signIn}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link
              href={withReturnTo(ROUTES.REGISTER, ROUTES.WORKSPACE_JOIN)}
              onClick={preserveInvitation}
            >
              {copy.invite.signUp}
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
