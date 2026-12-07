'use client';

import {
  getAuthProfileQueryKey,
  getWorkspacesListQueryKey,
  useAuthProfile,
  type AuthResponseDto,
  type AuthUserDto,
} from '@packages/api';
import { useQueryClient } from '@tanstack/react-query';

export function useSessionProfile(enabled = true) {
  return useAuthProfile({ query: { enabled, retry: false, staleTime: 30_000 } });
}

export function useAuthSession() {
  const queryClient = useQueryClient();
  const queryKey = getAuthProfileQueryKey();

  async function setSession(session: AuthResponseDto) {
    await queryClient.cancelQueries({ queryKey });
    if (queryClient.getQueryData<AuthUserDto>(queryKey)?.id !== session.user.id) {
      const [rootPath] = getWorkspacesListQueryKey();
      queryClient.removeQueries({
        predicate: ({ queryKey: [path] }) =>
          typeof path === 'string' && (path === rootPath || path.startsWith(`${rootPath}/`)),
      });
    }
    queryClient.setQueryData(queryKey, session.user);
  }

  function clearSession() {
    queryClient.clear();
  }

  return { setSession, clearSession };
}
