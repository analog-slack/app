'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useAuthRegister } from '@packages/api';
import { type SubmitEvent, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { getApiErrorStatus } from '@/shared/api';
import { ROUTES, withReturnTo } from '@/shared/config';
import { useI18n } from '@/shared/i18n';
import { Button, PasswordField, TextField } from '@/shared/ui';

import { createRegisterSchema, type RegisterValues } from '../model/schemas';
import { useAuthSession } from '../model/use-auth-session';
import { AuthFormFrame } from './auth-form-frame';

export function RegisterForm({ returnTo }: { returnTo?: string }) {
  const { t } = useI18n();
  const a = t.auth;
  const schema = useMemo(() => createRegisterSchema(a.errors), [a.errors]);
  const { mutateAsync } = useAuthRegister();
  const { setSession } = useAuthSession();

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '', confirm: '' },
  });

  async function onSubmit({ name, email, password }: RegisterValues) {
    try {
      await setSession(await mutateAsync({ data: { username: name, email, password } }));
    } catch (error) {
      setError('root', {
        message: getApiErrorStatus(error) === 409 ? a.errors.accountExists : a.errors.unavailable,
      });
    }
  }

  return (
    <AuthFormFrame
      title={a.register.title}
      subtitle={a.register.subtitle}
      alt={a.register.alt}
      altLink={a.register.altLink}
      altHref={withReturnTo(ROUTES.LOGIN, returnTo)}
    >
      <form
        noValidate
        onSubmit={(event: SubmitEvent<HTMLFormElement>) => void handleSubmit(onSubmit)(event)}
        className="space-y-4"
      >
        <Controller
          control={control}
          name="name"
          render={({ field }) => (
            <TextField
              label={a.fields.name}
              autoComplete="username"
              error={errors.name?.message}
              {...field}
            />
          )}
        />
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
              autoComplete="new-password"
              error={errors.password?.message}
              {...field}
            />
          )}
        />
        <Controller
          control={control}
          name="confirm"
          render={({ field }) => (
            <PasswordField
              label={a.fields.confirm}
              toggleLabel={a.fields.showPassword}
              autoComplete="new-password"
              error={errors.confirm?.message}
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
          {a.register.submit}
        </Button>
      </form>
    </AuthFormFrame>
  );
}
