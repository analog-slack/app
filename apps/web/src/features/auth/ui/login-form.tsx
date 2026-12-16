'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useAuthLogin } from '@packages/api';
import { type SubmitEvent, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { getApiErrorStatus } from '@/shared/api';
import { ROUTES, withReturnTo } from '@/shared/config';
import { useI18n } from '@/shared/i18n';
import { Button, PasswordField, TextField } from '@/shared/ui';

import { createLoginSchema, type LoginValues } from '../model/schemas';
import { useAuthSession } from '../model/use-auth-session';
import { AuthFormFrame } from './auth-form-frame';

export function LoginForm({ returnTo }: { returnTo?: string }) {
  const { t } = useI18n();
  const a = t.auth;
  const schema = useMemo(() => createLoginSchema(a.errors), [a.errors]);
  const { mutateAsync } = useAuthLogin();
  const { setSession } = useAuthSession();

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(data: LoginValues) {
    try {
      await setSession(await mutateAsync({ data }));
    } catch (error) {
      setError('root', {
        message:
          getApiErrorStatus(error) === 401 ? a.errors.invalidCredentials : a.errors.unavailable,
      });
    }
  }

  return (
    <AuthFormFrame
      title={a.login.title}
      subtitle={a.login.subtitle}
      alt={a.login.alt}
      altLink={a.login.altLink}
      altHref={withReturnTo(ROUTES.REGISTER, returnTo)}
    >
      <form
        noValidate
        onSubmit={(event: SubmitEvent<HTMLFormElement>) => void handleSubmit(onSubmit)(event)}
        className="space-y-4"
      >
        <Controller
          control={control}
          name="email"
          render={({ field }) => (
            <TextField
              label={a.fields.email}
              type="email"
              autoComplete="email"
              error={errors.email?.message}
              {...field}
            />
          )}
        />
        <Controller
          control={control}
          name="password"
          render={({ field }) => (
            <PasswordField
              label={a.fields.password}
              toggleLabel={a.fields.showPassword}
              autoComplete="current-password"
              error={errors.password?.message}
              {...field}
            />
          )}
        />
        {errors.root?.message && (
          <p role="alert" className="text-sm text-destructive">
            {errors.root.message}
          </p>
        )}
        <Button type="submit" size="lg" className="h-11 w-full" loading={isSubmitting}>
          {a.login.submit}
        </Button>
      </form>
    </AuthFormFrame>
  );
}
