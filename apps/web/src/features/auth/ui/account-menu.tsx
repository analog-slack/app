'use client';

import { useAuthLogout } from '@packages/api';
import { LogOut, UserRound } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { ROUTES } from '@/shared/config';
import { useI18n } from '@/shared/i18n';
import { Avatar, DropdownMenu, Spinner } from '@/shared/ui';

import { useAuthSession, useSessionProfile } from '../model/use-auth-session';

export function AccountMenu() {
  const { t } = useI18n();
  const router = useRouter();
  const { data: user } = useSessionProfile();
  const { clearSession } = useAuthSession();
  const logout = useAuthLogout();
  if (!user) return null;

  const avatar = { name: user.username, src: user.avatarUrl ?? undefined };

  return (
    <DropdownMenu
      align="end"
      trigger={
        <button
          type="button"
          aria-label={t.shell.account}
          className="ml-2 flex cursor-pointer rounded-full ring-offset-background hover:ring-2 hover:ring-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Avatar {...avatar} size="sm" />
        </button>
      }
      items={[
        {
          value: 'card',
          href: ROUTES.PROFILE,
          label: (
            <span className="flex w-56 min-w-0 items-center gap-3 py-1">
              <Avatar {...avatar} />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{user.username}</span>
                <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
              </span>
            </span>
          ),
        },
        {
          value: 'profile',
          label: t.auth.profile.title,
          href: ROUTES.PROFILE,
          icon: UserRound,
          separator: true,
        },
        {
          value: 'logout',
          label: (
            <>
              {logout.isPending ? <Spinner /> : <LogOut aria-hidden className="size-4" />}
              {t.auth.profile.logout}
            </>
          ),
          variant: 'destructive',
          disabled: logout.isPending,
          keepOpen: true,
        },
      ]}
      onSelect={(value) => {
        if (value !== 'logout' || logout.isPending) return;
        logout.mutate(undefined, {
          onSuccess: () => {
            clearSession();
            router.replace(ROUTES.LOGIN);
          },
        });
      }}
      footer={
        logout.isError && (
          <p role="alert" className="max-w-60 px-3 py-2 text-sm text-destructive">
            {t.auth.errors.unavailable}
          </p>
        )
      }
    />
  );
}
