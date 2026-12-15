import { AuthProfile } from '@/features/auth';

export function ProfilePage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-8 sm:py-12">
      <AuthProfile />
    </div>
  );
}
