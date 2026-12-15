import { AUTH_REFRESH_COOKIE, isAuthRefreshToken } from '@app/shared';
import { cookies } from 'next/headers';

import { AuthBoundary } from '@/features/auth';
import { LandingPage } from '@/widgets/landing';

export default async function HomePage() {
  const refreshToken = (await cookies()).get(AUTH_REFRESH_COOKIE)?.value;

  return (
    <AuthBoundary mode="landing" hasSessionCookie={isAuthRefreshToken(refreshToken)}>
      <LandingPage />
    </AuthBoundary>
  );
}
