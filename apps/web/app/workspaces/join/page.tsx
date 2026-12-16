import { AuthShell } from '@/features/auth';
import { WorkspaceInvitationPage } from '@/widgets/workspace';

export default function JoinWorkspacePage() {
  return (
    <AuthShell>
      <WorkspaceInvitationPage />
    </AuthShell>
  );
}
