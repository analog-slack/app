import { WorkspaceDetails, WorkspaceList } from '@/widgets/workspace';

export function WorkspacesPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
      <WorkspaceList />
    </div>
  );
}

export function WorkspacePage({ id }: { id: string }) {
  return (
    <div className="px-4 py-6 sm:px-8 sm:py-8">
      <WorkspaceDetails id={id} />
    </div>
  );
}
