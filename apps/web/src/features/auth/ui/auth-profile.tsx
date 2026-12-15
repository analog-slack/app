'use client';

import { useI18n } from '@/shared/i18n';
import { Avatar } from '@/shared/ui';

import { useSessionProfile } from '../model/use-auth-session';

export function AuthProfile() {
  const { t } = useI18n();
  const { data: user } = useSessionProfile();
  if (!user) return null;

  return (
    <section aria-labelledby="profile-title" className="space-y-6">
      <h1 id="profile-title" className="font-display text-3xl font-semibold tracking-tight">
        {t.auth.profile.title}
      </h1>
      <div className="flex items-start gap-5 rounded-xl border bg-card p-5 text-card-foreground sm:p-7">
        <Avatar name={user.username} src={user.avatarUrl ?? undefined} size="lg" />
        <dl className="min-w-0 flex-1 divide-y">
          <div className="pb-4">
            <dt className="text-sm text-muted-foreground">{t.auth.fields.name}</dt>
            <dd className="wrap-break-word font-medium">{user.username}</dd>
          </div>
          <div className="pt-4">
            <dt className="text-sm text-muted-foreground">{t.auth.fields.email}</dt>
            <dd className="wrap-break-word font-medium">{user.email}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
